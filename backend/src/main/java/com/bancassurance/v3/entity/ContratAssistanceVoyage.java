package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Entité JPA de la table {@code contrats_assistance_voyage}
 *
 * <p>Clé primaire {@code source_id} manuelle (MAX+1).
 */
@Data
@Entity
@Table(name = "contrats_assistance_voyage")
public class ContratAssistanceVoyage {

    @Id
    @Column(name = "source_id")
    private Long sourceId;

    @Column(name = "legacy_numero")
    private String legacyNumero;

    @Column(name = "numero_police")
    private String numeroPolice;

    @Column(name = "devis_source_id")
    private Long devisSourceId;

    @Column(name = "numero_contrat")
    private String numeroContrat;

    @Column(name = "date_souscription")
    private String dateSouscription;

    @Column(name = "date_depart")
    private String dateDepart;

    @Column(name = "date_retour")
    private String dateRetour;

    @Column(name = "prime_totale")
    private String primeTotale;

    @Column(name = "source_client_id")
    private Long sourceClientId;

    @Column(name = "client_id")
    private Long clientId;

    @Column(name = "etat_source")
    private String etatSource;

    @Column(name = "observation")
    private String observation;

    @Column(name = "source_agence_id")
    private Long sourceAgenceId;

    @Column(name = "agence_id", nullable = false)
    private Long agenceId;

    @Column(name = "source_societe_id")
    private Long sourceSocieteId;

    @Column(name = "source_societe_code")
    private String sourceSocieteCode;

    @Column(name = "societe_id", nullable = false)
    private Long societeId;

    @Column(name = "source_produit_id")
    private Long sourceProduitId;

    @Column(name = "source_produit_libelle")
    private String sourceProduitLibelle;

    @Column(name = "produit_code", nullable = false)
    private String produitCode;

    @Column(name = "created_at")
    private String createdAt;

    @Column(name = "updated_at")
    private String updatedAt;

    @Column(name = "type_voyage")
    private String typeVoyage;

    @Column(name = "pays_destination_codes")
    private String paysDestinationCodes;

    @Column(name = "nombre_voyageurs")
    private Integer nombreVoyageurs;

    @Column(name = "zone_couverture")
    private String zoneCouverture;

    @Column(name = "nombre_personnes")
    private Integer nombrePersonnes;

    @Column(name = "personne_a_prevenir")
    private String personneAPrevenir;

    @Column(name = "telephone")
    private String telephone;
}
