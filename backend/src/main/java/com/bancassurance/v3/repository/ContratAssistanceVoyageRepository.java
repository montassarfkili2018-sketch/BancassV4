package com.bancassurance.v3.repository;

import com.bancassurance.v3.dto.AvDtos;
import com.bancassurance.v3.entity.ContratAssistanceVoyage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des contrats Assistance Voyage (profils {@code oracle} et {@code h2}).
 *
 * <p>Les lectures paginées/détail passent par des requêtes natives avec
 * LEFT JOIN sur {@code devis_assistance_voyage} pour exposer
 * {@code duree_jours} / {@code capital_assistance} dérivés (absents de la table
 * contrats, comme dans {@code CONTRAT_COLUMNS} côté Node). Les lignes natives
 * sont projetées sur {@link AvDtos#AvContratNativeProjection}.
 */
@Repository
public interface ContratAssistanceVoyageRepository extends JpaRepository<ContratAssistanceVoyage, Long> {

    /** Prochain identifiant libre (MAX+1, pattern Node {@code prochainSourceId}). */
    @Query(value = "SELECT COALESCE(MAX(source_id), 0) + 1 FROM contrats_assistance_voyage", nativeQuery = true)
    Long prochainSourceId();

    /** Unicité du numéro de contrat avant création (anti-doublon). */
    boolean existsByNumeroContrat(String numeroContrat);

    /** Trouver un contrat par son numéro (pour liaison encaissement). */
    Optional<ContratAssistanceVoyage> findByNumeroContrat(String numeroContrat);

    /** Existence d'un contrat déjà converti depuis un devis (anti-double conversion). */
    boolean existsByDevisSourceId(Long devisSourceId);

    /**
     * Recherche paginée scopée agence, avec LEFT JOIN devis.
     * {@code q} porte sur numero_police + numero_contrat uniquement (fidélité Node).
     * Ordre {@code created_at DESC, source_id DESC} — la pagination native
     * ({@code Pageable}) est appliquée par Hibernate sur la requête.
     */
    @Query(value = """
        SELECT c.source_id, c.numero_police, c.devis_source_id, c.numero_contrat,
               c.date_souscription, c.date_depart, c.date_retour, c.prime_totale,
               c.source_client_id, c.client_id, c.etat_source, c.observation,
               c.source_agence_id, c.agence_id, c.source_societe_id, c.source_societe_code,
               c.societe_id, c.source_produit_id, c.source_produit_libelle, c.produit_code,
               c.created_at, c.updated_at, c.type_voyage, c.pays_destination_codes,
               c.nombre_voyageurs, c.zone_couverture, c.nombre_personnes,
               c.personne_a_prevenir, c.telephone,
               dv.duree_jours AS duree_jointe, dv.capital_assistance AS capital_joint
        FROM contrats_assistance_voyage c
        LEFT JOIN devis_assistance_voyage dv ON dv.source_id = c.devis_source_id
        WHERE (:agenceId IS NULL OR c.agence_id = :agenceId)
          AND (:etatSource IS NULL OR c.etat_source = :etatSource)
          AND (:q IS NULL
                OR LOWER(c.numero_police) LIKE LOWER('%' || :q || '%')
                OR LOWER(c.numero_contrat) LIKE LOWER('%' || :q || '%'))
        ORDER BY c.created_at DESC, c.source_id DESC
    """, countQuery = """
        SELECT COUNT(*) FROM contrats_assistance_voyage c
        WHERE (:agenceId IS NULL OR c.agence_id = :agenceId)
          AND (:etatSource IS NULL OR c.etat_source = :etatSource)
          AND (:q IS NULL
                OR LOWER(c.numero_police) LIKE LOWER('%' || :q || '%')
                OR LOWER(c.numero_contrat) LIKE LOWER('%' || :q || '%'))
    """, nativeQuery = true)
    Page<AvDtos.AvContratNativeProjection> rechercherAvecDevis(
        @Param("agenceId") Long agenceId,
        @Param("etatSource") String etatSource,
        @Param("q") String q,
        Pageable pageable
    );

    /** Détail d'un contrat avec LEFT JOIN devis (même projection que la liste). */
    @Query(value = """
        SELECT c.source_id, c.numero_police, c.devis_source_id, c.numero_contrat,
               c.date_souscription, c.date_depart, c.date_retour, c.prime_totale,
               c.source_client_id, c.client_id, c.etat_source, c.observation,
               c.source_agence_id, c.agence_id, c.source_societe_id, c.source_societe_code,
               c.societe_id, c.source_produit_id, c.source_produit_libelle, c.produit_code,
               c.created_at, c.updated_at, c.type_voyage, c.pays_destination_codes,
               c.nombre_voyageurs, c.zone_couverture, c.nombre_personnes,
               c.personne_a_prevenir, c.telephone,
               dv.duree_jours AS duree_jointe, dv.capital_assistance AS capital_joint
        FROM contrats_assistance_voyage c
        LEFT JOIN devis_assistance_voyage dv ON dv.source_id = c.devis_source_id
        WHERE c.source_id = :id
    """, nativeQuery = true)
    Optional<AvDtos.AvContratNativeProjection> trouverAvecDevis(@Param("id") Long id);
}