package com.example.demo.entity;

/**
 * Document lifecycle status (Reference 2):
 * DRAFT -> IN_REVIEW -> APPROVED | REJECTED -> ARCHIVED
 */
public enum DocumentStatus {

    /** Document is being edited; not yet submitted for review. */
    DRAFT,

    /** Document is currently under quality review. */
    IN_REVIEW,

    /** Document has been approved by a reviewer. */
    APPROVED,

    /** Document has been rejected by a reviewer. */
    REJECTED,

    /** Document is archived and read-only. */
    ARCHIVED
}