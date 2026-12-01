package com.example.demo.service;

import com.example.demo.dto.DocumentRequestDto;
import com.example.demo.entity.AuditActionType;
import com.example.demo.entity.Document;
import com.example.demo.entity.DocumentStatus;
import com.example.demo.entity.DocumentVersion;
import com.example.demo.entity.ReviewDecision;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.UserRole;
import com.example.demo.entity.VersionStatus;
import com.example.demo.entity.Workspace;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.DocumentRepository;
import com.example.demo.repository.DocumentVersionRepository;
import com.example.demo.repository.ReviewCycleRepository;
import com.example.demo.repository.WorkspaceMemberRepository;
import com.example.demo.repository.WorkspaceRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DocumentService {

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private WorkspaceRepository workspaceRepository;

    @Autowired
    private DocumentVersionRepository documentVersionRepository;

    @Autowired
    private ReviewCycleRepository reviewCycleRepository;

    @Autowired
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Autowired
    private AuditLogService auditLogService;

    @Autowired
    private ReviewService reviewService;

    // CREATE DOCUMENT (CONTENT_CREATOR only — the director does not create documents)
    @Transactional
    public Document createDocument(DocumentRequestDto requestDto, SystemUser actor) {

        if (!AccessPolicy.canManageDocuments(actor)) {
            throw new BusinessValidationException(
                    "Only CONTENT_CREATOR can create documents");
        }

        Workspace workspace =
                workspaceRepository.findById(
                        requestDto.getWorkspaceId()
                ).orElseThrow(() ->
                        new ResourceNotFoundException("Workspace Not Found"));

        Document document = new Document();

        document.setTitle(requestDto.getTitle());

        document.setWorkspace(workspace);

        document.setCreatedBy(actor);

        document.setCurrentStatus(DocumentStatus.DRAFT);

        Document saved = documentRepository.save(document);

        auditLogService.log(AuditActionType.CREATE, "Document", saved.getId(),
                "Created document '" + saved.getTitle() + "'");

        return saved;
    }

    // GET ALL DOCUMENTS (workspace-scoped)
    /**
     * PROJECT_DIRECTOR sees every document.
     * Other roles (CONTENT_CREATOR, QUALITY_REVIEWER, GUEST_OBSERVER) only see
     * documents that belong to workspaces they own or are members of.
     */
    public List<Document> getAllDocuments(SystemUser viewer) {

        if (viewer == null || AccessPolicy.isDirector(viewer)) {
            return documentRepository.findAll();
        }

        List<Long> accessibleWorkspaceIds = workspaceMemberRepository.findByUser(viewer)
                .stream()
                .map(m -> m.getWorkspace().getId())
                .collect(java.util.stream.Collectors.toList());

        return documentRepository.findAll().stream()
                .filter(d -> d.getWorkspace() != null
                        && accessibleWorkspaceIds.contains(d.getWorkspace().getId()))
                .collect(java.util.stream.Collectors.toList());
    }

    // GET DOCUMENT BY ID (workspace-scoped)
    public Document getDocumentById(Long id, SystemUser viewer) {

        Document document = documentRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Document Not Found"));

        if (!AccessPolicy.isDirector(viewer)) {
            boolean member = viewer != null
                    && document.getWorkspace() != null
                    && workspaceMemberRepository.findByWorkspaceId(document.getWorkspace().getId())
                            .stream()
                            .anyMatch(m -> m.getUser() != null
                                    && viewer.getId().equals(m.getUser().getId()));
            if (!member) {
                throw new BusinessValidationException(
                        "You do not have access to this document");
            }
        }

        return document;
    }

    // UPDATE DOCUMENT (owning CONTENT_CREATOR only — the director does not edit).
    // Editing an APPROVED document sends it back to IN_REVIEW.
    @Transactional
    public Document updateDocument(Long id, DocumentRequestDto requestDto, SystemUser actor) {

        Document document =
                documentRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Document Not Found"));

        ensureOwner(document, actor, "edit this document");

        if (document.getCurrentStatus() == DocumentStatus.ARCHIVED) {
            throw new BusinessValidationException("Archived documents are read-only");
        }

        boolean wasApproved = document.getCurrentStatus() == DocumentStatus.APPROVED;

        document.setTitle(requestDto.getTitle());

        Document saved = documentRepository.save(document);

        // Editing an approved document re-opens the review cycle:
        // document -> IN_REVIEW, latest version -> SUBMITTED
        if (wasApproved) {
            documentVersionRepository.findByDocumentId(id).stream()
                    .max((a, b) -> Integer.compare(
                            a.getVersionNumber() == null ? 0 : a.getVersionNumber(),
                            b.getVersionNumber() == null ? 0 : b.getVersionNumber()))
                    .ifPresent(v -> {
                        v.setStatus(VersionStatus.SUBMITTED);
                        documentVersionRepository.save(v);
                    });

            saved.setCurrentStatus(DocumentStatus.IN_REVIEW);
            saved = documentRepository.save(saved);
        }

        auditLogService.log(AuditActionType.UPDATE, "Document", id,
                "Updated document '" + saved.getTitle() + "'"
                        + (wasApproved ? " (returned to IN_REVIEW)" : ""));

        return saved;
    }

    // DELETE DOCUMENT (PROJECT_DIRECTOR OR owning CONTENT_CREATOR)
    @Transactional
    public String deleteDocument(Long id, SystemUser actor) {

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document Not Found"));

        if (!AccessPolicy.isDirector(actor)) {
            // CONTENT_CREATOR may delete only their own documents
            if (actor == null || actor.getRole() != UserRole.CONTENT_CREATOR
                    || document.getCreatedBy() == null
                    || !actor.getId().equals(document.getCreatedBy().getId())) {
                throw new BusinessValidationException(
                        "You can only delete documents you created");
            }
        }

        // Remove review cycles attached to every version of this document
        documentVersionRepository.findByDocumentId(id).forEach(version ->
                reviewCycleRepository.deleteByVersionId(version.getId()));

        // Remove the versions, then the document itself
        documentVersionRepository.deleteByDocumentId(id);
        documentRepository.delete(document);

        auditLogService.log(AuditActionType.DELETE, "Document", id,
                "Deleted document '" + document.getTitle() + "' with all its versions and reviews");

        return "Document Deleted Successfully";
    }

    // SUBMIT DOCUMENT: DRAFT -> IN_REVIEW (owning CONTENT_CREATOR only)
    @Transactional
    public Document submitDocument(Long id, SystemUser actor) {

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document Not Found"));

        ensureOwner(document, actor, "submit this document");

        if (document.getCurrentStatus() != DocumentStatus.DRAFT) {
            throw new BusinessValidationException(
                    "Only DRAFT documents can be submitted for review (current: "
                            + document.getCurrentStatus() + ")");
        }

        // A valid version must exist
        List<DocumentVersion> versions = documentVersionRepository.findByDocumentId(id);
        if (versions.isEmpty()) {
            throw new BusinessValidationException(
                    "Cannot submit a document without at least one version");
        }

        // Latest version becomes the submitted version
        DocumentVersion latest = versions.stream()
                .max((a, b) -> Integer.compare(
                        a.getVersionNumber() == null ? 0 : a.getVersionNumber(),
                        b.getVersionNumber() == null ? 0 : b.getVersionNumber()))
                .orElseThrow(() -> new BusinessValidationException("No valid version found"));

        latest.setStatus(VersionStatus.SUBMITTED);
        documentVersionRepository.save(latest);

        document.setCurrentStatus(DocumentStatus.IN_REVIEW);
        Document saved = documentRepository.save(document);

        // Create (or re-point) the PENDING review cycle for the submitted
        // version, auto-assigned to a QUALITY_REVIEWER. Without this the
        // document would be IN_REVIEW but never appear in the reviewer's
        // (or the director's) review page.
        reviewService.openReview(saved, latest, actor);

        auditLogService.log(AuditActionType.UPDATE, "Document", id,
                "Document '" + saved.getTitle() + "' submitted for review (v"
                        + latest.getVersionNumber() + ")");

        return saved;
    }

    // RETRACT DOCUMENT: IN_REVIEW -> DRAFT (owning CONTENT_CREATOR only)
    @Transactional
    public Document retractDocument(Long id, SystemUser actor) {

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document Not Found"));

        ensureOwner(document, actor, "retract this document");

        if (document.getCurrentStatus() != DocumentStatus.IN_REVIEW) {
            throw new BusinessValidationException(
                    "Only documents IN_REVIEW can be retracted (current: "
                            + document.getCurrentStatus() + ")");
        }

        // The submitted version returns to DRAFT
        documentVersionRepository.findByDocumentId(id).forEach(v -> {
            if (v.getStatus() == VersionStatus.SUBMITTED) {
                v.setStatus(VersionStatus.DRAFT);
                documentVersionRepository.save(v);
            }
        });

        // Pending reviews for this document's versions are removed
        documentVersionRepository.findByDocumentId(id).forEach(version ->
                reviewCycleRepository.findByVersionIdAndDecision(version.getId(), ReviewDecision.PENDING)
                        .forEach(pending -> reviewCycleRepository.delete(pending)));

        document.setCurrentStatus(DocumentStatus.DRAFT);
        Document saved = documentRepository.save(document);

        auditLogService.log(AuditActionType.UPDATE, "Document", id,
                "Document '" + saved.getTitle() + "' retracted back to DRAFT");

        return saved;
    }

    // ARCHIVE DOCUMENT: APPROVED | REJECTED -> ARCHIVED (owner or PROJECT_DIRECTOR)
    @Transactional
    public Document archiveDocument(Long id, SystemUser actor) {

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document Not Found"));

        ensureOwnerOrDirector(document, actor, "archive this document");

        DocumentStatus status = document.getCurrentStatus();
        if (status != DocumentStatus.APPROVED && status != DocumentStatus.REJECTED) {
            throw new BusinessValidationException(
                    "Only APPROVED or REJECTED documents can be archived (current: "
                            + document.getCurrentStatus() + ")");
        }

        document.setCurrentStatus(DocumentStatus.ARCHIVED);
        Document saved = documentRepository.save(document);

        auditLogService.log(AuditActionType.UPDATE, "Document", id,
                "Document '" + saved.getTitle() + "' archived (read-only)");

        return saved;
    }

    // ===================== HELPERS =====================

    /** Ownership rule: PROJECT_DIRECTOR bypasses; otherwise only the creator. */
    private void ensureOwnerOrDirector(Document document, SystemUser actor, String action) {
        if (AccessPolicy.isDirector(actor)) {
            return; // PROJECT_DIRECTOR bypasses ownership
        }
        ensureOwner(document, actor, action);
    }

    /** Strict ownership rule: only the creator (no director bypass). */
    private void ensureOwner(Document document, SystemUser actor, String action) {
        boolean owner = actor != null
                && document.getCreatedBy() != null
                && actor.getId() != null
                && actor.getId().equals(document.getCreatedBy().getId());
        if (!owner) {
            throw new BusinessValidationException(
                    "Only the document creator can " + action);
        }
    }
}
