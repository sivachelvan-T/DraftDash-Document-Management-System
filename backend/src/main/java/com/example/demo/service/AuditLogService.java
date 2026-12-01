// ===============================
// AuditLogService.java
// ===============================

package com.example.demo.service;

import com.example.demo.entity.AuditActionType;
import com.example.demo.entity.AuditLog;
import com.example.demo.entity.SystemUser;
import com.example.demo.repository.AuditLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuditLogService {

    @Autowired
    private AuditLogRepository auditLogRepository;

    // GET ALL AUDIT LOGS
    public List<AuditLog> getAllLogs() {
        return auditLogRepository.findAll();
    }

    // RECENT PLATFORM-WIDE ACTIVITY (latest 20 entries)
    public List<AuditLog> getRecentLogs() {
        return auditLogRepository.findAll(
                PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "id")))
                .getContent();
    }

    // AUDIT HISTORY OF A DOCUMENT (all entries targeting the document)
    public List<AuditLog> getDocumentAudit(Long docId) {
        return auditLogRepository.findByTargetEntityAndTargetIdOrderByIdDesc("Document", docId);
    }

    // GET AUDIT LOG BY ID
    public AuditLog getLogById(Long id) {
        return auditLogRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Audit Log Not Found"));
    }

    /**
     * Records an action performed by the currently authenticated user.
     * Auditing must never break the business flow, so failures are swallowed.
     */
    public void log(AuditActionType actionType, String targetEntity, Long targetId, String description) {
        try {
            AuditLog entry = new AuditLog();
            entry.setActor(currentUser());
            entry.setActionType(actionType);
            entry.setTargetEntity(targetEntity);
            entry.setTargetId(targetId);
            entry.setDescription(description);
            auditLogRepository.save(entry);
        } catch (Exception ignored) {
            // auditing is best-effort
        }
    }

    private SystemUser currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof SystemUser) {
            return (SystemUser) auth.getPrincipal();
        }
        return null;
    }
}