package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

/**
 * Entité JPA de la table {@code DEVIS_MRH} (nouvelle table V4, décision D-04).
 *
 * <p>Clé primaire {@code source_id} manuelle (pattern MAX+1 du backend Node,
 * aucun AUTOINCREMENT). Les dates et {@code created_at}/{@code updated_at} sont
 * typées {@code String} (fidélité au contrat Node et au patron Assistance
 * Voyage). Pas de {@code utilisateurCreation}/{@code utilisateurModification} :
 * l'audit est porté par {@code AuditService}.
 *
 * <p>Champs de traçabilité legacy (patron AV) : {@code source_*},
 * {@code etat_source}, {@code observation}. Conforme au schéma Flyway
 * {@code V015__create_mrh_tables.sql}.
 */
@Data
@Entity
@Table(name = "DEVIS_MRH")
public class MrhDevis {

    @Id
    @Column(name = "SOURCE_ID", nullable = false, precision = 19, scale = 0)
    private Long sourceId;

    @Column(name = "LEGACY_NUMERO", length = 50)
    private String legacyNumero;

    @Column(name = "NUMERO_DEVIS", length = 50, unique = true)
    private String numeroDevis;

    @Column(name = "CLIENT_ID", nullable = false)
    private Long clientId;

    @Column(name = "LOCALISATION", length = 200)
    private String localisation;

    @Column(name = "VALEUR_BATIE", precision = 15, scale = 3)
    private BigDecimal valeurBatie;

    @Column(name = "VALEUR_BIENS", precision = 15, scale = 3)
    private BigDecimal valeurBiens;

    @Column(name = "DUREE_CONTRAT_MOIS")
    private Integer dureeContratMois;

    @Column(name = "DATE_EFFET", length = 30)
    private String dateEffet;

    @Column(name = "DATE_ECHEANCE", length = 30)
    private String dateEcheance;

    @Column(name = "RIB_BANCAIRE", length = 34)
    private String ribBancaire;

    @Column(name = "PRIME_NETTE", precision = 15, scale = 3)
    private BigDecimal primeNette;

    @Column(name = "TAXES", precision = 15, scale = 3)
    private BigDecimal taxes;

    @Column(name = "FRAIS_DOSSIER", precision = 15, scale = 3)
    private BigDecimal fraisDossier;

    @Column(name = "PRIME_TTC", precision = 15, scale = 3)
    private BigDecimal primeTtc;

    @Column(name = "DETAILS_JSON", columnDefinition = "CLOB NOT NULL DEFAULT '{}'")
    private String detailsJson;

    @Column(name = "STATUT", length = 30)
    private String statut;

    @Column(name = "AGENCE_ID", nullable = false)
    private Long agenceId;

    @Column(name = "SOCIETE_ID", nullable = false)
    private Long societeId;

    @Column(name = "PRODUIT_CODE", length = 40, nullable = false)
    private String produitCode;

    @Column(name = "CREE_PAR_USER_ID")
    private Long creeParUserId;

    @Column(name = "CREATED_AT", length = 30)
    private String createdAt;

    @Column(name = "UPDATED_AT", length = 30)
    private String updatedAt;

    // Champs de scopage / traçabilité legacy (patron AV)
    @Column(name = "SOURCE_AGENCE_ID")
    private Long sourceAgenceId;

    @Column(name = "SOURCE_SOCIETE_ID")
    private Long sourceSocieteId;

    @Column(name = "SOURCE_SOCIETE_CODE", length = 20)
    private String sourceSocieteCode;

    @Column(name = "SOURCE_PRODUIT_ID")
    private Long sourceProduitId;

    @Column(name = "SOURCE_PRODUIT_LIBELLE", length = 150)
    private String sourceProduitLibelle;

    @Column(name = "SOURCE_CLIENT_ID")
    private Long sourceClientId;

    @Column(name = "ETAT_SOURCE", length = 20)
    private String etatSource;

    @Column(name = "OBSERVATION", length = 500)
    private String observation;
}
