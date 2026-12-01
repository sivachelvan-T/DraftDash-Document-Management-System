package com.example.demo.repository;

import com.example.demo.entity.ReviewCycle;
import com.example.demo.entity.ReviewDecision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewCycleRepository
        extends JpaRepository<ReviewCycle, Long> {

    void deleteByVersionId(Long versionId);

    /** Reviews attached to a specific version. */
    List<ReviewCycle> findByVersionId(Long versionId);

    /** All reviews attached to any version of a document. */
    List<ReviewCycle> findByVersionDocumentId(Long documentId);

    /** Reviews of a version with a specific decision (e.g. PENDING). */
    List<ReviewCycle> findByVersionIdAndDecision(Long versionId, ReviewDecision decision);

    /** All reviews with a specific decision (e.g. all PENDING platform-wide). */
    List<ReviewCycle> findByDecision(ReviewDecision decision);

    /** Reviews assigned to a specific reviewer with a specific decision. */
    List<ReviewCycle> findByAssignedReviewerIdAndDecision(Long reviewerId, ReviewDecision decision);

    /** Detach reviews from a reviewer being deleted (history is kept). */
    @Modifying
    @Query("UPDATE ReviewCycle r SET r.assignedReviewer = null WHERE r.assignedReviewer.id = :reviewerId")
    void detachReviewer(@Param("reviewerId") Long reviewerId);
}
