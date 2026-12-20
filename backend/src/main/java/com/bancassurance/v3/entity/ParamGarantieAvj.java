package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Paramètre Garantie Avenir Jeunesse — mappé sur la table legacy PARAM_GARANTIE_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par COD_GAR (VARCHAR PRIMARY KEY).
 * Colonnes legacy uniquement (COD_GAR, LIB_GAR, TYPE_GAR, TAUX_BASE, PLAFOND_BASE, FRANCHISE_BASE).
 */
@Entity
@Table(name = "PARAM_GARANTIE_AVJ")
public class ParamGarantieAvj {

    @Id
    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "LIB_GAR")
    private String libGar;

    @Column(name = "TYPE_GAR")
    private String typeGar;

    @Column(name = "TAUX_BASE")
    private BigDecimal tauxBase;

    @Column(name = "PLAFOND_BASE")
    private BigDecimal plafondBase;

    @Column(name = "FRANCHISE_BASE")
    private BigDecimal franchiseBase;

    // Constructors

    public ParamGarantieAvj() {
    }

    public ParamGarantieAvj(String codGar, String libGar, String typeGar, BigDecimal tauxBase,
                            BigDecimal plafondBase, BigDecimal franchiseBase) {
        this.codGar = codGar;
        this.libGar = libGar;
        this.typeGar = typeGar;
        this.tauxBase = tauxBase;
        this.plafondBase = plafondBase;
        this.franchiseBase = franchiseBase;
    }

    // Getters / Setters

    public String getCodGar() {
        return codGar;
    }

    public void setCodGar(String codGar) {
        this.codGar = codGar;
    }

    public String getLibGar() {
        return libGar;
    }

    public void setLibGar(String libGar) {
        this.libGar = libGar;
    }

    public String getTypeGar() {
        return typeGar;
    }

    public void setTypeGar(String typeGar) {
        this.typeGar = typeGar;
    }

    public BigDecimal getTauxBase() {
        return tauxBase;
    }

    public void setTauxBase(BigDecimal tauxBase) {
        this.tauxBase = tauxBase;
    }

    public BigDecimal getPlafondBase() {
        return plafondBase;
    }

    public void setPlafondBase(BigDecimal plafondBase) {
        this.plafondBase = plafondBase;
    }

    public BigDecimal getFranchiseBase() {
        return franchiseBase;
    }

    public void setFranchiseBase(BigDecimal franchiseBase) {
        this.franchiseBase = franchiseBase;
    }
}