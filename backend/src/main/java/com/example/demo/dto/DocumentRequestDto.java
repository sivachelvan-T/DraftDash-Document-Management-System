package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;

public class DocumentRequestDto {

    @NotBlank
    private String title;

    private Long workspaceId;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public Long getWorkspaceId() {
        return workspaceId;
    }

    public void setWorkspaceId(Long workspaceId) {
        this.workspaceId = workspaceId;
    }
}