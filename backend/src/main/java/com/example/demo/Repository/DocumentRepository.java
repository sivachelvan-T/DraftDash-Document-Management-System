package com.example.demo.repository;

import com.example.demo.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DocumentRepository
        extends JpaRepository<Document, Long> {

    List<Document> findByTitle(String title);

    List<Document> findByWorkspaceId(Long workspaceId);

    void deleteByWorkspaceId(Long workspaceId);

    /** All documents created by a user. */
    List<Document> findByCreatedById(Long userId);
}
