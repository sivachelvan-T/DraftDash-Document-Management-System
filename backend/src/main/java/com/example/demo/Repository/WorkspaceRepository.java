package com.example.demo.repository;

import com.example.demo.entity.SystemUser;
import com.example.demo.entity.Workspace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface WorkspaceRepository
        extends JpaRepository<Workspace, Long> {

    /** Workspaces owned by the given user. */
    List<Workspace> findByOwner(SystemUser owner);

    /**
     * Workspaces the user owns OR has been added to as a member
     * (i.e. workspaces they were invited to and accepted).
     */
    @Query("""
            SELECT DISTINCT w FROM Workspace w
            WHERE w.owner = :user
               OR w.id IN (
                   SELECT m.workspace.id FROM WorkspaceMember m
                   WHERE m.user = :user
               )
            """)
    List<Workspace> findAccessibleWorkspaces(@Param("user") SystemUser user);

    /**
     * True when the user owns the workspace or is a member of it.
     */
    @Query("""
            SELECT COUNT(w) > 0 FROM Workspace w
            WHERE w.id = :workspaceId
              AND (w.owner = :user
                   OR w.id IN (
                       SELECT m.workspace.id FROM WorkspaceMember m
                       WHERE m.user = :user
                   ))
            """)
    boolean isAccessible(@Param("workspaceId") Long workspaceId,
                         @Param("user") SystemUser user);
}