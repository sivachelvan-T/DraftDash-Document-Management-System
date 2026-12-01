package com.example.demo.controller;

import com.example.demo.dto.DocumentRequestDto;
import com.example.demo.entity.Document;
import com.example.demo.entity.SystemUser;
import com.example.demo.service.DocumentService;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    @Autowired
    private DocumentService documentService;

    // CREATE DOCUMENT (CONTENT_CREATOR only — the director does not create documents)
    @PostMapping
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR')")
    public ResponseEntity<Document> create(
            @Valid @RequestBody DocumentRequestDto requestDto,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                documentService.createDocument(requestDto, actor)
        );
    }

    // GET ALL DOCUMENTS (workspace-scoped: only docs of your workspaces)
    @GetMapping
    public ResponseEntity<List<Document>> getAll(
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                documentService.getAllDocuments(viewer)
        );
    }

    // GET DOCUMENT BY ID (workspace-scoped)
    @GetMapping("/{id}")
    public ResponseEntity<Document> getById(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser viewer
    ) {

        return ResponseEntity.ok(
                documentService.getDocumentById(id, viewer)
        );
    }

    // UPDATE DOCUMENT (owning CONTENT_CREATOR only)
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR')")
    public ResponseEntity<Document> update(
            @PathVariable Long id,
            @RequestBody DocumentRequestDto requestDto,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                documentService.updateDocument(id, requestDto, actor)
        );
    }

    // SUBMIT DOCUMENT: DRAFT -> IN_REVIEW (owning CONTENT_CREATOR only)
    @PostMapping("/{id}/submit")
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR')")
    public ResponseEntity<Document> submit(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                documentService.submitDocument(id, actor)
        );
    }

    // RETRACT DOCUMENT: IN_REVIEW -> DRAFT (owning CONTENT_CREATOR only)
    @PostMapping("/{id}/retract")
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR')")
    public ResponseEntity<Document> retract(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                documentService.retractDocument(id, actor)
        );
    }

    // ARCHIVE DOCUMENT: APPROVED|REJECTED -> ARCHIVED (PROJECT_DIRECTOR OR CONTENT_CREATOR)
    @PostMapping("/{id}/archive")
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR','PROJECT_DIRECTOR')")
    public ResponseEntity<Document> archive(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                documentService.archiveDocument(id, actor)
        );
    }

    // DELETE DOCUMENT (PROJECT_DIRECTOR OR owning CONTENT_CREATOR)
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('CONTENT_CREATOR','PROJECT_DIRECTOR')")
    public ResponseEntity<String> delete(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {

        return ResponseEntity.ok(
                documentService.deleteDocument(id, actor)
        );
    }
}