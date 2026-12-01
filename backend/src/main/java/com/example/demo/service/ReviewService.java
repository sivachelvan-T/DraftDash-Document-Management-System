package com.example.demo.service;

import com.example.demo.dto.ReviewCycleResponseDto;
import com.example.demo.dto.ReviewDecisionDto;
import com.example.demo.entity.AuditActionType;
import com.example.demo.entity.Document;
import com.example.demo.entity.DocumentStatus;
import com.example.demo.entity.DocumentVersion;
import com.example.demo.entity.ReviewCycle;
import com.example.demo.entity.ReviewDecision;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.VersionStatus;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.DocumentRepository;
import com.example.demo.repository.DocumentVersionRepository;
import com.example.demo.repository.ReviewCycleRepository;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.WorkspaceMemberRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ReviewService {

    @Autowired
    private ReviewCycleRepository reviewCycleRepository;

    @Autowired
    private DocumentVersionRepository documentVersionRepository;

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private AuditLogService auditLogService;

    @Autowired
    private WorkspaceMemberRepository workspaceMemberRepository;

    // CREATE REVIEW (QUALITY_REVIEWER; PROJECT_DIRECTOR bypasses)
    public ReviewCycle createReview(
            ReviewCycleResponseDto requestDto,
            SystemUser actor
    ) {

        if (!AccessPolicy.canReview(actor)) {
            throw new BusinessValidationException(
                    "Only QUALITY_REVIEWER or PROJECT_DIRECTOR can start reviews");
        }

        DocumentVersion version =
                documentVersionRepository.findById(
                        requestDto.getVersionId()
                ).orElseThrow(() ->
                        new ResourceNotFoundException("Version Not Found"));

        // The reviewer starting a review must have access to the version:
        // director, workspace member, or the currently assigned reviewer.
        if (!AccessPolicy.isDirector(actor)) {
            Document document = version.getDocument();
            boolean member = document != null
                    && document.getWorkspace() != null
                    && workspaceMemberRepository.findByWorkspaceId(
                            document.getWorkspace().getId())
                            .stream()
                            .anyMatch(m -> m.getUser() != null
                                    && actor.getId() != null
                                    && actor.getId().equals(m.getUser().getId()));
            if (!member) {
                throw new BusinessValidationException(
                        "You do not have access to this document's workspace");
            }
        }

        SystemUser reviewer =
                systemUserRepository.findById(
                        requestDto.getReviewerId()
                ).orElseThrow(() ->
                        new ResourceNotFoundException("Reviewer Not Found"));

        ReviewCycle review = new ReviewCycle();

        review.setVersion(version);

        review.setAssignedReviewer(reviewer);

        review.setDecision(ReviewDecision.PENDING);

        review.setFeedbackNotes("Review Started");

        ReviewCycle saved = reviewCycleRepository.save(review);

        // A review cycle being opened moves the document into IN_REVIEW state
        Document document = saved.getVersion().getDocument();
        if (document != null) {
            document.setCurrentStatus(DocumentStatus.IN_REVIEW);
            documentRepository.save(document);
        }

        auditLogService.log(AuditActionType.REVIEW, "ReviewCycle", saved.getId(),
                "Review started for '" + document.getTitle() + "' (assigned to "
                        + reviewer.getUsername() + ")");

        return saved;
    }

    /**
     * Creates a PENDING review cycle for the given version, auto-assigning the
     * first available QUALITY_REVIEWER (director fallback), moves the document
     * to IN_REVIEW and logs it. Shared by explicit "submit for review" and by
     * version commits that re-open the review of an APPROVED document — so the
     * review ALWAYS shows up in the reviewer's (and director's) review page.
     */
    @Transactional
    public ReviewCycle openReview(Document document, DocumentVersion version, SystemUser actor) {
        // Auto-assign a reviewer: prefer the first QUALITY_REVIEWER; a director
        // may submit without a dedicated reviewer (they can review it themselves).
        SystemUser reviewer = null;
        for (SystemUser candidate : systemUserRepository.findAll()) {
            if (candidate.getRole() == com.example.demo.entity.UserRole.QUALITY_REVIEWER) {
                reviewer = candidate;
                break;
            }
        }
        if (reviewer == null && AccessPolicy.isDirector(actor)) {
            reviewer = actor;
        }
        if (reviewer == null) {
            throw new BusinessValidationException(
                    "No QUALITY_REVIEWER available to assign this review");
        }

        // REUSE the document's existing review instead of creating a new one:
        // when an approved document is edited, its latest review is pointed to
        // the new version and reset to PENDING (one review per document — no
        // duplicate pending rows for the same content).
        List<ReviewCycle> existing =
                reviewCycleRepository.findByVersionDocumentId(document.getId());
        ReviewCycle review;
        if (!existing.isEmpty()) {
            review = existing.get(existing.size() - 1);
            review.setVersion(version);
            review.setAssignedReviewer(reviewer);
            review.setDecision(ReviewDecision.PENDING);
            review.setFeedbackNotes("Submitted for review — content updated");
        } else {
            review = new ReviewCycle();
            review.setVersion(version);
            review.setAssignedReviewer(reviewer);
            review.setDecision(ReviewDecision.PENDING);
            review.setFeedbackNotes("Submitted for review");
        }
        ReviewCycle saved = reviewCycleRepository.save(review);

        // Submitting for review moves the document into IN_REVIEW state
        document.setCurrentStatus(DocumentStatus.IN_REVIEW);
        documentRepository.save(document);

        auditLogService.log(AuditActionType.REVIEW, "ReviewCycle", saved.getId(),
                "Document '" + document.getTitle() + "' submitted for review (v"
                        + version.getVersionNumber() + ", assigned to "
                        + reviewer.getUsername() + ")");

        return saved;
    }

    /**
     * SUBMIT FOR REVIEW (CONTENT_CREATOR; QUALITY_REVIEWER/PROJECT_DIRECTOR too).
     * Automatically submits the LAST (highest-numbered) version of the document —
     * no version or reviewer needs to be chosen.
     */
    @Transactional
    public ReviewCycle submitForReview(Long documentId, SystemUser actor) {

        if (!AccessPolicy.canSubmitForReview(actor)) {
            throw new BusinessValidationException(
                    "Only CONTENT_CREATOR, QUALITY_REVIEWER or PROJECT_DIRECTOR can submit for review");
        }

        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document Not Found"));

        // Always the LAST created version (newest first, take the first one)
        java.util.List<DocumentVersion> versions =
                documentVersionRepository.findByDocumentIdOrderByVersionNumberDesc(documentId);
        if (versions.isEmpty()) {
            throw new BusinessValidationException(
                    "This document has no versions yet — commit a version before submitting for review");
        }

        return openReview(document, versions.get(0), actor);
    }

    // GET ALL REVIEWS (workspace-scoped: only reviews you are assigned to or
    // whose document lives in one of your workspaces; PROJECT_DIRECTOR sees all)
    public List<ReviewCycle> getAllReviews(SystemUser viewer) {

        if (viewer == null || AccessPolicy.isDirector(viewer)) {
            return reviewCycleRepository.findAll();
        }

        List<Long> accessibleWorkspaceIds = workspaceMemberRepository.findByUser(viewer)
                .stream()
                .map(m -> m.getWorkspace().getId())
                .collect(java.util.stream.Collectors.toList());

        return reviewCycleRepository.findAll().stream()
                .filter(r -> canSeeReview(r, viewer, accessibleWorkspaceIds))
                .collect(java.util.stream.Collectors.toList());
    }

    /** Visibility rule: assigned reviewer, or member of the document's workspace. */
    private boolean canSeeReview(ReviewCycle review, SystemUser viewer,
                                 List<Long> accessibleWorkspaceIds) {
        if (review == null) {
            return false;
        }
        if (review.getAssignedReviewer() != null
                && viewer.getId() != null
                && viewer.getId().equals(review.getAssignedReviewer().getId())) {
            return true;
        }
        DocumentVersion version = review.getVersion();
        Document document = version == null ? null : version.getDocument();
        return document != null
                && document.getWorkspace() != null
                && accessibleWorkspaceIds.contains(document.getWorkspace().getId());
    }

    /** True when the viewer may act on this review (assigned reviewer or director). */
    private void ensureCanActOnReview(ReviewCycle review, SystemUser actor) {
        if (AccessPolicy.isDirector(actor)) {
            return;
        }
        boolean assigned = review.getAssignedReviewer() != null
                && actor != null
                && actor.getId() != null
                && actor.getId().equals(review.getAssignedReviewer().getId());
        if (!assigned) {
            throw new BusinessValidationException(
                    "Only the assigned reviewer can manage this review — "
                            + "ask the PROJECT_DIRECTOR to escalate it to you");
        }
    }

    /** True when the actor is a member of the reviewed document's workspace. */
    private boolean isWorkspaceMemberOfReview(ReviewCycle review, SystemUser actor) {
        DocumentVersion version = review == null ? null : review.getVersion();
        Document document = version == null ? null : version.getDocument();
        return document != null
                && document.getWorkspace() != null
                && workspaceMemberRepository.findByWorkspaceId(document.getWorkspace().getId())
                        .stream()
                        .anyMatch(m -> m.getUser() != null
                                && actor != null
                                && actor.getId() != null
                                && actor.getId().equals(m.getUser().getId()));
    }

    // GET REVIEW BY ID (QUALITY_REVIEWER; PROJECT_DIRECTOR bypasses)
    public ReviewCycle getReviewById(Long id, SystemUser actor) {

        if (!AccessPolicy.canReview(actor)) {
            throw new BusinessValidationException(
                    "Only QUALITY_REVIEWER or PROJECT_DIRECTOR can view reviews");
        }

        ReviewCycle review = reviewCycleRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Review Not Found"));

        if (!AccessPolicy.isDirector(actor)) {
            boolean assigned = review.getAssignedReviewer() != null
                    && actor.getId() != null
                    && actor.getId().equals(review.getAssignedReviewer().getId());
            if (!assigned && !isWorkspaceMemberOfReview(review, actor)) {
                throw new BusinessValidationException(
                        "You do not have access to this review");
            }
        }

        return review;
    }

    /** Pending reviews assigned to the current reviewer (director sees all). */
    public List<ReviewCycle> getPendingReviews(SystemUser actor) {

        if (AccessPolicy.isDirector(actor)) {
            return reviewCycleRepository.findByDecision(ReviewDecision.PENDING);
        }
        if (actor == null || actor.getRole() != com.example.demo.entity.UserRole.QUALITY_REVIEWER) {
            throw new BusinessValidationException(
                    "Only QUALITY_REVIEWER or PROJECT_DIRECTOR can view pending reviews");
        }
        return reviewCycleRepository.findByAssignedReviewerIdAndDecision(
                actor.getId(), ReviewDecision.PENDING);
    }

    /** All pending reviews platform-wide (PROJECT_DIRECTOR only). */
    public List<ReviewCycle> getAllPendingReviews(SystemUser actor) {

        if (!AccessPolicy.isDirector(actor)) {
            throw new BusinessValidationException(
                    "Only PROJECT_DIRECTOR can view all pending reviews");
        }
        return reviewCycleRepository.findByDecision(ReviewDecision.PENDING);
    }

    /** Escalate / reassign a review to another reviewer. */
    @Transactional
    public ReviewCycle escalateReview(Long id, Long newReviewerId, SystemUser actor) {

        if (!AccessPolicy.canReview(actor)) {
            throw new BusinessValidationException(
                    "Only QUALITY_REVIEWER or PROJECT_DIRECTOR can escalate reviews");
        }

        ReviewCycle review = reviewCycleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review Not Found"));

        // Non-director reviewers may only escalate reviews assigned to them
        if (!AccessPolicy.isDirector(actor)) {
            ensureCanActOnReview(review, actor);
        }

        SystemUser newReviewer = systemUserRepository.findById(newReviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("New reviewer not found"));

        if (newReviewer.getRole() != com.example.demo.entity.UserRole.QUALITY_REVIEWER
                && newReviewer.getRole() != com.example.demo.entity.UserRole.PROJECT_DIRECTOR) {
            throw new BusinessValidationException(
                    "Reviews can only be reassigned to a QUALITY_REVIEWER");
        }

        review.setAssignedReviewer(newReviewer);
        review.setFeedbackNotes("Escalated/reassigned to " + newReviewer.getUsername());

        ReviewCycle saved = reviewCycleRepository.save(review);

        auditLogService.log(AuditActionType.REVIEW, "ReviewCycle", id,
                "Review #" + id + " escalated/reassigned to " + newReviewer.getUsername());

        return saved;
    }

    // UPDATE REVIEW DECISION (assigned reviewer; PROJECT_DIRECTOR bypasses assignment)
    @Transactional
    public ReviewCycle updateDecision(
            Long id,
            ReviewDecisionDto dto,
            SystemUser actor
    ) {

        if (!AccessPolicy.canReview(actor)) {
            throw new BusinessValidationException(
                    "Only QUALITY_REVIEWER or PROJECT_DIRECTOR can decide reviews");
        }

        ReviewCycle review =
                reviewCycleRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Review Not Found"));

        // Decide rule: PROJECT_DIRECTOR, the assigned reviewer, OR any
        // QUALITY_REVIEWER who is a member of the reviewed document's
        // workspace — workspace members decide directly, no escalation needed.
        if (!AccessPolicy.isDirector(actor)) {
            boolean assigned = review.getAssignedReviewer() != null
                    && actor != null
                    && actor.getId() != null
                    && actor.getId().equals(review.getAssignedReviewer().getId());
            if (!assigned && !isWorkspaceMemberOfReview(review, actor)) {
                throw new BusinessValidationException(
                        "Only the assigned reviewer or a reviewer belonging to "
                                + "the document's workspace can decide this review");
            }
        }

        if (review.getDecision() != ReviewDecision.PENDING) {
            throw new BusinessValidationException(
                    "This review was already decided (" + review.getDecision() + ")");
        }

        ReviewDecision decision;
        try {
            decision = ReviewDecision.valueOf(dto.getDecision());
        } catch (Exception e) {
            throw new BusinessValidationException("Invalid decision: " + dto.getDecision());
        }

        if (decision == ReviewDecision.PENDING) {
            throw new BusinessValidationException("Decision must be APPROVED or REJECTED");
        }

        // Rejection requires feedback notes
        if (decision == ReviewDecision.REJECTED
                && (dto.getFeedbackNotes() == null || dto.getFeedbackNotes().trim().isEmpty())) {
            throw new BusinessValidationException(
                    "Feedback notes are required when rejecting a document");
        }

        review.setDecision(decision);

        String feedback = dto.getFeedbackNotes() != null && !dto.getFeedbackNotes().trim().isEmpty()
                ? dto.getFeedbackNotes()
                : "Marked as " + decision;

        review.setFeedbackNotes(feedback);

        ReviewCycle saved = reviewCycleRepository.save(review);

        // Audit: the decision itself (per review cycle)
        auditLogService.log(AuditActionType.REVIEW, "ReviewCycle", id,
                "Review #" + id + " marked " + decision + " by '"
                        + (actor != null ? actor.getUsername() : "system") + "'"
                        + " — feedback: " + feedback);

        // Sync the version + document status with the review decision
        DocumentVersion version = saved.getVersion();
        Document document = version != null ? version.getDocument() : null;

        if (version != null) {
            version.setStatus(decision == ReviewDecision.APPROVED
                    ? VersionStatus.APPROVED
                    : VersionStatus.REJECTED);
            documentVersionRepository.save(version);
        }

        if (document != null) {
            document.setCurrentStatus(decision == ReviewDecision.APPROVED
                    ? DocumentStatus.APPROVED
                    : DocumentStatus.REJECTED);
            documentRepository.save(document);

            auditLogService.log(AuditActionType.REVIEW, "Document", document.getId(),
                    "Document '" + document.getTitle() + "' marked " + decision
                            + " (review #" + id + ")");
        }

        return saved;
    }

    // DELETE REVIEW (QUALITY_REVIEWER — only their own; PROJECT_DIRECTOR bypasses)
    public String deleteReview(Long id, SystemUser actor) {

        if (!AccessPolicy.canReview(actor)) {
            throw new BusinessValidationException(
                    "Only QUALITY_REVIEWER or PROJECT_DIRECTOR can delete reviews");
        }

        ReviewCycle review = reviewCycleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review Not Found"));

        if (!AccessPolicy.isDirector(actor)) {
            ensureCanActOnReview(review, actor);
        }

        reviewCycleRepository.deleteById(id);

        auditLogService.log(AuditActionType.DELETE, "ReviewCycle", id,
                "Deleted review #" + id);

        return "Review Deleted Successfully";
    }
}
