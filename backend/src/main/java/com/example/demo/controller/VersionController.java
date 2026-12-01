package com.example.demo.controller;

import com.example.demo.dto.VersionCompareDto;
import com.example.demo.dto.VersionRequestDto;
import com.example.demo.entity.DocumentVersion;
import com.example.demo.entity.SystemUser;
import com.example.demo.service.VersionService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/versions")
public class VersionController {

    @Autowired
    private VersionService versionService;

    // CREATE VERSION (CONTENT_CREATOR; PROJECT_DIRECTOR bypasses)
    @PostMapping
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR','PROJECT_DIRECTOR')")
    public ResponseEntity<DocumentVersion> createVersion(
            @RequestBody VersionRequestDto requestDto,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                versionService.createVersion(requestDto, actor)
        );
    }

    // GET ALL VERSIONS (workspace-scoped: only versions of documents in the
    // workspaces you belong to; PROJECT_DIRECTOR sees everything)
    @GetMapping
    public ResponseEntity<List<DocumentVersion>> getAllVersions(
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                versionService.getAllVersions(viewer)
        );
    }

    // VERSIONS OF A DOCUMENT (workspace-scoped)
    @GetMapping("/document/{docId}")
    public ResponseEntity<List<DocumentVersion>> getVersionsByDocument(
            @PathVariable Long docId,
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                versionService.getVersionsByDocument(docId, viewer)
        );
    }

    // COMPARE TWO VERSIONS (workspace-scoped)
    @GetMapping("/compare")
    public ResponseEntity<VersionCompareDto> compareVersions(
            @RequestParam Long sourceId,
            @RequestParam Long targetId,
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                versionService.compareVersions(sourceId, targetId, viewer)
        );
    }

    // GET VERSION BY ID (workspace-scoped)
    @GetMapping("/{id}")
    public ResponseEntity<DocumentVersion> getVersionById(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                versionService.getVersionById(id, viewer)
        );
    }

    // DELETE VERSION (workspace-scoped + owner-only)
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR','PROJECT_DIRECTOR')")
    public ResponseEntity<String> deleteVersion(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                versionService.deleteVersion(id, actor)
        );
    }
}