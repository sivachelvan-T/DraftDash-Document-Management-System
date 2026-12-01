package com.example.demo.entity;

/**
 * Version lifecycle status (Reference 2):
 * DRAFT -> SUBMITTED -> APPROVED | REJECTED
 */
public enum VersionStatus {

    /** Version is still being edited. */
    DRAFT,

    /** Version has been submitted for review. */
    SUBMITTED,

    /** Version has been approved by a reviewer. */
    APPROVED,

    /** Version has been rejected by a reviewer. */
    REJECTED
}