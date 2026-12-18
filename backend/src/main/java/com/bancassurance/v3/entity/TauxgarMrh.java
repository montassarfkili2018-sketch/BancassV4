package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Taux de garantie Multirisque Habitation — mappé sur la table legacy TAUXGAR_MRH.
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1.
 * PK = CODE_GAR (VARCHAR) — pas de sequence sur cette table.
 * Colonnes legacy : LIB_GAR, TYPE_GAR, PACK1..PACK5 (VARCHAR), TAUXGARPAC1..TAUXGARPAC5 (NUMBER).
 */
@Entity
@Table(name = "TAUXGAR_MRH")
public class TauxgarMrh {

    @Id
    @Column(name = "CODE_GAR")
    private String codeGar;

    @Column(name = "LIB_GAR")
    private String libGar;

    @Column(name = "TYPE_GAR")
    private String typeGar;

    @Column(name = "PACK1")
    private String pack1;

    @Column(name = "PACK2")
    private String pack2;

    @Column(name = "PACK3")
    private String pack3;

    @Column(name = "PACK4")
    private String pack4;

    @Column(name = "PACK5")
    private String pack5;

    @Column(name = "TAUXGARPAC1")
    private BigDecimal tauxGarPac1;

    @Column(name = "TAUXGARPAC2")
    private BigDecimal tauxGarPac2;

    @Column(name = "TAUXGARPAC3")
    private BigDecimal tauxGarPac3;

    @Column(name = "TAUXGARPAC4")
    private BigDecimal tauxGarPac4;

    @Column(name = "TAUXGARPAC5")
    private BigDecimal tauxGarPac5;

    // Constructors

    public TauxgarMrh() {
    }

    public TauxgarMrh(String codeGar, String libGar, String typeGar,
                      String pack1, String pack2, String pack3, String pack4, String pack5,
                      BigDecimal tauxGarPac1, BigDecimal tauxGarPac2, BigDecimal tauxGarPac3,
                      BigDecimal tauxGarPac4, BigDecimal tauxGarPac5) {
        this.codeGar = codeGar;
        this.libGar = libGar;
        this.typeGar = typeGar;
        this.pack1 = pack1;
        this.pack2 = pack2;
        this.pack3 = pack3;
        this.pack4 = pack4;
        this.pack5 = pack5;
        this.tauxGarPac1 = tauxGarPac1;
        this.tauxGarPac2 = tauxGarPac2;
        this.tauxGarPac3 = tauxGarPac3;
        this.tauxGarPac4 = tauxGarPac4;
        this.tauxGarPac5 = tauxGarPac5;
    }

    // Getters / Setters

    public String getCodeGar() {
        return codeGar;
    }

    public void setCodeGar(String codeGar) {
        this.codeGar = codeGar;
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

    public String getPack1() {
        return pack1;
    }

    public void setPack1(String pack1) {
        this.pack1 = pack1;
    }

    public String getPack2() {
        return pack2;
    }

    public void setPack2(String pack2) {
        this.pack2 = pack2;
    }

    public String getPack3() {
        return pack3;
    }

    public void setPack3(String pack3) {
        this.pack3 = pack3;
    }

    public String getPack4() {
        return pack4;
    }

    public void setPack4(String pack4) {
        this.pack4 = pack4;
    }

    public String getPack5() {
        return pack5;
    }

    public void setPack5(String pack5) {
        this.pack5 = pack5;
    }

    public BigDecimal getTauxGarPac1() {
        return tauxGarPac1;
    }

    public void setTauxGarPac1(BigDecimal tauxGarPac1) {
        this.tauxGarPac1 = tauxGarPac1;
    }

    public BigDecimal getTauxGarPac2() {
        return tauxGarPac2;
    }

    public void setTauxGarPac2(BigDecimal tauxGarPac2) {
        this.tauxGarPac2 = tauxGarPac2;
    }

    public BigDecimal getTauxGarPac3() {
        return tauxGarPac3;
    }

    public void setTauxGarPac3(BigDecimal tauxGarPac3) {
        this.tauxGarPac3 = tauxGarPac3;
    }

    public BigDecimal getTauxGarPac4() {
        return tauxGarPac4;
    }

    public void setTauxGarPac4(BigDecimal tauxGarPac4) {
        this.tauxGarPac4 = tauxGarPac4;
    }

    public BigDecimal getTauxGarPac5() {
        return tauxGarPac5;
    }

    public void setTauxGarPac5(BigDecimal tauxGarPac5) {
        this.tauxGarPac5 = tauxGarPac5;
    }
}
