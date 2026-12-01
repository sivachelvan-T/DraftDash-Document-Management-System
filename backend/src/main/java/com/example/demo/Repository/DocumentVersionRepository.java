package com.example.demo.repository;

import com.example.demo.entity.DocumentVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentVersionRepository
        extends JpaRepository<DocumentVersion, Long> {

    List<DocumentVersion> findByDocumentId(Long documentId);

    void deleteByDocumentId(Long documentId);

    /** Versions of a document, newest first. */
    List<DocumentVersion> findByDocumentIdOrderByVersionNumberDesc(Long documentId);
}
