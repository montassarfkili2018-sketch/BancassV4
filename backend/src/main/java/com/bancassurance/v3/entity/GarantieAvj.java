package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Garantie Avenir Jeunesse — mappé sur la table legacy GARANTIE_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE GARANTIE_AVJ.
 * Colonnes legacy uniquement (COD_GAR, PRM_GAR, LIB_GAR, PLAFOND, FRANCHISE, ID_ADHESION, ID_PROPOSITION).
 */
@Entity
@Table(name = "GARANTIE_AVJ")
public class GarantieAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "garantie_avj_seq")
    @SequenceGenerator(name = "garantie_avj_seq", sequenceName = "GARANTIE_AVJ", allocationSize = 1)
    @Column(name = "ID_GAR_AVJ")
    private Long idGarantieAvj;

    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "PRM_GAR")
    private BigDecimal prmGar;

    @Column(name = "LIB_GAR")
    private String libGar;

    @Column(name = "PLAFOND")
    private BigDecimal plafond;

    @Column(name = "FRANCHISE")
    private BigDecimal franchise;

    @Column(name = "ID_ADHESION")
    private Long idAdhesion;

    @Column(name = "ID_PROPOSITION")
    private Long idProposition;

    // Constructors

    public GarantieAvj() {
    }

    public GarantieAvj(String codGar, BigDecimal prmGar, String libGar, BigDecimal plafond, BigDecimal franchise,
                       Long idAdhesion, Long idProposition) {
        this.codGar = codGar;
        this.prmGar = prmGar;
        this.libGar = libGar;
        this.plafond = plafond;
        this.franchise = franchise;
        this.idAdhesion = idAdhesion;
        this.idProposition = idProposition;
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

    public BigDecimal getPrmGar() {
        return prmGar;
    }

    public void setPrmGar(BigDecimal prmGar) {
        this.prmGar = prmGar;
    }

    public String getLibGar() {
        return libGar;
    }

    public void setLibGar(String libGar) {
        this.libGar = libGar;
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
}