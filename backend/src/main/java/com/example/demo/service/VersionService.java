package com.example.demo.service;

import com.example.demo.dto.VersionCompareDto;
import com.example.demo.dto.VersionRequestDto;
import com.example.demo.entity.AuditActionType;
import com.example.demo.entity.Document;
import com.example.demo.entity.DocumentStatus;
import com.example.demo.entity.DocumentVersion;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.VersionStatus;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.DocumentRepository;
import com.example.demo.repository.DocumentVersionRepository;
import com.example.demo.repository.ReviewCycleRepository;
import com.example.demo.repository.WorkspaceMemberRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class VersionService {

    @Autowired
    private DocumentVersionRepository documentVersionRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private ReviewCycleRepository reviewCycleRepository;

    @Autowired
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Autowired
    private ReviewService reviewService;

    @Autowired
    private AuditLogService auditLogService;

    // CREATE VERSION (CONTENT_CREATOR; PROJECT_DIRECTOR bypasses)
    public DocumentVersion createVersion(
            VersionRequestDto requestDto,
            SystemUser actor
    ) {

        if (!AccessPolicy.canManageDocuments(actor)) {
            throw new BusinessValidationException(
                    "Only CONTENT_CREATOR or PROJECT_DIRECTOR can commit versions");
        }

        Document document =
                documentRepository.findById(
                        requestDto.getDocumentId()
                ).orElseThrow(() ->
                        new ResourceNotFoundException("Document Not Found"));

        // The committing user must belong to the document's workspace
        // (PROJECT_DIRECTOR bypasses).
        if (!AccessPolicy.isDirector(actor)) {
            boolean member = document.getWorkspace() != null
                    && workspaceMemberRepository.findByWorkspaceId(
                            document.getWorkspace().getId())
                            .stream()
                            .anyMatch(m -> m.getUser() != null
                                    && actor.getId() != null
                                    && actor.getId().equals(m.getUser().getId()));
            if (!member) {
                throw new BusinessValidationException(
                        "You do not belong to this document's workspace");
            }
        }

        // New versions cannot be added while under review or archived.
        // APPROVED documents are editable: committing a new version sends the
        // document back to IN_REVIEW.
        if (document.getCurrentStatus() == DocumentStatus.IN_REVIEW
                || document.getCurrentStatus() == DocumentStatus.ARCHIVED) {
            throw new BusinessValidationException(
                    "Cannot create a version while the document is "
                            + document.getCurrentStatus()
                            + "; retract it first (if IN_REVIEW)");
        }

        boolean wasApproved = document.getCurrentStatus() == DocumentStatus.APPROVED;

        DocumentVersion version = new DocumentVersion();

        version.setDocument(document);

        version.setVersionNumber(
                requestDto.getVersionNumber()
        );

        version.setContentDelta(
                requestDto.getContentDelta()
        );

        version.setCommitMessage(
                requestDto.getCommitMessage()
        );

        version.setStatus(wasApproved ? VersionStatus.SUBMITTED : VersionStatus.DRAFT);

        DocumentVersion saved = documentVersionRepository.save(version);

        // Committing a version to an APPROVED document re-opens the review:
        // a PENDING review cycle is created for the new version and assigned
        // to a QUALITY_REVIEWER, so the document actually appears in the
        // reviewer's (and director's) review page to approve/reject.
        if (wasApproved) {
            reviewService.openReview(document, saved, actor);
        }

        auditLogService.log(AuditActionType.CREATE, "DocumentVersion", saved.getId(),
                "Committed v" + saved.getVersionNumber() + " of '"
                        + document.getTitle() + "'");

        return saved;
    }

    // GET ALL VERSIONS (workspace-scoped: only versions of documents in
    // workspaces the viewer owns / is a member of; PROJECT_DIRECTOR sees all)
    public List<DocumentVersion> getAllVersions(SystemUser viewer) {

        if (viewer == null || AccessPolicy.isDirector(viewer)) {
            return documentVersionRepository.findAll();
        }

        List<Long> accessibleWorkspaceIds = workspaceMemberRepository.findByUser(viewer)
                .stream()
                .map(m -> m.getWorkspace().getId())
                .collect(java.util.stream.Collectors.toList());

        return documentVersionRepository.findAll().stream()
                .filter(v -> {
                    if (v.getDocument() == null || v.getDocument().getWorkspace() == null) {
                        return false;
                    }
                    if (accessibleWorkspaceIds.contains(
                            v.getDocument().getWorkspace().getId())) {
                        return true;
                    }
                    // QUALITY_REVIEWERs also see versions they were assigned to review
                    return isAssignedReviewer(v, viewer);
                })
                .collect(java.util.stream.Collectors.toList());
    }

    // GET VERSION BY ID (workspace-scoped)
    public DocumentVersion getVersionById(Long id, SystemUser viewer) {

        DocumentVersion version = documentVersionRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Version Not Found"));

        ensureCanViewVersion(version, viewer);

        return version;
    }

    // VERSIONS OF A DOCUMENT (newest first, workspace-scoped)
    public List<DocumentVersion> getVersionsByDocument(Long documentId, SystemUser viewer) {

        Document document = documentRepository.findById(documentId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Document Not Found"));

        ensureCanViewWorkspace(document.getWorkspace(), viewer);

        return documentVersionRepository.findByDocumentIdOrderByVersionNumberDesc(documentId);
    }

    /**
     * View rule: directors see all; workspace members see their workspaces'
     * versions; a QUALITY_REVIEWER may also access a version they were
     * assigned to review (even outside their own workspaces).
     */
    private void ensureCanViewVersion(DocumentVersion version, SystemUser viewer) {
        if (viewer == null || AccessPolicy.isDirector(viewer)) {
            return;
        }
        Document document = version.getDocument();
        boolean member = document != null
                && document.getWorkspace() != null
                && workspaceMemberRepository.findByWorkspaceId(document.getWorkspace().getId())
                        .stream()
                        .anyMatch(m -> m.getUser() != null
                                && viewer.getId() != null
                                && viewer.getId().equals(m.getUser().getId()));
        if (!member && !isAssignedReviewer(version, viewer)) {
            throw new BusinessValidationException(
                    "You do not have access to this version");
        }
    }

    /** True when the viewer is a QUALITY_REVIEWER assigned to a review of this version. */
    private boolean isAssignedReviewer(DocumentVersion version, SystemUser viewer) {
        return version != null
                && viewer != null
                && AccessPolicy.canReview(viewer)
                && reviewCycleRepository.findByVersionId(version.getId())
                        .stream()
                        .anyMatch(r -> r.getAssignedReviewer() != null
                                && viewer.getId() != null
                                && viewer.getId().equals(r.getAssignedReviewer().getId()));
    }

    private void ensureCanViewWorkspace(com.example.demo.entity.Workspace workspace,
                                        SystemUser viewer) {
        if (viewer == null || AccessPolicy.isDirector(viewer)) {
            return;
        }
        boolean member = workspace != null
                && workspaceMemberRepository.findByWorkspaceId(workspace.getId())
                        .stream()
                        .anyMatch(m -> m.getUser() != null
                                && viewer.getId() != null
                                && viewer.getId().equals(m.getUser().getId()));
        if (!member) {
            throw new BusinessValidationException(
                    "You do not have access to this document's versions");
        }
    }

    // COMPARE TWO VERSIONS (workspace-scoped: both versions must be accessible)
    public VersionCompareDto compareVersions(Long sourceId, Long targetId, SystemUser viewer) {

        DocumentVersion source = getVersionById(sourceId, viewer);
        DocumentVersion target = getVersionById(targetId, viewer);

        String sourceContent = source.getContentDelta() == null ? "" : source.getContentDelta();
        String targetContent = target.getContentDelta() == null ? "" : target.getContentDelta();

        String[] sourceLines = sourceContent.split("\n", -1);
        String[] targetLines = targetContent.split("\n", -1);

        int added = 0;
        int removed = 0;
        int changed = 0;

        int max = Math.max(sourceLines.length, targetLines.length);
        StringBuilder summary = new StringBuilder();
        for (int i = 0; i < max; i++) {
            String s = i < sourceLines.length ? sourceLines[i] : null;
            String t = i < targetLines.length ? targetLines[i] : null;
            if (s == null && t != null) {
                added++;
                summary.append("+ line ").append(i + 1).append(" added\n");
            } else if (t == null && s != null) {
                removed++;
                summary.append("- line ").append(i + 1).append(" removed");
                summary.append('\n');
            } else if (s != null && t != null && !s.equals(t)) {
                changed++;
                summary.append("~ line ").append(i + 1).append(" changed");
                summary.append('\n');
            }
        }

        VersionCompareDto result = new VersionCompareDto();
        result.setSourceVersionId(sourceId);
        result.setTargetVersionId(targetId);
        result.setSourceContent(sourceContent);
        result.setTargetContent(targetContent);
        result.setDifferenceSummary(summary.length() == 0
                ? "No differences"
                : summary.toString().trim());
        return result;
    }

    // DELETE VERSION (cascades: reviews -> version)
    // PROJECT_DIRECTOR bypasses; otherwise only the document creator and only
    // within a workspace they belong to.
    @Transactional
    public String deleteVersion(Long id, SystemUser actor) {

        DocumentVersion version = documentVersionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Version Not Found"));

        ensureCanViewVersion(version, actor);

        if (!AccessPolicy.isDirector(actor)) {
            Document document = version.getDocument();
            boolean owner = actor != null
                    && document != null
                    && document.getCreatedBy() != null
                    && actor.getId() != null
                    && actor.getId().equals(document.getCreatedBy().getId());
            if (!owner) {
                throw new BusinessValidationException(
                        "You can only delete versions of documents you created");
            }
        }

        reviewCycleRepository.deleteByVersionId(id);

        documentVersionRepository.delete(version);

        auditLogService.log(AuditActionType.DELETE, "DocumentVersion", id,
                "Deleted v" + version.getVersionNumber() + " of '"
                        + version.getDocument().getTitle() + "'");

        return "Version Deleted Successfully";
    }
}
