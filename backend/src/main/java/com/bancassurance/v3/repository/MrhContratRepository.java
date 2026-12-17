package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.MrhContrat;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des contrats Multirisque Habitation (profils {@code oracle} et {@code h2}).
 *
 * <p>La clé {@code source_id} est manuelle : {@link #prochainSourceId()} reproduit
 * le pattern Node {@code SELECT COALESCE(MAX(source_id),0)+1}.
 */
@Repository
public interface MrhContratRepository extends JpaRepository<MrhContrat, Long> {

    /** Prochain identifiant libre (MAX+1, pattern Node {@code prochainSourceId}). */
    @Query(value = "SELECT COALESCE(MAX(source_id), 0) + 1 FROM contrats_mrh", nativeQuery = true)
    Long prochainSourceId();

    /** Unicité du numéro de police avant création (anti-doublon {@code NUMERO_POLICE UNIQUE}). */
    boolean existsByNumeroPolice(String numeroPolice);

    /** Existence d'un contrat déjà converti depuis un devis (anti-double conversion). */
    boolean existsByDevisSourceId(Long devisSourceId);

    /**
     * Recherche paginée scopée agence.
     * {@code q} porte sur numero_police / numero_contrat uniquement (fidélité Node).
     */
    @Query("""
        SELECT c FROM MrhContrat c
        WHERE (:agenceId IS NULL OR c.agenceId = :agenceId)
          AND (:statut IS NULL OR c.statut = :statut)
          AND (:q IS NULL
                OR LOWER(c.numeroPolice) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY c.createdAt DESC, c.sourceId DESC
    """)
    Page<MrhContrat> rechercher(
        @Param("agenceId") Long agenceId,
        @Param("statut") String statut,
        @Param("q") String q,
        Pageable pageable
    );

    /** Détail d'un contrat par identifiant. */
    Optional<MrhContrat> findBySourceId(Long sourceId);
}
