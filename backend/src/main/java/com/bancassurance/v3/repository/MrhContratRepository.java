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
 * Repository des contrats Multirisque Habitation — mappé sur la table legacy ADHESION.
 * PK par SEQUENCE ID_ADHESION (pas de MAX+1, pas de source_id).
 * Recherche scopée agence via ID_UTILISATEURS (legacy).
 */
@Repository
public interface MrhContratRepository extends JpaRepository<MrhContrat, Long> {

    /** Unicité du numéro d'adhésion avant création (NADHESION UNIQUE). */
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM MrhContrat c WHERE c.nAdhesion = :nAdhesion")
    boolean existsByNAdhesion(@Param("nAdhesion") String nAdhesion);

    /** Unicité du numéro de police avant création (N_POLICE UNIQUE). */
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM MrhContrat c WHERE c.nPolice = :nPolice")
    boolean existsByNPolice(@Param("nPolice") String nPolice);

    /** Existence d'un contrat déjà converti depuis une proposition (anti-double conversion). */
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM MrhContrat c WHERE c.numProposition = :numProposition")
    boolean existsByNumProposition(@Param("numProposition") String numProposition);

    /**
     * Recherche paginée scopée agence.
     * {@code q} porte sur n_adhesion / n_police uniquement (fidélité legacy).
     */
    @Query("""
        SELECT c FROM MrhContrat c
        WHERE (:utilisateurId IS NULL OR c.idUtilisateurs = :utilisateurId)
          AND (:etat IS NULL OR c.etat = :etat)
          AND (:q IS NULL
                OR LOWER(c.nAdhesion) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(c.nPolice) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY c.dateCreation DESC, c.idAdhesion DESC
    """)
    Page<MrhContrat> rechercher(
        @Param("utilisateurId") Long utilisateurId,
        @Param("etat") String etat,
        @Param("q") String q,
        Pageable pageable
    );

    /** Détail d'un contrat par identifiant (ID_ADHESION). */
    Optional<MrhContrat> findByIdAdhesion(Long idAdhesion);
}