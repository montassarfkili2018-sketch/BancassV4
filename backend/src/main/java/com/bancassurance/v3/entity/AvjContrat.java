package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Contrat Avenir Jeunesse — mappé sur la table legacy ADHESION (TYPE_ABONNEMENT = 'AVJ').
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1 : PK par SEQUENCE ID_ADHESION.
 * Colonnes legacy uniquement (NADHESION, CAPITAL, MT_PRIME, PRIMETOT, DAT_DEBUT/DAT_FIN,
 * DAT_MAJ, DATE_CREATION, ETAT, DESTINATION, N_POLICE, ID_CLIENT, ID_PACK, ID_UTILISATEURS,
 * ID_DETAIL_AVJ, TYPE_ABONNEMENT='AVJ', NUM_PROPOSITION FK vers PROPOSITION).
 */
@Entity
@Table(name = "ADHESION")
public class AvjContrat {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "adh_seq_avj_contrat")
    @SequenceGenerator(name = "adh_seq_avj_contrat", sequenceName = "ID_ADHESION", allocationSize = 1)
    @Column(name = "ID_ADHESION")
    private Long idAdhesion;

    @Column(name = "NADHESION")
    private String nAdhesion;

    @Column(name = "CAPITAL")
    private BigDecimal capital;

    @Column(name = "MT_PRIME")
    private BigDecimal mtPrime;

    @Column(name = "PRIMETOT")
    private BigDecimal primeTot;

    @Column(name = "DAT_DEBUT")
    private LocalDate datDebut;

    @Column(name = "DAT_FIN")
    private LocalDate datFin;

    @Column(name = "DAT_MAJ")
    private LocalDateTime datMaj;

    @Column(name = "DATE_CREATION")
    private LocalDateTime dateCreation;

    @Column(name = "ETAT")
    private String etat;

    @Column(name = "DESTINATION")
    private String destination;

    @Column(name = "N_POLICE")
    private String nPolice;

    @Column(name = "ID_CLIENT")
    private Long idClient;

    @Column(name = "ID_PACK")
    private Long idPack;

    @Column(name = "ID_UTILISATEURS")
    private Long idUtilisateurs;

    @Column(name = "ID_DETAIL_AVJ")
    private Long idDetailAvj;

    @Column(name = "TYPE_ABONNEMENT")
    private String typeAbonnement;

    @Column(name = "NUM_PROPOSITION")
    private Long numProposition;

    // Constructors

    public AvjContrat() {
        this.typeAbonnement = "AVJ";
    }

    public AvjContrat(String nAdhesion, BigDecimal capital, BigDecimal mtPrime, BigDecimal primeTot,
                      LocalDate datDebut, LocalDate datFin, LocalDateTime datMaj, LocalDateTime dateCreation,
                      String etat, String destination, String nPolice, Long idClient, Long idPack,
                      Long idUtilisateurs, Long idDetailAvj, Long numProposition) {
        this.nAdhesion = nAdhesion;
        this.capital = capital;
        this.mtPrime = mtPrime;
        this.primeTot = primeTot;
        this.datDebut = datDebut;
        this.datFin = datFin;
        this.datMaj = datMaj;
        this.dateCreation = dateCreation;
        this.etat = etat;
        this.destination = destination;
        this.nPolice = nPolice;
        this.idClient = idClient;
        this.idPack = idPack;
        this.idUtilisateurs = idUtilisateurs;
        this.idDetailAvj = idDetailAvj;
        this.numProposition = numProposition;
        this.typeAbonnement = "AVJ";
    }

    // Getters / Setters

    public Long getIdAdhesion() {
        return idAdhesion;
    }

    public void setIdAdhesion(Long idAdhesion) {
        this.idAdhesion = idAdhesion;
    }

    public String getNAdhesion() {
        return nAdhesion;
    }

    public void setNAdhesion(String nAdhesion) {
        this.nAdhesion = nAdhesion;
    }

    public BigDecimal getCapital() {
        return capital;
    }

    public void setCapital(BigDecimal capital) {
        this.capital = capital;
    }

    public BigDecimal getMtPrime() {
        return mtPrime;
    }

    public void setMtPrime(BigDecimal mtPrime) {
        this.mtPrime = mtPrime;
    }

    public BigDecimal getPrimeTot() {
        return primeTot;
    }

    public void setPrimeTot(BigDecimal primeTot) {
        this.primeTot = primeTot;
    }

    public LocalDate getDatDebut() {
        return datDebut;
    }

    public void setDatDebut(LocalDate datDebut) {
        this.datDebut = datDebut;
    }

    public LocalDate getDatFin() {
        return datFin;
    }

    public void setDatFin(LocalDate datFin) {
        this.datFin = datFin;
    }

    public LocalDateTime getDatMaj() {
        return datMaj;
    }

    public void setDatMaj(LocalDateTime datMaj) {
        this.datMaj = datMaj;
    }

    public LocalDateTime getDateCreation() {
        return dateCreation;
    }

    public void setDateCreation(LocalDateTime dateCreation) {
        this.dateCreation = dateCreation;
    }

    public String getEtat() {
        return etat;
    }

    public void setEtat(String etat) {
        this.etat = etat;
    }

    public String getDestination() {
        return destination;
    }

    public void setDestination(String destination) {
        this.destination = destination;
    }

    public String getNPolice() {
        return nPolice;
    }

    public void setNPolice(String nPolice) {
        this.nPolice = nPolice;
    }

    public Long getIdClient() {
        return idClient;
    }

    public void setIdClient(Long idClient) {
        this.idClient = idClient;
    }

    public Long getIdPack() {
        return idPack;
    }

    public void setIdPack(Long idPack) {
        this.idPack = idPack;
    }

    public Long getIdUtilisateurs() {
        return idUtilisateurs;
    }

    public void setIdUtilisateurs(Long idUtilisateurs) {
        this.idUtilisateurs = idUtilisateurs;
    }

    public Long getIdDetailAvj() {
        return idDetailAvj;
    }

    public void setIdDetailAvj(Long idDetailAvj) {
        this.idDetailAvj = idDetailAvj;
    }

    public String getTypeAbonnement() {
        return typeAbonnement;
    }

    public void setTypeAbonnement(String typeAbonnement) {
        this.typeAbonnement = typeAbonnement;
    }

    public Long getNumProposition() {
        return numProposition;
    }

    public void setNumProposition(Long numProposition) {
        this.numProposition = numProposition;
    }
}