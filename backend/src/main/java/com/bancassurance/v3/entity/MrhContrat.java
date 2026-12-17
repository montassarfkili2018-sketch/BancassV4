package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

/**
 * Entit� JPA de la table {@code contrats_mrh} (module Multirisque Habitation).
 *
 * <p>Cl� primaire {@code source_id} manuelle (pattern MAX+1 du backend Node,
 * aucun AUTOINCREMENT). Les montants sont typ�s {@code BigDecimal}, les dates
 * en {@code String} (fid�lit� au sch�ma legacy V3).
 *
 * <p>Scopage : {@code agence_id} / {@code societe_id} NOT NULL + champs
 * {@code source_*} de tracabilit� legacy (m�me patron que
 * {@link ContratAssistanceVoyage}).
 */
@Data
@Entity
@Table(name = "contrats_mrh")
public class MrhContrat {

    @Id
    @Column(name = "source_id")
    private Long sourceId;

    @Column(name = "legacy_numero")
    private String legacyNumero;

    @Column(name = "numero_police")
    private String numeroPolice;

    @Column(name = "devis_source_id")
    private Long devisSourceId;

    @Column(name = "client_id")
    private Long clientId;

    @Column(name = "localisation")
    private String localisation;

    @Column(name = "valeur_batie", precision = 15, scale = 3)
    private BigDecimal valeurBatie;

    @Column(name = "valeur_biens", precision = 15, scale = 3)
    private BigDecimal valeurBiens;

    @Column(name = "duree_contrat_mois")
    private Integer dureeContratMois;

    @Column(name = "date_effet")
    private String dateEffet;

    @Column(name = "date_echeance")
    private String dateEcheance;

    @Column(name = "rib_bancaire")
    private String ribBancaire;

    @Column(name = "prime_nette", precision = 15, scale = 3)
    private BigDecimal primeNette;

    @Column(name = "taxes", precision = 15, scale = 3)
    private BigDecimal taxes;

    @Column(name = "frais_dossier", precision = 15, scale = 3)
    private BigDecimal fraisDossier;

    @Column(name = "prime_ttc", precision = 15, scale = 3)
    private BigDecimal primeTtc;

    @Column(name = "montant_encaisse", precision = 15, scale = 3)
    private BigDecimal montantEncaisse;

    @Column(name = "statut")
    private String statut;

    @Column(name = "details_json", columnDefinition = "TEXT DEFAULT '{}'")
    private String detailsJson;

    @Column(name = "agence_id", nullable = false)
    private Long agenceId;

    @Column(name = "societe_id", nullable = false)
    private Long societeId;

    @Column(name = "produit_code", nullable = false)
    private String produitCode;

    @Column(name = "cree_par_user_id")
    private Long creeParUserId;

    @Column(name = "created_at")
    private String createdAt;

    @Column(name = "updated_at")
    private String updatedAt;

    // Scoping / tracabilit� legacy (patron AV)
    @Column(name = "source_agence_id")
    private Long sourceAgenceId;

    @Column(name = "source_societe_id")
    private Long sourceSocieteId;

    @Column(name = "source_societe_code")
    private String sourceSocieteCode;

    @Column(name = "source_produit_id")
    private Long sourceProduitId;

    @Column(name = "source_produit_libelle")
    private String sourceProduitLibelle;

    @Column(name = "source_client_id")
    private Long sourceClientId;

    @Column(name = "etat_source")
    private String etatSource;

    @Column(name = "observation")
    private String observation;
}
