package com.example.demo.entity;

/**
 * Application roles.
 * Note: ADMIN has been removed — PROJECT_DIRECTOR is the platform superuser.
 */
public enum UserRole {
    PROJECT_DIRECTOR,
    CONTENT_CREATOR,
    QUALITY_REVIEWER,
    GUEST_OBSERVER
}