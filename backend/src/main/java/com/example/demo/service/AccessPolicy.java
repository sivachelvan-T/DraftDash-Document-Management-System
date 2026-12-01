package com.example.demo.service;

import com.example.demo.entity.SystemUser;
import com.example.demo.entity.UserRole;
import com.example.demo.exception.BusinessValidationException;

/**
 * Centralized authorization rules (Reference 1).
 *
 * PROJECT_DIRECTOR is the platform superuser: every check below short-circuits
 * to "allow" for PROJECT_DIRECTOR, so no service-level rule (ownership,
 * membership, reviewer assignment) can ever block that role.
 */
public final class AccessPolicy {

    private AccessPolicy() {
    }

    /** True when the user may act with unrestricted (superuser) power. */
    public static boolean isDirector(SystemUser user) {
        return user != null && user.getRole() == UserRole.PROJECT_DIRECTOR;
    }

    /** True for roles that may create/manage documents (plus the director). */
    public static boolean canManageDocuments(SystemUser user) {
        return isDirector(user)
                || (user != null && user.getRole() == UserRole.CONTENT_CREATOR);
    }

    /** True for roles allowed to review / decide (plus the director). */
    public static boolean canReview(SystemUser user) {
        return isDirector(user)
                || (user != null && user.getRole() == UserRole.QUALITY_REVIEWER);
    }

    /**
     * True for roles allowed to submit a document for review — the content
     * creator submits their own work, reviewers/directors may as well.
     */
    public static boolean canSubmitForReview(SystemUser user) {
        return isDirector(user) || user != null && (
                user.getRole() == UserRole.CONTENT_CREATOR
                || user.getRole() == UserRole.QUALITY_REVIEWER);
    }

    /** True for roles allowed to read audit history (plus the director). */
    public static boolean canViewAudit(SystemUser user) {
        return isDirector(user)
                || (user != null && user.getRole() == UserRole.QUALITY_REVIEWER);
    }

    /** Throws when the user is not allowed to perform the action. */
    public static void allow(SystemUser user, String action) {
        if (isDirector(user)) {
            return; // PROJECT_DIRECTOR bypasses every restriction
        }
        throw new BusinessValidationException(
                "You are not allowed to " + action);
    }

    /** The role name for error messages. */
    public static String roleOf(SystemUser user) {
        return user == null || user.getRole() == null ? "UNKNOWN" : user.getRole().name();
    }
}
