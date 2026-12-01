package com.example.demo.repository;

import com.example.demo.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AuditLogRepository
        extends JpaRepository<AuditLog, Long> {

    /** All audit entries targeting a given entity (e.g. a document). */
    List<AuditLog> findByTargetEntityAndTargetIdOrderByIdDesc(String targetEntity, Long targetId);

    /** Detach audit entries from a user being deleted (history is kept). */
    @Modifying
    @Query("UPDATE AuditLog a SET a.actor = null WHERE a.actor.id = :userId")
    void detachActor(@Param("userId") Long userId);
}
