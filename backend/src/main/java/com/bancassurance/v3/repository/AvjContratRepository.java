package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.AvjContrat;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des contrats Avenir Jeunesse — mappé sur la table legacy ADHESION (TYPE_ABONNEMENT='AVJ').
 * PK par SEQUENCE ID_ADHESION (pas de MAX+1, pas de source_id).
 * Recherche scopée agence via ID_UTILISATEURS (legacy).
 */
@Repository
public interface AvjContratRepository extends JpaRepository<AvjContrat, Long> {

    /** Unicité du numéro d'adhésion avant création (NADHESION UNIQUE). */
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM AvjContrat c WHERE c.nAdhesion = :nAdhesion")
    boolean existsByNAdhesion(@Param("nAdhesion") String nAdhesion);

    /** Unicité du numéro de police avant création (N_POLICE UNIQUE). */
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM AvjContrat c WHERE c.nPolice = :nPolice")
    boolean existsByNPolice(@Param("nPolice") String nPolice);

    /** Existence d'un contrat déjà converti depuis une proposition (anti-double conversion). */
    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM AvjContrat c WHERE c.numProposition = :numProposition")
    boolean existsByNumProposition(@Param("numProposition") Long numProposition);

    /**
     * Recherche paginée scopée agence.
     * {@code q} porte sur n_adhesion / n_police uniquement (fidélité legacy).
     */
    @Query("""
        SELECT c FROM AvjContrat c
        WHERE c.typeAbonnement = 'AVJ'
          AND (:utilisateurId IS NULL OR c.idUtilisateurs = :utilisateurId)
          AND (:etat IS NULL OR c.etat = :etat)
          AND (:q IS NULL
                OR LOWER(c.nAdhesion) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(c.nPolice) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY c.dateCreation DESC, c.idAdhesion DESC
    """)
    Page<AvjContrat> rechercher(
        @Param("utilisateurId") Long utilisateurId,
        @Param("etat") String etat,
        @Param("q") String q,
        Pageable pageable
    );

    /** Détail d'un contrat par identifiant (ID_ADHESION). */
    Optional<AvjContrat> findByIdAdhesion(Long idAdhesion);
}