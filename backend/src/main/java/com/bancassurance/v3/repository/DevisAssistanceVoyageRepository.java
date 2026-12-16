package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.DevisAssistanceVoyage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des devis Assistance Voyage (profils {@code oracle} et {@code h2}).
 *
 * <p>La clé {@code source_id} est manuelle : {@link #prochainSourceId()} reproduit
 * le pattern Node {@code SELECT COALESCE(MAX(source_id),0)+1}.
 * Pagination 1-basée injectée par l'appelant via {@link Pageable}
 * ({@code PageRequest.of(page-1, pageSize)}) ; tri {@code created_at DESC, source_id DESC}
 * identique au backend Node.
 */
@Repository
public interface DevisAssistanceVoyageRepository extends JpaRepository<DevisAssistanceVoyage, Long> {

    /** Prochain identifiant libre (MAX+1, pattern Node {@code prochainSourceId}). */
    @Query(value = "SELECT COALESCE(MAX(source_id), 0) + 1 FROM devis_assistance_voyage", nativeQuery = true)
    Long prochainSourceId();

    /** Unicité du numéro de police avant création (anti-doublon {@code NUMERO_POLICE UNIQUE}). */
    boolean existsByNumeroPolice(String numeroPolice);

    /**
     * Recherche paginée scopée agence. Tous les filtres sont nullables :
     * {@code agenceId=null} → toutes les agences (scope SCOPE_ALL_AGENCIES sans demande).
     * {@code q} porte sur numero_police/nom_client/prenom_client/identifiant (LIKE insensible à la casse).
     */
    @Query("""
        SELECT d FROM DevisAssistanceVoyage d
        WHERE (:agenceId IS NULL OR d.agenceId = :agenceId)
          AND (:etatSource IS NULL OR d.etatSource = :etatSource)
          AND (:formule IS NULL OR d.formule = :formule)
          AND (:paysDestination IS NULL OR LOWER(d.paysDestination) LIKE LOWER(CONCAT('%', :paysDestination, '%')))
          AND (:q IS NULL
                OR LOWER(d.numeroPolice) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(d.nomClient) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(d.prenomClient) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(d.identifiant) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY d.createdAt DESC, d.sourceId DESC
    """)
    Page<DevisAssistanceVoyage> rechercher(
        @Param("agenceId") Long agenceId,
        @Param("etatSource") String etatSource,
        @Param("formule") String formule,
        @Param("paysDestination") String paysDestination,
        @Param("q") String q,
        Pageable pageable
    );
}
