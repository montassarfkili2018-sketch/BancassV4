package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.Contrat;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface ContratRepository extends JpaRepository<Contrat, Long> {
    boolean existsByNumeroPolice(String numeroPolice);

    java.util.Optional<Contrat> findByNumeroPolice(String numeroPolice);

    @Query("""
        SELECT c FROM Contrat c
        WHERE (:agenceId IS NULL OR c.agenceId = :agenceId)
          AND (:produitCode IS NULL OR c.produitCode = :produitCode)
          AND (:statut IS NULL OR c.statut = :statut)
          AND (:query IS NULL OR LOWER(c.numeroPolice) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(c.souscripteurNom) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(c.souscripteurCin) LIKE LOWER(CONCAT('%', :query, '%')))
        ORDER BY c.numeroPolice DESC
    """)
    Page<Contrat> searchScoped(
        @Param("agenceId") Long agenceId,
        @Param("produitCode") String produitCode,
        @Param("statut") String statut,
        @Param("query") String query,
        Pageable pageable
    );

    @Query("SELECT COUNT(c) FROM Contrat c WHERE (:agenceId IS NULL OR c.agenceId = :agenceId)")
    long countScoped(@Param("agenceId") Long agenceId);

    @Query("SELECT COUNT(c) FROM Contrat c WHERE (:agenceId IS NULL OR c.agenceId = :agenceId) AND c.statut = :statut")
    long countByStatut(@Param("agenceId") Long agenceId, @Param("statut") String statut);

    @Query("SELECT COALESCE(SUM(c.primeTtc), 0) FROM Contrat c WHERE (:agenceId IS NULL OR c.agenceId = :agenceId)")
    BigDecimal sumPrimeTtc(@Param("agenceId") Long agenceId);

    @Query("""
        SELECT NEW com.bancassurance.v3.repository.ProduitRepartitionProjection(c.produitCode, COUNT(c), COALESCE(SUM(c.primeTtc), 0))
        FROM Contrat c
        WHERE (:agenceId IS NULL OR c.agenceId = :agenceId)
        GROUP BY c.produitCode
        ORDER BY COUNT(c) DESC
    """)
    List<ProduitRepartitionProjection> repartitionByProduit(@Param("agenceId") Long agenceId);

    @Query("SELECT c FROM Contrat c WHERE (:agenceId IS NULL OR c.agenceId = :agenceId) ORDER BY c.numeroPolice DESC")
    List<Contrat> findLatest(@Param("agenceId") Long agenceId, Pageable pageable);
}
