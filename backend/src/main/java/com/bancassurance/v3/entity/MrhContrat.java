package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Contrat Multirisque Habitation — mappé sur la table legacy ADHESION.
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1 : PK par SEQUENCE ID_ADHESION.
 * Colonnes legacy uniquement (NADHESION, NUM_PROPOSITION FK→PROPOSITION, MT_PRIME, PRIMETOT,
 * DAT_DEBUT/DAT_FIN, ETAT, …). Les 8 colonnes de scopage V4 (SOURCE_*, ETAT_SOURCE) et
 * OBSERVATION sont supprimées.
 */
@Entity
@Table(name = "ADHESION")
public class MrhContrat {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "adh_seq_mrh_contrat")
    @SequenceGenerator(name = "adh_seq_mrh_contrat", sequenceName = "ID_ADHESION", allocationSize = 1)
    @Column(name = "ID_ADHESION")
    private Long idAdhesion;

    @Column(name = "NADHESION")
    private String nAdhesion;

    @Column(name = "NUM_PROPOSITION")
    private String numProposition;

    @Column(name = "MT_PRIME")
    private BigDecimal mtPrime;

    @Column(name = "PRIMETOT")
    private BigDecimal primeTot;

    @Column(name = "DAT_DEBUT")
    private LocalDate datDebut;

    @Column(name = "DAT_FIN")
    private LocalDate datFin;

    @Column(name = "ETAT")
    private String etat;

    @Column(name = "N_POLICE")
    private String nPolice;

    @Column(name = "ID_CLIENT")
    private Long idClient;

    @Column(name = "ID_PACK")
    private Long idPack;

    @Column(name = "ID_UTILISATEURS")
    private Long idUtilisateurs;

    @Column(name = "DATE_CREATION")
    private LocalDateTime dateCreation;

    @Column(name = "DAT_MAJ")
    private LocalDateTime datMaj;

    // Constructors

    public MrhContrat() {
    }

    public MrhContrat(String nAdhesion, String numProposition, BigDecimal mtPrime, BigDecimal primeTot,
                      LocalDate datDebut, LocalDate datFin, String etat, String nPolice,
                      Long idClient, Long idPack, Long idUtilisateurs, LocalDateTime dateCreation,
                      LocalDateTime datMaj) {
        this.nAdhesion = nAdhesion;
        this.numProposition = numProposition;
        this.mtPrime = mtPrime;
        this.primeTot = primeTot;
        this.datDebut = datDebut;
        this.datFin = datFin;
        this.etat = etat;
        this.nPolice = nPolice;
        this.idClient = idClient;
        this.idPack = idPack;
        this.idUtilisateurs = idUtilisateurs;
        this.dateCreation = dateCreation;
        this.datMaj = datMaj;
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

    public String getNumProposition() {
        return numProposition;
    }

    public void setNumProposition(String numProposition) {
        this.numProposition = numProposition;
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

    public String getEtat() {
        return etat;
    }

    public void setEtat(String etat) {
        this.etat = etat;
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

    public LocalDateTime getDateCreation() {
        return dateCreation;
    }

    public void setDateCreation(LocalDateTime dateCreation) {
        this.dateCreation = dateCreation;
    }

    public LocalDateTime getDatMaj() {
        return datMaj;
    }

    public void setDatMaj(LocalDateTime datMaj) {
        this.datMaj = datMaj;
    }
}
