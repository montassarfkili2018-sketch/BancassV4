package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Entité JPA de la table {@code devis_assistance_voyage}
 *
 * <p>Clé primaire {@code source_id} manuelle (pattern MAX+1 du backend Node,
 * aucun AUTOINCREMENT). Les montants et dates sont stockés en TEXT côté SQLite :
 * ils sont donc typés {@code String} ici (fidélité au contrat Node).
 */
@Data
@Entity
@Table(name = "devis_assistance_voyage")
public class DevisAssistanceVoyage {

    @Id
    @Column(name = "source_id")
    private Long sourceId;

    @Column(name = "legacy_numero")
    private String legacyNumero;

    @Column(name = "numero_police")
    private String numeroPolice;

    @Column(name = "type_piece")
    private String typePiece;

    @Column(name = "identifiant")
    private String identifiant;

    @Column(name = "nom_client")
    private String nomClient;

    @Column(name = "prenom_client")
    private String prenomClient;

    @Column(name = "passeport")
    private String passeport;

    @Column(name = "date_naissance")
    private String dateNaissance;

    @Column(name = "sexe")
    private String sexe;

    @Column(name = "profil")
    private String profil;

    @Column(name = "pays_destination")
    private String paysDestination;

    @Column(name = "formule")
    private String formule;

    @Column(name = "date_depart")
    private String dateDepart;

    @Column(name = "date_retour")
    private String dateRetour;

    @Column(name = "duree_jours")
    private Integer dureeJours;

    @Column(name = "capital_assistance")
    private String capitalAssistance;

    @Column(name = "prime_totale")
    private String primeTotale;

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

    @Column(name = "source_client_id")
    private Long sourceClientId;

    @Column(name = "client_id")
    private Long clientId;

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
