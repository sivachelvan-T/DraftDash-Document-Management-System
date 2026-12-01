package com.example.demo.controller;

import com.example.demo.dto.WorkspaceRequestDto;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.Workspace;
import com.example.demo.service.WorkspaceService;
import com.example.demo.service.UserService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceController {

    @Autowired
    private WorkspaceService workspaceService;

    @Autowired
    private UserService userService;

    // CREATE WORKSPACE (PROJECT_DIRECTOR, CONTENT_CREATOR)
    @PostMapping
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR','CONTENT_CREATOR')")
    public ResponseEntity<Workspace> createWorkspace(
            @RequestBody WorkspaceRequestDto requestDto,
            @AuthenticationPrincipal SystemUser actor
    ) {

        Workspace workspace =
                workspaceService.createWorkspace(requestDto, actor);

        return ResponseEntity.ok(workspace);
    }

    // WORKSPACE SUMMARY (PROJECT_DIRECTOR, CONTENT_CREATOR)
    @GetMapping("/{id}/summary")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR','CONTENT_CREATOR')")
    public ResponseEntity<com.example.demo.dto.WorkspaceSummaryDto> getWorkspaceSummary(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                workspaceService.getWorkspaceSummary(id, viewer)
        );
    }

    // ADD MEMBER DIRECTLY (PROJECT_DIRECTOR only)
    @PostMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<com.example.demo.entity.WorkspaceMember> addMember(
            @PathVariable Long id,
            @RequestBody java.util.Map<String, String> body,
            @AuthenticationPrincipal SystemUser actor
    ) {

        String username = body.get("username");
        return ResponseEntity.ok(
                workspaceService.addMember(id, username, actor)
        );
    }

    // GET ALL WORKSPACES (access-aware: invited members only see their workspaces)
    @GetMapping
    public ResponseEntity<List<Workspace>> getAllWorkspaces(
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                workspaceService.getAllWorkspaces(viewer)
        );
    }

    // GET WORKSPACE BY ID (access-aware)
    @GetMapping("/{id}")
    public ResponseEntity<Workspace> getWorkspaceById(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                workspaceService.getWorkspaceById(id, viewer)
        );
    }

    // UPDATE WORKSPACE (PROJECT_DIRECTOR, CONTENT_CREATOR only — reviewers are read-only)
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR','CONTENT_CREATOR')")
    public ResponseEntity<Workspace> updateWorkspace(
            @PathVariable Long id,
            @RequestBody WorkspaceRequestDto requestDto
    ) {

        return ResponseEntity.ok(
                workspaceService.updateWorkspace(id, requestDto)
        );
    }

    // DELETE WORKSPACE
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<String> deleteWorkspace(
            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                workspaceService.deleteWorkspace(id)
        );
    }

    // INVITE MEMBER BY EMAIL/USERNAME (PROJECT_DIRECTOR only) — creates a real
    // PENDING invitation that appears in the invitee's invitations inbox.
    @PostMapping("/invite")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<com.example.demo.entity.Invitation> inviteMember(
            @RequestBody com.example.demo.dto.MemberInviteDto inviteDto,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                userService.inviteMemberByEmail(actor.getUsername(), inviteDto)
        );
    }
}
