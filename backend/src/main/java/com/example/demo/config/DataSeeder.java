package com.example.demo.config;

import com.example.demo.entity.SystemUser;
import com.example.demo.entity.UserRole;
import com.example.demo.repository.SystemUserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class DataSeeder implements CommandLineRunner {

    @Autowired
    private SystemUserRepository systemUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {

        // Seed one default user for every role on first startup.
        // (ADMIN role removed — PROJECT_DIRECTOR is the superuser.)
        if (systemUserRepository.count() == 0) {

            seedUser("director", "director@draftdash.com", "director@123", UserRole.PROJECT_DIRECTOR);
            seedUser("creator", "creator@draftdash.com", "creator@123", UserRole.CONTENT_CREATOR);
            seedUser("reviewer", "reviewer@draftdash.com", "reviewer@123", UserRole.QUALITY_REVIEWER);
            seedUser("guest", "guest@draftdash.com", "guest@123", UserRole.GUEST_OBSERVER);
        }
    }

    private void seedUser(String username, String email, String rawPassword, UserRole role) {
        SystemUser user = new SystemUser();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setIsActive(true);
        user.setCreatedAt(LocalDateTime.now());
        systemUserRepository.save(user);
    }
}