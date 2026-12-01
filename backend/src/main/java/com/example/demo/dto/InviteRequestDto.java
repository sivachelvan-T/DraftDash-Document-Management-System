package com.example.demo.dto;

public class InviteRequestDto {

    /** Username of the user being invited */
    private String username;

    private Long workspaceId;

    /** EDITOR, REVIEWER, OBSERVER */
    private String purpose;

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public Long getWorkspaceId() {
        return workspaceId;
    }

    public void setWorkspaceId(Long workspaceId) {
        this.workspaceId = workspaceId;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }
}