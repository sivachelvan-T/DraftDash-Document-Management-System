package com.example.demo.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "invitations")
public class Invitation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "workspace_id", nullable = false)
    private Workspace workspace;

    @ManyToOne
    @JoinColumn(name = "invitee_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"password", "passwordHash", "authorities", "accountNonExpired", "accountNonLocked", "credentialsNonExpired", "enabled", "isActive"})
    private SystemUser invitee;

    @ManyToOne
    @JoinColumn(name = "invited_by_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"password", "passwordHash", "authorities", "accountNonExpired", "accountNonLocked", "credentialsNonExpired", "enabled", "isActive"})
    private SystemUser invitedBy;

    /** Desired workspace participation: EDITOR, REVIEWER, OBSERVER */
    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "VARCHAR(50)")
    private InvitePurpose purpose;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "VARCHAR(20)", nullable = false)
    private InvitationStatus status = InvitationStatus.PENDING;

    private LocalDateTime createdAt;

    private LocalDateTime respondedAt;

    public Invitation() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Workspace getWorkspace() {
        return workspace;
    }

    public void setWorkspace(Workspace workspace) {
        this.workspace = workspace;
    }

    public SystemUser getInvitee() {
        return invitee;
    }

    public void setInvitee(SystemUser invitee) {
        this.invitee = invitee;
    }

    public SystemUser getInvitedBy() {
        return invitedBy;
    }

    public void setInvitedBy(SystemUser invitedBy) {
        this.invitedBy = invitedBy;
    }

    public InvitePurpose getPurpose() {
        return purpose;
    }

    public void setPurpose(InvitePurpose purpose) {
        this.purpose = purpose;
    }

    public InvitationStatus getStatus() {
        return status;
    }

    public void setStatus(InvitationStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getRespondedAt() {
        return respondedAt;
    }

    public void setRespondedAt(LocalDateTime respondedAt) {
        this.respondedAt = respondedAt;
    }

    public enum InvitationStatus {
        PENDING,
        ACCEPTED,
        REJECTED
    }

    public enum InvitePurpose {
        EDITOR,
        REVIEWER,
        OBSERVER
    }
}