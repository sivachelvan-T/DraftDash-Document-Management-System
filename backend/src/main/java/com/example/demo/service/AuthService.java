package com.example.demo.service;

import com.example.demo.dto.AuthRequestDto;
import com.example.demo.dto.AuthResponseDto;
import com.example.demo.dto.RegisterDto;
import com.example.demo.entity.AuditActionType;
import com.example.demo.entity.AuditLog;
import com.example.demo.entity.SystemUser;
import com.example.demo.entity.UserRole;
import com.example.demo.exception.BusinessValidationException;
import com.example.demo.repository.AuditLogRepository;
import com.example.demo.repository.SystemUserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AuthService {

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private AuditLogService auditLogService;

    public SystemUser register(RegisterDto registerDto) {

        // Enforce globally unique usernames (case-insensitive)
        if (registerDto.getUsername() == null || registerDto.getUsername().trim().isEmpty()) {
            throw new BusinessValidationException("Username is required");
        }
        String username = registerDto.getUsername().trim();
        systemUserRepository.findByUsername(username)
                .ifPresent(u -> {
                    throw new BusinessValidationException(
                            "Username '" + username + "' is already taken");
                });

        SystemUser user = new SystemUser();

        user.setUsername(username);
        user.setEmail(registerDto.getEmail());

        user.setPasswordHash(
                passwordEncoder.encode(registerDto.getPassword())
        );

        // Registration page only allows CONTENT_CREATOR or QUALITY_REVIEWER;
        // anything else (e.g. ADMIN, PROJECT_DIRECTOR) is assigned via seeding only
        if (registerDto.getRole() == UserRole.CONTENT_CREATOR
                || registerDto.getRole() == UserRole.QUALITY_REVIEWER) {
            user.setRole(registerDto.getRole());
        } else {
            user.setRole(UserRole.CONTENT_CREATOR);
        }

        user.setIsActive(true);

        user.setCreatedAt(LocalDateTime.now());

        SystemUser saved = systemUserRepository.save(user);

        // Audit: self-registration
        auditLogService.log(AuditActionType.CREATE, "User", saved.getId(),
                "User '" + saved.getUsername() + "' registered as " + saved.getRole());

        return saved;
    }

    public AuthResponseDto login(AuthRequestDto authRequestDto) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        authRequestDto.getUsername(),
                        authRequestDto.getPassword()
                )
        );

        // Identifier may be a username OR an email
        SystemUser user = systemUserRepository.findByUsername(authRequestDto.getUsername())
                .or(() -> systemUserRepository.findByEmail(authRequestDto.getUsername()))
                .orElseThrow(() -> new RuntimeException("User not found"));

        String token = jwtService.generateToken(user);

        // Audit: successful login
        auditLogService.log(AuditActionType.LOGIN, "User", user.getId(),
                "User '" + user.getUsername() + "' logged in");

        // Return the profile alongside the token so the frontend can prefill
        // Settings (username / email) without an extra round-trip.
        user.setPasswordHash(null);
        return new AuthResponseDto(token, user);
    }
}
