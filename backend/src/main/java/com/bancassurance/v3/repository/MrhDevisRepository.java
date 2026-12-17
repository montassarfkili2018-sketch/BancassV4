package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.MrhDevis;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des devis Multirisque Habitation (profils {@code oracle} et {@code h2}).
 *
 * <p>La clé {@code source_id} est manuelle : {@link #prochainSourceId()} reproduit
 * le pattern Node {@code SELECT COALESCE(MAX(source_id),0)+1}. Pagination
 * 1-basée injectée par l'appelant via {@link Pageable} ; tri
 * {@code created_at DESC, source_id DESC} identique au backend Node.
 */
@Repository
public interface MrhDevisRepository extends JpaRepository<MrhDevis, Long> {

    /** Prochain identifiant libre (MAX+1, pattern Node {@code prochainSourceId}). */
    @Query(value = "SELECT COALESCE(MAX(source_id), 0) + 1 FROM devis_mrh", nativeQuery = true)
    Long prochainSourceId();

    /** Unicité du numéro de devis avant création (anti-doublon {@code NUMERO_DEVIS UNIQUE}). */
    boolean existsByNumeroDevis(String numeroDevis);

    /**
     * Recherche paginée scopée agence. Tous les filtres sont nullables :
     * {@code agenceId=null} → toutes les agences.
     * {@code q} porte sur numero_devis/nom_client (LIKE insensible à la casse).
     */
    @Query("""
        SELECT d FROM MrhDevis d
        WHERE (:agenceId IS NULL OR d.agenceId = :agenceId)
          AND (:statut IS NULL OR d.statut = :statut)
          AND (:q IS NULL
                OR LOWER(d.numeroDevis) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(d.localisation) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY d.createdAt DESC, d.sourceId DESC
    """)
    Page<MrhDevis> rechercher(
        @Param("agenceId") Long agenceId,
        @Param("statut") String statut,
        @Param("q") String q,
        Pageable pageable
    );

    /** Détail d'un devis par identifiant. */
    Optional<MrhDevis> findBySourceId(Long sourceId);
}
