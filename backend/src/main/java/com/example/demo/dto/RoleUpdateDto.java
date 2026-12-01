package com.example.demo.dto;

/**
 * Request body for PROJECT_DIRECTOR changing another user's role.
 * The PROJECT_DIRECTOR role itself is never assignable here.
 */
public class RoleUpdateDto {

    private String role;

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }
}