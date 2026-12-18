package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.io.Serializable;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "CLIENT")
public class Client implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "id_client")
    @SequenceGenerator(name = "id_client", sequenceName = "ID_CLIENT", allocationSize = 1)
    @Column(name = "ID_CLIENT")
    private long idClient;

    @Column(name = "TYPE_DOC")
    private String typeDoc; // CIN, PASSEPORT, RC

    @Column(name = "IDENTIFIANT", nullable = false, unique = true)
    private String identifiant;

    @Column(name = "NOM_CLIENT", nullable = false)
    private String nomClient;

    @Column(name = "PRENOM_CLIENT")
    private String prenomClient;

    @Column(name = "TEL")
    private String tel;

    @Column(name = "MAIL")
    private String mail;

    @Column(name = "ID_PROFESSION")
    private Long idProfession;

    @Column(name = "TYPE_VOIE")
    private Long typeVoie;

    @Column(name = "ADR_CLIENT")
    private String adrClient;

    @Column(name = "CODE_P")
    private String codeP;

    @Column(name = "NCOMPTE")
    private String ncompte;

    @Column(name = "GOUVER")
    private String gouver;

    @Column(name = "LOCALITE")
    private String localite;

    @Column(name = "MATRICULE")
    private String matricule;

    @Column(name = "SEXE")
    private String sexe;

    @Column(name = "DAT_CREATION")
    private LocalDateTime datCreation = LocalDateTime.now();

    @Column(name = "DAT_NAISS")
    private LocalDateTime datNaiss;

    /**
     * Nom complet du client (nom + prénom).
     * Le schéma legacy CLIENT ne comporte pas de colonne dédiée ; ce champ est dérivé.
     */
    public String getNomComplet() {
        String nom = nomClient != null ? nomClient : "";
        String prenom = prenomClient != null ? " " + prenomClient : "";
        return nom + prenom;
    }

    /**
     * Numéro de pièce d'identité (colonne IDENTIFIANT).
     */
    public String getNumeroPieceIdentite() {
        return identifiant;
    }

    /**
     * Téléphone (colonne TEL).
     */
    public String getTelephone() {
        return tel;
    }

    /**
     * Email (colonne MAIL).
     */
    public String getEmail() {
        return mail;
    }

    /**
     * Identifiant de société du client.
     * Le schéma legacy CLIENT ne comporte PAS de colonne SOCIETE_ID : retourne null.
     * La société est portée par l'agence (AGENCES.SOCIETE_ID), pas par le client.
     */
    public Long getSocieteId() {
        return null;
    }
}
