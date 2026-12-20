package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Détails Événements Garantie Avenir Jeunesse — mappé sur la table legacy DETAILS_EV_GARANTIE_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE DETAILS_EV_GARANTIE_AVJ.
 * Colonnes legacy uniquement (CODE_GAR, ID_PROPOSITION, ID_ADHESION, PRM_GAR, LIB_GAR, PLAFOND, FRANCHISE).
 */
@Entity
@Table(name = "DETAILS_EV_GARANTIE_AVJ")
public class DetailsEvGarantieAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "details_ev_garantie_avj_seq")
    @SequenceGenerator(name = "details_ev_garantie_avj_seq", sequenceName = "DETAILS_EV_GARANTIE_AVJ", allocationSize = 1)
    @Column(name = "ID_DETAIL_EV_GAR")
    private Long idDetailsEvGarantieAvj;

    @Column(name = "CODE_GAR")
    private String codGar;

    @Column(name = "ID_PROPOSITION")
    private Long idProposition;

    @Column(name = "ID_ADHESION")
    private Long idAdhesion;

    @Column(name = "PRM_GAR")
    private BigDecimal prmGar;

    @Column(name = "LIB_GAR")
    private String libGar;

    @Column(name = "PLAFOND")
    private BigDecimal plafond;

    @Column(name = "FRANCHISE")
    private BigDecimal franchise;

    // Constructors

    public DetailsEvGarantieAvj() {
    }

    public DetailsEvGarantieAvj(String codGar, Long idProposition, Long idAdhesion, BigDecimal prmGar,
                                String libGar, BigDecimal plafond, BigDecimal franchise) {
        this.codGar = codGar;
        this.idProposition = idProposition;
        this.idAdhesion = idAdhesion;
        this.prmGar = prmGar;
        this.libGar = libGar;
        this.plafond = plafond;
        this.franchise = franchise;
    }

    // Getters / Setters

    public Long getIdDetailsEvGarantieAvj() {
        return idDetailsEvGarantieAvj;
    }

    public void setIdDetailsEvGarantieAvj(Long idDetailsEvGarantieAvj) {
        this.idDetailsEvGarantieAvj = idDetailsEvGarantieAvj;
    }

    public String getCodGar() {
        return codGar;
    }

    public void setCodGar(String codGar) {
        this.codGar = codGar;
    }

    public Long getIdProposition() {
        return idProposition;
    }

    public void setIdProposition(Long idProposition) {
        this.idProposition = idProposition;
    }

    public Long getIdAdhesion() {
        return idAdhesion;
    }

    public void setIdAdhesion(Long idAdhesion) {
        this.idAdhesion = idAdhesion;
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
}