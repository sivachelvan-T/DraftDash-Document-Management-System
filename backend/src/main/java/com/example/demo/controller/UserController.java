package com.example.demo.controller;

import com.example.demo.dto.CreateUserDto;
import com.example.demo.dto.InviteRequestDto;
import com.example.demo.dto.RoleUpdateDto;
import com.example.demo.dto.SettingsUpdateDto;
import com.example.demo.entity.Invitation;
import com.example.demo.entity.SystemUser;
import com.example.demo.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService userService;

    // ===================== ADMIN: USER MANAGEMENT =====================

    /**
     * ADMIN creates users for any role. Only ADMIN may create
     * PROJECT_DIRECTOR accounts (enforced in service layer).
     */
    @PostMapping
    @PreAuthorize("hasRole('PROJECT_DIRECTOR')")
    public ResponseEntity<SystemUser> createUser(
            @RequestBody CreateUserDto dto,
            @AuthenticationPrincipal SystemUser actor
    ) {
        return ResponseEntity.ok(userService.createUser(dto, actor));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<List<SystemUser>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    // DELETE USER (PROJECT_DIRECTOR only; the single director cannot be deleted)
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<String> deleteUser(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser actor
    ) {
        return ResponseEntity.ok(userService.deleteUser(id, actor));
    }

    // CHANGE USER ROLE (PROJECT_DIRECTOR only; PROJECT_DIRECTOR role is excluded)
    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('PROJECT_DIRECTOR')")
    public ResponseEntity<SystemUser> changeUserRole(
            @PathVariable Long id,
            @RequestBody RoleUpdateDto dto,
            @AuthenticationPrincipal SystemUser actor
    ) {
        return ResponseEntity.ok(userService.updateUserRole(id, dto.getRole(), actor));
    }

    // ===================== SETTINGS (SELF SERVICE) =====================

    /** Profile of the logged-in user (used to prefill the Settings page). */
    @GetMapping("/me")
    public ResponseEntity<SystemUser> getMyProfile(
            @AuthenticationPrincipal SystemUser me
    ) {
        SystemUser user = userService.getProfile(me);
        // Never leak the password hash
        user.setPasswordHash(null);
        return ResponseEntity.ok(user);
    }

    /** Change username / email / password for the logged-in user. */
    @PutMapping("/me")
    public ResponseEntity<SystemUser> updateMySettings(
            @RequestBody SettingsUpdateDto dto,
            @AuthenticationPrincipal SystemUser me
    ) {
        SystemUser updated = userService.updateProfile(me, dto);
        // Never leak the password hash
        updated.setPasswordHash(null);
        return ResponseEntity.ok(updated);
    }

    // ===================== WORKSPACE INVITATIONS =====================

    /**
     * PROJECT_DIRECTOR (or ADMIN) invites a member by username
     * to a workspace to edit / review / observe.
     */
    @PostMapping("/invitations")
    @PreAuthorize("hasAnyRole('PROJECT_DIRECTOR')")
    public ResponseEntity<Invitation> inviteMember(
            @RequestBody InviteRequestDto dto,
            @AuthenticationPrincipal SystemUser actor
    ) {
        return ResponseEntity.ok(
                userService.inviteMember(actor.getUsername(), dto));
    }

    /** Invitations for the logged-in user (notification inbox). */
    @GetMapping("/invitations")
    public ResponseEntity<List<Invitation>> getMyInvitations(
            @AuthenticationPrincipal SystemUser me
    ) {
        return ResponseEntity.ok(
                userService.getMyInvitations(me.getUsername()));
    }

    /** Accept an invitation. */
    @PostMapping("/invitations/{id}/accept")
    public ResponseEntity<Invitation> acceptInvitation(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser me
    ) {
        return ResponseEntity.ok(
                userService.respondToInvitation(me.getUsername(), id, true));
    }

    /** Reject an invitation. */
    @PostMapping("/invitations/{id}/reject")
    public ResponseEntity<Invitation> rejectInvitation(
            @PathVariable Long id,
            @AuthenticationPrincipal SystemUser me
    ) {
        return ResponseEntity.ok(
                userService.respondToInvitation(me.getUsername(), id, false));
    }
}