package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Adhérent Avenir Jeunesse — mappé sur la table legacy ASSURE.
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1 : PK par SEQUENCE ID_ADHERENT.
 * Colonnes legacy uniquement (NOM_ADHERENT, PRENOM_ADHERENT, IDENTIFIANT, MATRICULE,
 * DAT_NAISS, DATE_CREATION, TEL, TYPE_DOC, SEXE, ADRESSE, CODE_POSTAL, LOCALITE,
 * GOUVER, NUM_ADR, ID_ADHESION, ID_PROPOSITION, ID_CLIENT, PROFESSION, TYPE_VOIE).
 */
@Entity
@Table(name = "ASSURE")
public class AvjAdherent {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "adh_seq_adherent")
    @SequenceGenerator(name = "adh_seq_adherent", sequenceName = "ID_ADHERENT", allocationSize = 1)
    @Column(name = "ID_ADHERENT")
    private Long idAdherent;

    @Column(name = "NOM_ADHERENT")
    private String nomAdherent;

    @Column(name = "PRENOM_ADHERENT")
    private String prenomAdherent;

    @Column(name = "IDENTIFIANT")
    private String identifiant;

    @Column(name = "MATRICULE")
    private String matricule;

    @Column(name = "DAT_NAISS")
    private LocalDate datNaiss;

    @Column(name = "DATE_CREATION")
    private LocalDateTime dateCreation;

    @Column(name = "TEL")
    private String tel;

    @Column(name = "TYPE_DOC")
    private String typeDoc;

    @Column(name = "SEXE")
    private String sexe;

    @Column(name = "ADRESSE")
    private String adresse;

    @Column(name = "CODE_POSTAL")
    private String codePostal;

    @Column(name = "LOCALITE")
    private String localite;

    @Column(name = "GOUVER")
    private String gouver;

    @Column(name = "NUM_ADR")
    private String numAdr;

    @Column(name = "ID_ADHESION")
    private Long idAdhesion;

    @Column(name = "ID_PROPOSITION")
    private Long idProposition;

    @Column(name = "ID_CLIENT")
    private Long idClient;

    @Column(name = "PROFESSION")
    private Long profession;

    @Column(name = "TYPE_VOIE")
    private Long typeVoie;

    // Constructors

    public AvjAdherent() {
    }

    public AvjAdherent(String nomAdherent, String prenomAdherent, String identifiant, String matricule,
                       LocalDate datNaiss, LocalDateTime dateCreation, String tel, String typeDoc,
                       String sexe, String adresse, String codePostal, String localite, String gouver,
                       String numAdr, Long idAdhesion, Long idProposition, Long idClient,
                       Long profession, Long typeVoie) {
        this.nomAdherent = nomAdherent;
        this.prenomAdherent = prenomAdherent;
        this.identifiant = identifiant;
        this.matricule = matricule;
        this.datNaiss = datNaiss;
        this.dateCreation = dateCreation;
        this.tel = tel;
        this.typeDoc = typeDoc;
        this.sexe = sexe;
        this.adresse = adresse;
        this.codePostal = codePostal;
        this.localite = localite;
        this.gouver = gouver;
        this.numAdr = numAdr;
        this.idAdhesion = idAdhesion;
        this.idProposition = idProposition;
        this.idClient = idClient;
        this.profession = profession;
        this.typeVoie = typeVoie;
    }

    // Getters / Setters

    public Long getIdAdherent() {
        return idAdherent;
    }

    public void setIdAdherent(Long idAdherent) {
        this.idAdherent = idAdherent;
    }

    public String getNomAdherent() {
        return nomAdherent;
    }

    public void setNomAdherent(String nomAdherent) {
        this.nomAdherent = nomAdherent;
    }

    public String getPrenomAdherent() {
        return prenomAdherent;
    }

    public void setPrenomAdherent(String prenomAdherent) {
        this.prenomAdherent = prenomAdherent;
    }

    public String getIdentifiant() {
        return identifiant;
    }

    public void setIdentifiant(String identifiant) {
        this.identifiant = identifiant;
    }

    public String getMatricule() {
        return matricule;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public LocalDate getDatNaiss() {
        return datNaiss;
    }

    public void setDatNaiss(LocalDate datNaiss) {
        this.datNaiss = datNaiss;
    }

    public LocalDateTime getDateCreation() {
        return dateCreation;
    }

    public void setDateCreation(LocalDateTime dateCreation) {
        this.dateCreation = dateCreation;
    }

    public String getTel() {
        return tel;
    }

    public void setTel(String tel) {
        this.tel = tel;
    }

    public String getTypeDoc() {
        return typeDoc;
    }

    public void setTypeDoc(String typeDoc) {
        this.typeDoc = typeDoc;
    }

    public String getSexe() {
        return sexe;
    }

    public void setSexe(String sexe) {
        this.sexe = sexe;
    }

    public String getAdresse() {
        return adresse;
    }

    public void setAdresse(String adresse) {
        this.adresse = adresse;
    }

    public String getCodePostal() {
        return codePostal;
    }

    public void setCodePostal(String codePostal) {
        this.codePostal = codePostal;
    }

    public String getLocalite() {
        return localite;
    }

    public void setLocalite(String localite) {
        this.localite = localite;
    }

    public String getGouver() {
        return gouver;
    }

    public void setGouver(String gouver) {
        this.gouver = gouver;
    }

    public String getNumAdr() {
        return numAdr;
    }

    public void setNumAdr(String numAdr) {
        this.numAdr = numAdr;
    }

    public Long getIdAdhesion() {
        return idAdhesion;
    }

    public void setIdAdhesion(Long idAdhesion) {
        this.idAdhesion = idAdhesion;
    }

    public Long getIdProposition() {
        return idProposition;
    }

    public void setIdProposition(Long idProposition) {
        this.idProposition = idProposition;
    }

    public Long getIdClient() {
        return idClient;
    }

    public void setIdClient(Long idClient) {
        this.idClient = idClient;
    }

    public Long getProfession() {
        return profession;
    }

    public void setProfession(Long profession) {
        this.profession = profession;
    }

    public Long getTypeVoie() {
        return typeVoie;
    }

    public void setTypeVoie(Long typeVoie) {
        this.typeVoie = typeVoie;
    }
}