// ===============================
// AuditController.java
// ===============================

package com.example.demo.controller;

import com.example.demo.entity.AuditLog;
import com.example.demo.service.AuditLogService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/audit-logs")
public class AuditController {

    @Autowired
    private AuditLogService auditLogService;

    // Only ADMIN and PROJECT_DIRECTOR may inspect the full audit trail
    @GetMapping
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<List<AuditLog>> getAllLogs() {

        return ResponseEntity.ok(
                auditLogService.getAllLogs()
        );
    }

    // RECENT PLATFORM-WIDE ACTIVITY (PROJECT_DIRECTOR only)
    @GetMapping("/recent")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<List<AuditLog>> getRecentLogs() {

        return ResponseEntity.ok(
                auditLogService.getRecentLogs()
        );
    }

    // AUDIT HISTORY OF A DOCUMENT (PROJECT_DIRECTOR, QUALITY_REVIEWER)
    @GetMapping("/document/{docId}")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR','QUALITY_REVIEWER')")
    public ResponseEntity<List<AuditLog>> getDocumentAudit(
            @PathVariable Long docId
    ) {

        return ResponseEntity.ok(
                auditLogService.getDocumentAudit(docId)
        );
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<AuditLog> getLog(
            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                auditLogService.getLogById(id)
        );
    }
}
