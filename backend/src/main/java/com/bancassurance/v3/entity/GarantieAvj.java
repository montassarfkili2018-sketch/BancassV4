package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Garantie Avenir Jeunesse — mappé sur la table legacy GARANTIE_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE GARANTIE_AVJ.
 * Colonnes legacy uniquement (COD_GAR, LIBELLE, PLAFOND, FRANCHISE, TYPE_GARANTIE,
 * TAUX_COTISATION, CAPITAL, ORDRE, ACTIF).
 */
@Entity
@Table(name = "GARANTIE_AVJ")
public class GarantieAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "garantie_avj_seq")
    @SequenceGenerator(name = "garantie_avj_seq", sequenceName = "GARANTIE_AVJ", allocationSize = 1)
    @Column(name = "ID_GARANTIE_AVJ")
    private Long idGarantieAvj;

    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "LIBELLE")
    private String libelle;

    @Column(name = "PLAFOND")
    private BigDecimal plafond;

    @Column(name = "FRANCHISE")
    private BigDecimal franchise;

    @Column(name = "TYPE_GARANTIE")
    private String typeGarantie;

    @Column(name = "TAUX_COTISATION")
    private BigDecimal tauxCotisation;

    @Column(name = "CAPITAL")
    private BigDecimal capital;

    @Column(name = "ORDRE")
    private Integer ordre;

    @Column(name = "ACTIF")
    private String actif;

    // Constructors

    public GarantieAvj() {
    }

    public GarantieAvj(String codGar, String libelle, BigDecimal plafond, BigDecimal franchise,
                       String typeGarantie, BigDecimal tauxCotisation, BigDecimal capital,
                       Integer ordre, String actif) {
        this.codGar = codGar;
        this.libelle = libelle;
        this.plafond = plafond;
        this.franchise = franchise;
        this.typeGarantie = typeGarantie;
        this.tauxCotisation = tauxCotisation;
        this.capital = capital;
        this.ordre = ordre;
        this.actif = actif;
    }

    // Getters / Setters

    public Long getIdGarantieAvj() {
        return idGarantieAvj;
    }

    public void setIdGarantieAvj(Long idGarantieAvj) {
        this.idGarantieAvj = idGarantieAvj;
    }

    public String getCodGar() {
        return codGar;
    }

    public void setCodGar(String codGar) {
        this.codGar = codGar;
    }

    public String getLibelle() {
        return libelle;
    }

    public void setLibelle(String libelle) {
        this.libelle = libelle;
    }

    public BigDecimal getPlafond() {
        return plafond;
    }

    public void setPlafond(BigDecimal plafond) {
        this.plafond = plafond;
    }

    public BigDecimal getFranchise() {
        return franchise;
    }

    public void setFranchise(BigDecimal franchise) {
        this.franchise = franchise;
    }

    public String getTypeGarantie() {
        return typeGarantie;
    }

    public void setTypeGarantie(String typeGarantie) {
        this.typeGarantie = typeGarantie;
    }

    public BigDecimal getTauxCotisation() {
        return tauxCotisation;
    }

    public void setTauxCotisation(BigDecimal tauxCotisation) {
        this.tauxCotisation = tauxCotisation;
    }

    public BigDecimal getCapital() {
        return capital;
    }

    public void setCapital(BigDecimal capital) {
        this.capital = capital;
    }

    public Integer getOrdre() {
        return ordre;
    }

    public void setOrdre(Integer ordre) {
        this.ordre = ordre;
    }

    public String getActif() {
        return actif;
    }

    public void setActif(String actif) {
        this.actif = actif;
    }
}