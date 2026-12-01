package com.example.demo.service;

import com.example.demo.dto.CreateUserDto;
import com.example.demo.dto.SettingsUpdateDto;
import com.example.demo.entity.AuditActionType;
import com.example.demo.entity.Invitation;
import com.example.demo.entity.MemberRole;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.UserRole;
import com.example.demo.entity.Workspace;
import com.example.demo.entity.WorkspaceMember;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.AuditLogRepository;
import com.example.demo.repository.DocumentRepository;
import com.example.demo.repository.DocumentVersionRepository;
import com.example.demo.repository.InvitationRepository;
import com.example.demo.repository.ReviewCycleRepository;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.WorkspaceMemberRepository;
import com.example.demo.repository.WorkspaceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class UserService {

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private WorkspaceRepository workspaceRepository;

    @Autowired
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Autowired
    private InvitationRepository invitationRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private DocumentVersionRepository documentVersionRepository;

    @Autowired
    private ReviewCycleRepository reviewCycleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuditLogService auditLogService;

    @Autowired
    private AuditLogRepository auditLogRepository;

    // ===================== USER MANAGEMENT (ADMIN) =====================

    /**
     * Admin creates a user for any role.
     * Only ADMIN may create PROJECT_DIRECTOR accounts.
     */
    public SystemUser createUser(CreateUserDto dto, SystemUser actor) {
        if (dto.getUsername() == null || dto.getUsername().trim().isEmpty()) {
            throw new BusinessValidationException("Username is required");
        }
        if (dto.getPassword() == null || dto.getPassword().length() < 8) {
            throw new BusinessValidationException("Password must be at least 8 characters");
        }
        UserRole role = parseRole(dto.getRole());
        if (role == null) {
            throw new BusinessValidationException("Invalid role: " + dto.getRole());
        }

        // Role creation rule: there can be only ONE PROJECT_DIRECTOR.
        // No one (not even the director) may create another PROJECT_DIRECTOR.
        if (role == UserRole.PROJECT_DIRECTOR) {
            throw new BusinessValidationException(
                    "There can be only one PROJECT_DIRECTOR — a new one cannot be created");
        }

        ensureUsernameAvailable(dto.getUsername().trim());

        SystemUser user = new SystemUser();
        user.setUsername(dto.getUsername().trim());
        user.setEmail(dto.getEmail());
        user.setPasswordHash(passwordEncoder.encode(dto.getPassword()));
        user.setRole(role);
        user.setIsActive(true);
        user.setCreatedAt(LocalDateTime.now());
        SystemUser saved = systemUserRepository.save(user);

        // Audit: admin-created user
        auditLogService.log(AuditActionType.CREATE, "User", saved.getId(),
                "User '" + saved.getUsername() + "' created with role " + saved.getRole()
                        + (actor != null ? " by '" + actor.getUsername() + "'" : ""));

        return saved;
    }

    public List<SystemUser> getAllUsers() {
        return systemUserRepository.findAll();
    }

    /**
     * Delete a user (PROJECT_DIRECTOR only).
     * Cleans up the user's memberships, invitations and documents first so
     * no orphaned foreign keys remain. The single PROJECT_DIRECTOR cannot be
     * deleted, and a user cannot delete themselves.
     */
    @Transactional
    public String deleteUser(Long userId, SystemUser actor) {

        if (!AccessPolicy.isDirector(actor)) {
            throw new BusinessValidationException(
                    "Only PROJECT_DIRECTOR can delete users");
        }

        SystemUser target = systemUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // There must always be exactly one PROJECT_DIRECTOR: a director row can
        // only be deleted when another PROJECT_DIRECTOR still exists.
        if (target.getRole() == UserRole.PROJECT_DIRECTOR) {
            long directorCount = systemUserRepository.findAll().stream()
                    .filter(u -> u.getRole() == UserRole.PROJECT_DIRECTOR)
                    .count();
            if (directorCount <= 1) {
                throw new BusinessValidationException(
                        "Cannot delete the only PROJECT_DIRECTOR account");
            }
        }

        // A user cannot delete themselves
        if (actor.getId() != null && actor.getId().equals(target.getId())) {
            throw new BusinessValidationException("You cannot delete your own account");
        }

        // Clean up the user's documents (versions + reviews first)
        documentRepository.findByCreatedById(userId).forEach(document -> {
            documentVersionRepository.findByDocumentId(document.getId()).forEach(version ->
                    reviewCycleRepository.deleteByVersionId(version.getId()));
            documentVersionRepository.deleteByDocumentId(document.getId());
            documentRepository.delete(document);
        });

        // Clean up memberships and invitations
        workspaceMemberRepository.deleteAllByUserId(userId);
        invitationRepository.deleteAllByUserId(userId);

        // Audit history is kept, but no longer points at the deleted user
        auditLogRepository.detachActor(userId);

        // Reviews the user was assigned to keep their history; the assignment
        // is cleared so a new reviewer can be (re)assigned.
        reviewCycleRepository.detachReviewer(userId);

        // Workspaces owned by the user are handed over to the acting director
        // instead of being deleted (their documents survive).
        workspaceRepository.findByOwner(target).forEach(ws -> {
            ws.setOwner(actor);
            workspaceRepository.save(ws);
        });

        systemUserRepository.delete(target);

        return "User '" + target.getUsername() + "' deleted successfully";
    }

    /**
     * PROJECT_DIRECTOR changes another user's role.
     * Rules:
     *  - Only PROJECT_DIRECTOR may change roles.
     *  - No user may be assigned the PROJECT_DIRECTOR role.
     *  - The existing PROJECT_DIRECTOR account's role cannot be changed.
     */
    @Transactional
    public SystemUser updateUserRole(Long userId, String newRole, SystemUser actor) {
        if (!AccessPolicy.isDirector(actor)) {
            throw new BusinessValidationException(
                    "Only PROJECT_DIRECTOR can change user roles");
        }

        UserRole role = parseRole(newRole);
        if (role == null) {
            throw new BusinessValidationException("Invalid role: " + newRole);
        }
        if (role == UserRole.PROJECT_DIRECTOR) {
            throw new BusinessValidationException(
                    "PROJECT_DIRECTOR cannot be assigned — there can be only one director");
        }

        SystemUser target = systemUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (target.getRole() == UserRole.PROJECT_DIRECTOR) {
            throw new BusinessValidationException(
                    "The PROJECT_DIRECTOR account's role cannot be changed");
        }
        if (role == target.getRole()) {
            throw new BusinessValidationException(
                    "User already has the role " + role);
        }

        UserRole oldRole = target.getRole();
        target.setRole(role);
        SystemUser saved = systemUserRepository.save(target);

        // Audit: role changed
        auditLogService.log(AuditActionType.UPDATE, "User", saved.getId(),
                "'" + actor.getUsername() + "' changed role of '"
                        + saved.getUsername() + "' from " + oldRole + " to " + role);

        return saved;
    }

    // ===================== SETTINGS (SELF SERVICE) =====================

    /** Load the full profile of the logged-in user (username, email, role). */
    public SystemUser getProfile(SystemUser current) {
        return systemUserRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public SystemUser updateProfile(SystemUser current, SettingsUpdateDto dto) {
        SystemUser user = systemUserRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Change username (must stay unique)
        if (dto.getNewUsername() != null && !dto.getNewUsername().trim().isEmpty()) {
            String newUsername = dto.getNewUsername().trim();
            if (!newUsername.equalsIgnoreCase(user.getUsername())) {
                ensureUsernameAvailable(newUsername);
                user.setUsername(newUsername);
            }
        }

        // Change email
        if (dto.getEmail() != null && !dto.getEmail().trim().isEmpty()) {
            user.setEmail(dto.getEmail().trim());
        }

        // Change password (requires current password verification)
        if (dto.getNewPassword() != null && !dto.getNewPassword().isEmpty()) {
            if (dto.getCurrentPassword() == null
                    || !passwordEncoder.matches(dto.getCurrentPassword(), user.getPasswordHash())) {
                throw new BusinessValidationException("Current password is incorrect");
            }
            if (dto.getNewPassword().length() < 8) {
                throw new BusinessValidationException("New password must be at least 8 characters");
            }
            user.setPasswordHash(passwordEncoder.encode(dto.getNewPassword()));
        }

        SystemUser saved = systemUserRepository.save(user);

        // Audit: profile update
        auditLogService.log(AuditActionType.UPDATE, "User", saved.getId(),
                "User '" + saved.getUsername() + "' updated their profile");

        return saved;
    }

    // ===================== WORKSPACE INVITATIONS =====================

    /**
     * PROJECT_DIRECTOR invites an existing user (by username)
     * to a workspace as EDITOR / REVIEWER / OBSERVER.
     */
    public Invitation inviteMember(String actorUsername, com.example.demo.dto.InviteRequestDto dto) {
        SystemUser inviter = systemUserRepository.findByUsername(actorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Inviter not found"));

        Workspace workspace = workspaceRepository.findById(dto.getWorkspaceId())
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found"));

        SystemUser invitee = systemUserRepository.findByUsername(dto.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No user found with username: " + dto.getUsername()));

        Invitation.InvitePurpose purpose = parsePurpose(dto.getPurpose());
        if (purpose == null) {
            throw new BusinessValidationException(
                    "Invalid purpose (allowed: EDITOR, REVIEWER, OBSERVER)");
        }

        return createInvitation(inviter, workspace, invitee, purpose);
    }

    /**
     * PROJECT_DIRECTOR invites an existing user (by email, with username
     * fallback) to a workspace. Used by the workspace detail page's
     * "Invite Member" form.
     */
    public Invitation inviteMemberByEmail(String actorUsername, com.example.demo.dto.MemberInviteDto dto) {
        SystemUser inviter = systemUserRepository.findByUsername(actorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Inviter not found"));

        Workspace workspace = workspaceRepository.findById(dto.getWorkspaceId())
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found"));

        String identifier = dto.getEmail() == null ? "" : dto.getEmail().trim();
        SystemUser invitee = systemUserRepository.findByEmail(identifier)
                .or(() -> systemUserRepository.findByUsername(identifier))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No user found with email: " + identifier));

        return createInvitation(inviter, workspace, invitee, Invitation.InvitePurpose.EDITOR);
    }

    /** Shared invitation creation (duplicate check + persist + audit). */
    private Invitation createInvitation(SystemUser inviter, Workspace workspace,
                                        SystemUser invitee, Invitation.InvitePurpose purpose) {
        if (workspace.getOwner() != null && workspace.getOwner().getId() != null
                && invitee.getId() != null
                && workspace.getOwner().getId().equals(invitee.getId())) {
            throw new BusinessValidationException(
                    "This user already owns this workspace");
        }

        // No duplicate pending invite for same workspace + user (any purpose)
        boolean alreadyInvited = invitationRepository.findByInviteeAndStatus(
                        invitee, Invitation.InvitationStatus.PENDING).stream()
                .anyMatch(i -> i.getWorkspace().getId().equals(workspace.getId()));
        if (alreadyInvited) {
            throw new BusinessValidationException(
                    "This user already has a pending invitation for this workspace");
        }

        boolean alreadyMember = workspaceMemberRepository
                .findByWorkspaceId(workspace.getId()).stream()
                .anyMatch(m -> m.getUser() != null
                        && invitee.getId() != null
                        && invitee.getId().equals(m.getUser().getId()));
        if (alreadyMember) {
            throw new BusinessValidationException(
                    "User '" + invitee.getUsername() + "' is already a member of this workspace");
        }

        Invitation invitation = new Invitation();
        invitation.setWorkspace(workspace);
        invitation.setInvitee(invitee);
        invitation.setInvitedBy(inviter);
        invitation.setPurpose(purpose);
        invitation.setStatus(Invitation.InvitationStatus.PENDING);
        invitation.setCreatedAt(LocalDateTime.now());
        Invitation savedInvitation = invitationRepository.save(invitation);

        // Audit: member invited
        auditLogService.log(AuditActionType.CREATE, "Invitation", savedInvitation.getId(),
                "'" + inviter.getUsername() + "' invited '" + invitee.getUsername()
                        + "' to workspace '" + workspace.getName() + "' as " + purpose);

        return savedInvitation;
    }

    public List<Invitation> getMyInvitations(String username) {
        SystemUser me = systemUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return invitationRepository.findByInvitee(me);
    }

    @Transactional
    public Invitation respondToInvitation(String username, Long invitationId, boolean accept) {
        SystemUser me = systemUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Invitation invitation = invitationRepository.findById(invitationId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));

        if (!invitation.getInvitee().getId().equals(me.getId())) {
            throw new BusinessValidationException("You can only respond to your own invitations");
        }
        if (invitation.getStatus() != Invitation.InvitationStatus.PENDING) {
            throw new BusinessValidationException("Invitation was already " + invitation.getStatus());
        }

        invitation.setStatus(accept
                ? Invitation.InvitationStatus.ACCEPTED
                : Invitation.InvitationStatus.REJECTED);
        invitation.setRespondedAt(LocalDateTime.now());

        // On accept, add the user to the workspace members with matching role
        if (accept) {
            boolean alreadyMember = workspaceMemberRepository
                    .findByWorkspaceId(invitation.getWorkspace().getId()).stream()
                    .anyMatch(m -> m.getUser().getId().equals(me.getId()));
            if (!alreadyMember) {
                WorkspaceMember member = new WorkspaceMember();
                member.setWorkspace(invitation.getWorkspace());
                member.setUser(me);
                member.setRole(toMemberRole(invitation.getPurpose()));
                member.setJoinedAt(LocalDateTime.now());
                workspaceMemberRepository.save(member);
            }
        }

        Invitation saved = invitationRepository.save(invitation);

        // Audit: invitation response
        auditLogService.log(AuditActionType.UPDATE, "Invitation", invitation.getId(),
                "'" + me.getUsername() + "' " + (accept ? "accepted" : "declined")
                        + " the invitation to workspace '"
                        + invitation.getWorkspace().getName() + "'");

        return saved;
    }

    // ===================== HELPERS =====================

    private void ensureUsernameAvailable(String username) {
        systemUserRepository.findByUsername(username).ifPresent(u -> {
            throw new BusinessValidationException("Username '" + username + "' is already taken");
        });
    }

    private UserRole parseRole(String value) {
        if (value == null) return null;
        try {
            return UserRole.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private Invitation.InvitePurpose parsePurpose(String value) {
        if (value == null) return null;
        try {
            return Invitation.InvitePurpose.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private MemberRole toMemberRole(Invitation.InvitePurpose purpose) {
        if (purpose == Invitation.InvitePurpose.REVIEWER) {
            return MemberRole.ADMIN; // review authority inside the workspace
        }
        return MemberRole.MEMBER;
    }
}