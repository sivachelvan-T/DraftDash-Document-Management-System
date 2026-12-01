package com.example.demo.repository;

import com.example.demo.entity.SystemUser;
import com.example.demo.entity.WorkspaceMember;
import com.example.demo.entity.Workspace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface WorkspaceMemberRepository
        extends JpaRepository<WorkspaceMember, Long> {

    List<WorkspaceMember> findByWorkspace(Workspace workspace);

    /** Memberships of a user (workspaces they were invited to and accepted). */
    List<WorkspaceMember> findByUser(SystemUser user);

    /** Remove all memberships of a user (used when deleting the user). */
    @Modifying
    @Query("DELETE FROM WorkspaceMember m WHERE m.user.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);

    List<WorkspaceMember> findByWorkspaceId(Long workspaceId);

    void deleteByWorkspaceId(Long workspaceId);
}
