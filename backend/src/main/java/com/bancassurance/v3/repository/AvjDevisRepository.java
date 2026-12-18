package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.AvjDevis;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des devis Avenir Jeunesse — mappé sur la table legacy PROPOSITION (TYPE_ABONNEMENT='AVJ').
 * PK par SEQUENCE ID_PROPOSITION (pas de MAX+1, pas de source_id).
 * Recherche scopée agence via ID_UTILISATEURS (legacy).
 */
@Repository
public interface AvjDevisRepository extends JpaRepository<AvjDevis, Long> {

    /** Unicité du numéro de proposition avant création (NPROPOSITION UNIQUE). */
    @Query("SELECT CASE WHEN COUNT(d) > 0 THEN true ELSE false END FROM AvjDevis d WHERE d.nProposition = :nProposition")
    boolean existsByNProposition(@Param("nProposition") String nProposition);

    /**
     * Recherche paginée scopée agence. Tous les filtres sont nullables :
     * {@code utilisateurId=null} → toutes les agences.
     * {@code q} porte sur n_proposition/destination (LIKE insensible à la casse).
     */
    @Query("""
        SELECT d FROM AvjDevis d
        WHERE d.typeAbonnement = 'AVJ'
          AND (:utilisateurId IS NULL OR d.idUtilisateurs = :utilisateurId)
          AND (:etat IS NULL OR d.etat = :etat)
          AND (:q IS NULL
                OR LOWER(d.nProposition) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(d.destination) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY d.dateCreation DESC, d.idProposition DESC
    """)
    Page<AvjDevis> rechercher(
        @Param("utilisateurId") Long utilisateurId,
        @Param("etat") String etat,
        @Param("q") String q,
        Pageable pageable
    );

    /** Détail d'un devis par identifiant (ID_PROPOSITION). */
    Optional<AvjDevis> findByIdProposition(Long idProposition);
}