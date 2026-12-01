package com.example.demo.controller;

import com.example.demo.dto.ReviewCycleResponseDto;
import com.example.demo.dto.ReviewDecisionDto;
import com.example.demo.entity.ReviewCycle;
import com.example.demo.entity.SystemUser;
import com.example.demo.service.ReviewService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    @Autowired
    private ReviewService reviewService;

    // CREATE REVIEW (QUALITY_REVIEWER; PROJECT_DIRECTOR bypasses)
    @PostMapping
    @PreAuthorize("hasAnyRole('QUALITY_REVIEWER','PROJECT_DIRECTOR')")
    public ResponseEntity<ReviewCycle> createReview(
            @RequestBody ReviewCycleResponseDto dto,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                reviewService.createReview(dto, actor)
        );
    }

    // SUBMIT FOR REVIEW (CONTENT_CREATOR; QUALITY_REVIEWER/PROJECT_DIRECTOR too).
    // The LAST created version is submitted automatically — no version/reviewer
    // selection needed. Shows up in the QUALITY_REVIEWER and PROJECT_DIRECTOR
    // review pages.
    @PostMapping("/submit-for-review")
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR','QUALITY_REVIEWER','PROJECT_DIRECTOR')")
    public ResponseEntity<ReviewCycle> submitForReview(
            @RequestBody java.util.Map<String, Long> body,
            @AuthenticationPrincipal SystemUser actor
    ) {

        Long documentId = body.get("documentId");
        return ResponseEntity.ok(
                reviewService.submitForReview(documentId, actor)
        );
    }

    // GET ALL REVIEWS (workspace-scoped: assigned to you or in your workspaces;
    // PROJECT_DIRECTOR sees everything)
    @GetMapping
    public ResponseEntity<List<ReviewCycle>> getAllReviews(
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                reviewService.getAllReviews(viewer)
        );
    }

    // PENDING REVIEWS ASSIGNED TO THE CURRENT REVIEWER (QUALITY_REVIEWER)
    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('QUALITY_REVIEWER','PROJECT_DIRECTOR')")
    public ResponseEntity<List<ReviewCycle>> getPendingReviews(
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                reviewService.getPendingReviews(actor)
        );
    }

    // ALL PENDING REVIEWS PLATFORM-WIDE (PROJECT_DIRECTOR only)
    @GetMapping("/all-pending")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<List<ReviewCycle>> getAllPendingReviews(
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                reviewService.getAllPendingReviews(actor)
        );
    }

    // GET REVIEW BY ID (PROJECT_DIRECTOR, QUALITY_REVIEWER)
    @GetMapping("/{id}")
    public ResponseEntity<ReviewCycle> getReviewById(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                reviewService.getReviewById(id, actor)
        );
    }

    // UPDATE REVIEW DECISION (QUALITY_REVIEWER; PROJECT_DIRECTOR bypasses assignment)
    @PutMapping("/{id}/decision")
    @PreAuthorize("hasAnyRole('QUALITY_REVIEWER','PROJECT_DIRECTOR')")
    public ResponseEntity<ReviewCycle> updateDecision(
            @PathVariable Long id,
            @RequestBody ReviewDecisionDto dto,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                reviewService.updateDecision(id, dto, actor)
        );
    }

    // ESCALATE / REASSIGN REVIEW (QUALITY_REVIEWER, PROJECT_DIRECTOR)
    @PostMapping("/{id}/escalate")
    @PreAuthorize("hasAnyRole('QUALITY_REVIEWER','PROJECT_DIRECTOR')")
    public ResponseEntity<ReviewCycle> escalateReview(
            @PathVariable Long id,
            @RequestBody java.util.Map<String, Long> body,
            @AuthenticationPrincipal SystemUser actor
    ) {

        Long newReviewerId = body.get("newReviewerId");
        return ResponseEntity.ok(
                reviewService.escalateReview(id, newReviewerId, actor)
        );
    }

    // DELETE REVIEW (QUALITY_REVIEWER; PROJECT_DIRECTOR bypasses)
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('QUALITY_REVIEWER','PROJECT_DIRECTOR')")
    public ResponseEntity<String> deleteReview(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                reviewService.deleteReview(id, actor)
        );
    }
}
