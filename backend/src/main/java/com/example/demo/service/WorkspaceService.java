package com.example.demo.service;

import com.example.demo.dto.WorkspaceRequestDto;
import com.example.demo.dto.WorkspaceSummaryDto;
import com.example.demo.entity.AuditActionType;
import com.example.demo.entity.Document;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.UserRole;
import com.example.demo.entity.Workspace;
import com.example.demo.entity.WorkspaceMember;
import com.example.demo.entity.WorkspaceStatus;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.DocumentRepository;
import com.example.demo.repository.DocumentVersionRepository;
import com.example.demo.repository.InvitationRepository;
import com.example.demo.repository.ReviewCycleRepository;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.WorkspaceMemberRepository;
import com.example.demo.repository.WorkspaceRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WorkspaceService {

    @Autowired
    private WorkspaceRepository workspaceRepository;

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Autowired
    private DocumentVersionRepository documentVersionRepository;

    @Autowired
    private ReviewCycleRepository reviewCycleRepository;

    @Autowired
    private InvitationRepository invitationRepository;

    @Autowired
    private AuditLogService auditLogService;

    // CREATE WORKSPACE (creator becomes the owner so the workspace shows up for them)
    @Transactional
    public Workspace createWorkspace(
            WorkspaceRequestDto requestDto,
            SystemUser actor
    ) {

        Workspace workspace = new Workspace();

        workspace.setName(
                requestDto.getName()
        );

        workspace.setDescription(
                requestDto.getDescription()
        );

        workspace.setCapacityLimit(
                requestDto.getCapacityLimit()
        );

        workspace.setStatus(
                WorkspaceStatus.ACTIVE
        );

        // Owner resolution: the creating user owns the workspace by default.
        // PROJECT_DIRECTOR may assign a different owner explicitly.
        SystemUser owner = actor;
        if (AccessPolicy.isDirector(actor) && requestDto.getOwnerId() != null) {
            owner = systemUserRepository.findById(requestDto.getOwnerId())
                    .orElseThrow(() ->
                            new ResourceNotFoundException("Owner Not Found"));
        }
        workspace.setOwner(owner);

        Workspace saved = workspaceRepository.save(workspace);

        // The owner is also added as a member so access queries match
        WorkspaceMember ownerMember = new WorkspaceMember();
        ownerMember.setWorkspace(saved);
        ownerMember.setUser(owner);
        ownerMember.setRole(com.example.demo.entity.MemberRole.ADMIN);
        ownerMember.setJoinedAt(java.time.LocalDateTime.now());
        workspaceMemberRepository.save(ownerMember);

        auditLogService.log(AuditActionType.CREATE, "Workspace", saved.getId(),
                "Created workspace '" + saved.getName() + "'");

        return saved;
    }

    // GET ALL WORKSPACES (access-aware)
    /**
     * PROJECT_DIRECTOR (and ADMIN) see every workspace.
     * Other users see the workspaces they own or were invited to (and accepted).
     */
    public List<Workspace> getAllWorkspaces(SystemUser viewer) {

        if (viewer == null || AccessPolicy.isDirector(viewer)) {
            return workspaceRepository.findAll();
        }
        return workspaceRepository.findAccessibleWorkspaces(viewer);
    }

    // GET WORKSPACE BY ID (authenticated; PROJECT_DIRECTOR always allowed)
    public Workspace getWorkspaceById(Long id, SystemUser viewer) {

        Workspace workspace = workspaceRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Workspace Not Found"));

        ensureCanView(workspace, viewer);
        return workspace;
    }

    /** View rule: directors/admins see all; members see owned/invited workspaces. */
    private void ensureCanView(Workspace workspace, SystemUser viewer) {
        if (viewer == null || AccessPolicy.isDirector(viewer)) {
            return;
        }
        boolean owner = workspace.getOwner() != null
                && viewer.getId() != null
                && viewer.getId().equals(workspace.getOwner().getId());
        boolean member = workspaceMemberRepository.findByWorkspaceId(workspace.getId())
                .stream()
                .anyMatch(m -> m.getUser() != null
                        && viewer.getId() != null
                        && viewer.getId().equals(m.getUser().getId()));
        if (!owner && !member) {
            throw new BusinessValidationException(
                    "You do not have access to this workspace");
        }
    }

    // WORKSPACE SUMMARY (PROJECT_DIRECTOR, CONTENT_CREATOR)
    public WorkspaceSummaryDto getWorkspaceSummary(Long id, SystemUser viewer) {

        if (!AccessPolicy.isDirector(viewer)
                && (viewer == null || viewer.getRole() != UserRole.CONTENT_CREATOR)) {
            throw new BusinessValidationException(
                    "Only PROJECT_DIRECTOR or CONTENT_CREATOR can view workspace summaries");
        }

        Workspace workspace = workspaceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace Not Found"));

        WorkspaceSummaryDto summary = new WorkspaceSummaryDto();
        summary.setId(workspace.getId());
        summary.setName(workspace.getName());
        summary.setStatus(workspace.getStatus() == null ? null : workspace.getStatus().name());
        summary.setMemberCount(workspaceMemberRepository.findByWorkspaceId(id).size());
        summary.setDocumentCount(documentRepository.findByWorkspaceId(id).size());
        return summary;
    }

    // ADD MEMBER DIRECTLY (PROJECT_DIRECTOR only)
    @Transactional
    public WorkspaceMember addMember(Long workspaceId, String username, SystemUser actor) {

        if (!AccessPolicy.isDirector(actor)) {
            throw new BusinessValidationException(
                    "Only PROJECT_DIRECTOR can add members to a workspace");
        }

        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace Not Found"));

        SystemUser user = systemUserRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        boolean alreadyMember = workspaceMemberRepository.findByWorkspaceId(workspaceId)
                .stream()
                .anyMatch(m -> m.getUser() != null && user.getId().equals(m.getUser().getId()));
        if (alreadyMember) {
            throw new BusinessValidationException(
                    "User '" + username + "' is already a member of this workspace");
        }

        WorkspaceMember member = new WorkspaceMember();
        member.setWorkspace(workspace);
        member.setUser(user);
        member.setRole(com.example.demo.entity.MemberRole.MEMBER);
        member.setJoinedAt(java.time.LocalDateTime.now());
        WorkspaceMember savedMember = workspaceMemberRepository.save(member);

        // Audit: member added directly
        auditLogService.log(AuditActionType.CREATE, "WorkspaceMember", savedMember.getId(),
                "'" + user.getUsername() + "' added to workspace '"
                        + workspace.getName() + "' by '" + actor.getUsername() + "'");

        return savedMember;
    }

    // UPDATE WORKSPACE
    public Workspace updateWorkspace(
            Long id,
            WorkspaceRequestDto requestDto
    ) {

        Workspace workspace =
                workspaceRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Workspace Not Found"));

        workspace.setName(
                requestDto.getName()
        );

        workspace.setDescription(
                requestDto.getDescription()
        );

        workspace.setCapacityLimit(
                requestDto.getCapacityLimit()
        );

        Workspace saved = workspaceRepository.save(workspace);

        auditLogService.log(AuditActionType.UPDATE, "Workspace", id,
                "Updated workspace '" + saved.getName() + "'");

        return saved;
    }

    // DELETE WORKSPACE (cascades: invitations -> documents -> members -> workspace)
    @Transactional
    public String deleteWorkspace(Long id) {

        Workspace workspace = workspaceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace Not Found"));

        // Pending (and responded) invitations reference the workspace — remove
        // them first or the FK constraint blocks the delete.
        invitationRepository.deleteByWorkspaceId(id);

        workspaceMemberRepository.deleteByWorkspaceId(id);

        // Delete every document in this workspace along with its versions and reviews
        documentRepository.findByWorkspaceId(id).forEach(document -> {
            documentVersionRepository.findByDocumentId(document.getId()).forEach(version ->
                    reviewCycleRepository.deleteByVersionId(version.getId()));
            documentVersionRepository.deleteByDocumentId(document.getId());
            documentRepository.delete(document);
        });

        workspaceRepository.delete(workspace);

        auditLogService.log(AuditActionType.DELETE, "Workspace", id,
                "Deleted workspace '" + workspace.getName() + "' and its documents");

        return "Workspace Deleted Successfully";
    }
}
