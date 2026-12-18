package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Devis Multirisque Habitation — mappé sur la table legacy PROPOSITION.
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1 : PK par SEQUENCE ID_PROPOSITION.
 * Colonnes legacy uniquement (NPROPOSITION, CAPITAL, MT_PRIME, PRIMETOT, DAT_DEBUT/DAT_FIN,
 * DAT_MAJ, DATE_CREATION, ETAT, DESTINATION, N_POLICE, ID_CLIENT, ID_PACK, ID_UTILISATEURS,
 * ID_DETAIL_MRH, TYPE_ABONNEMENT). Les 8 colonnes de scopage V4 (SOURCE_*, ETAT_SOURCE) et
 * OBSERVATION sont supprimées.
 */
@Entity
@Table(name = "PROPOSITION")
public class MrhDevis {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prop_seq")
    @SequenceGenerator(name = "prop_seq", sequenceName = "ID_PROPOSITION", allocationSize = 1)
    @Column(name = "ID_PROPOSITION")
    private Long idProposition;

    @Column(name = "NPROPOSITION")
    private String nProposition;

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

    @Column(name = "ID_DETAIL_MRH")
    private Long idDetailMrh;

    @Column(name = "TYPE_ABONNEMENT")
    private String typeAbonnement;

    // Constructors

    public MrhDevis() {
    }

    public MrhDevis(String nProposition, BigDecimal capital, BigDecimal mtPrime, BigDecimal primeTot,
                    LocalDate datDebut, LocalDate datFin, LocalDateTime datMaj, LocalDateTime dateCreation,
                    String etat, String destination, String nPolice, Long idClient, Long idPack,
                    Long idUtilisateurs, Long idDetailMrh, String typeAbonnement) {
        this.nProposition = nProposition;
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
        this.idDetailMrh = idDetailMrh;
        this.typeAbonnement = typeAbonnement;
    }

    // Getters / Setters

    public Long getIdProposition() {
        return idProposition;
    }

    public void setIdProposition(Long idProposition) {
        this.idProposition = idProposition;
    }

    public String getNProposition() {
        return nProposition;
    }

    public void setNProposition(String nProposition) {
        this.nProposition = nProposition;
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

    public Long getIdDetailMrh() {
        return idDetailMrh;
    }

    public void setIdDetailMrh(Long idDetailMrh) {
        this.idDetailMrh = idDetailMrh;
    }

    public String getTypeAbonnement() {
        return typeAbonnement;
    }

    public void setTypeAbonnement(String typeAbonnement) {
        this.typeAbonnement = typeAbonnement;
    }
}