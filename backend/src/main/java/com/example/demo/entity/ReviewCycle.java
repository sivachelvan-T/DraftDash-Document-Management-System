package com.example.demo.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "review_cycles")
public class ReviewCycle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "version_id")
    private DocumentVersion version;

    @ManyToOne
    @JoinColumn(name = "reviewer_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"password", "passwordHash", "authorities", "accountNonExpired", "accountNonLocked", "credentialsNonExpired", "enabled", "isActive"})
    private SystemUser assignedReviewer;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "VARCHAR(50)")
    private ReviewDecision decision;

    @Column(columnDefinition = "TEXT")
    private String feedbackNotes;

    public Long getId() {
        return id;
    }

    public DocumentVersion getVersion() {
        return version;
    }

    public void setVersion(DocumentVersion version) {
        this.version = version;
    }

    public SystemUser getAssignedReviewer() {
        return assignedReviewer;
    }

    public void setAssignedReviewer(SystemUser assignedReviewer) {
        this.assignedReviewer = assignedReviewer;
    }

    public ReviewDecision getDecision() {
        return decision;
    }

    public void setDecision(ReviewDecision decision) {
        this.decision = decision;
    }

    public String getFeedbackNotes() {
        return feedbackNotes;
    }

    public void setFeedbackNotes(String feedbackNotes) {
        this.feedbackNotes = feedbackNotes;
    }
}