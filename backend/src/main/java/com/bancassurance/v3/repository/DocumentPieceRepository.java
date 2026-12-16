package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.DocumentPiece;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface DocumentPieceRepository extends JpaRepository<DocumentPiece, Long> {
    List<DocumentPiece> findByAgenceIdOrderByIdDesc(Long agenceId);
    List<DocumentPiece> findByContratIdOrderByIdDesc(String contratId);

    @Query("SELECT COUNT(d) FROM DocumentPiece d WHERE (:agenceId IS NULL OR d.agenceId = :agenceId) AND d.statutValidation = :statut")
    long countByStatut(@Param("agenceId") Long agenceId, @Param("statut") String statut);

    @Query("""
        SELECT d FROM DocumentPiece d
        WHERE (:agenceId IS NULL OR d.agenceId = :agenceId)
          AND (:query IS NULL OR d.nomFichier LIKE %:query% OR d.typePiece LIKE %:query%)
          AND (:statut IS NULL OR d.statutValidation = :statut)
        ORDER BY d.id DESC
    """)
    Page<DocumentPiece> searchScoped(
        @Param("agenceId") Long agenceId,
        @Param("query") String query,
        @Param("statut") String statut,
        Pageable pageable
    );
}
