package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Taux Garantie Avenir Jeunesse — mappé sur la table legacy TAUXGAR_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par CODE_GAR (VARCHAR PRIMARY KEY).
 * Colonnes legacy uniquement (CODE_GAR, LIB_GAR, TYPE_GAR, PACK1-5, TAUXGARPAC1-5).
 */
@Entity
@Table(name = "TAUXGAR_AVJ")
public class TauxgarAvj {

    @Id
    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "LIB_GAR")
    private String libGar;

    @Column(name = "TYPE_GAR")
    private String typeGar;

    @Column(name = "PACK1-5")
    private String pack1_5;

    @Column(name = "TAUXGARPAC1-5")
    private BigDecimal tauxgarPac1_5;

    // Constructors

    public TauxgarAvj() {
    }

    public TauxgarAvj(String codGar, String libGar, String typeGar, String pack1_5, BigDecimal tauxgarPac1_5) {
        this.codGar = codGar;
        this.libGar = libGar;
        this.typeGar = typeGar;
        this.pack1_5 = pack1_5;
        this.tauxgarPac1_5 = tauxgarPac1_5;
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

    public String getPack1_5() {
        return pack1_5;
    }

    public void setPack1_5(String pack1_5) {
        this.pack1_5 = pack1_5;
    }

    public BigDecimal getTauxgarPac1_5() {
        return tauxgarPac1_5;
    }

    public void setTauxgarPac1_5(BigDecimal tauxgarPac1_5) {
        this.tauxgarPac1_5 = tauxgarPac1_5;
    }
}