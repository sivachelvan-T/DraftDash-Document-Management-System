package com.example.demo.repository;

import com.example.demo.entity.Invitation;
import com.example.demo.entity.SystemUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface InvitationRepository extends JpaRepository<Invitation, Long> {

    List<Invitation> findByInvitee(SystemUser invitee);

    /** Remove all invitations involving the user (as invitee or inviter). */
    @Modifying
    @Query("DELETE FROM Invitation i WHERE i.invitee.id = :userId OR i.invitedBy.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);

    List<Invitation> findByInviteeAndStatus(SystemUser invitee, Invitation.InvitationStatus status);

    List<Invitation> findByWorkspaceId(Long workspaceId);

    /** Remove all invitations for a workspace (used when deleting the workspace). */
    @Modifying
    @Query("DELETE FROM Invitation i WHERE i.workspace.id = :workspaceId")
    void deleteByWorkspaceId(@Param("workspaceId") Long workspaceId);
}