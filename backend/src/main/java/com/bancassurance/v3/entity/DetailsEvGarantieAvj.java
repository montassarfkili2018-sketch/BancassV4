package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Détails Événements Garantie Avenir Jeunesse — mappé sur la table legacy DETAILS_EV_GARANTIE_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE DETAILS_EV_GARANTIE_AVJ.
 * Colonnes legacy uniquement (COD_GAR, ID_QUALITE, ID_RISK_AVJ, TYPE_EV, TAUX, PLAFOND, FRANCHISE, CAPITAL, ACTIF).
 */
@Entity
@Table(name = "DETAILS_EV_GARANTIE_AVJ")
public class DetailsEvGarantieAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "details_ev_garantie_avj_seq")
    @SequenceGenerator(name = "details_ev_garantie_avj_seq", sequenceName = "DETAILS_EV_GARANTIE_AVJ", allocationSize = 1)
    @Column(name = "ID_DETAILS_EV_GARANTIE_AVJ")
    private Long idDetailsEvGarantieAvj;

    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "ID_QUALITE")
    private Long idQualite;

    @Column(name = "ID_RISK_AVJ")
    private Long idRiskAvj;

    @Column(name = "TYPE_EV")
    private String typeEv;

    @Column(name = "TAUX")
    private BigDecimal taux;

    @Column(name = "PLAFOND")
    private BigDecimal plafond;

    @Column(name = "FRANCHISE")
    private BigDecimal franchise;

    @Column(name = "CAPITAL")
    private BigDecimal capital;

    @Column(name = "ACTIF")
    private String actif;

    // Constructors

    public DetailsEvGarantieAvj() {
    }

    public DetailsEvGarantieAvj(String codGar, Long idQualite, Long idRiskAvj, String typeEv,
                                BigDecimal taux, BigDecimal plafond, BigDecimal franchise,
                                BigDecimal capital, String actif) {
        this.codGar = codGar;
        this.idQualite = idQualite;
        this.idRiskAvj = idRiskAvj;
        this.typeEv = typeEv;
        this.taux = taux;
        this.plafond = plafond;
        this.franchise = franchise;
        this.capital = capital;
        this.actif = actif;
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

    public Long getIdQualite() {
        return idQualite;
    }

    public void setIdQualite(Long idQualite) {
        this.idQualite = idQualite;
    }

    public Long getIdRiskAvj() {
        return idRiskAvj;
    }

    public void setIdRiskAvj(Long idRiskAvj) {
        this.idRiskAvj = idRiskAvj;
    }

    public String getTypeEv() {
        return typeEv;
    }

    public void setTypeEv(String typeEv) {
        this.typeEv = typeEv;
    }

    public BigDecimal getTaux() {
        return taux;
    }

    public void setTaux(BigDecimal taux) {
        this.taux = taux;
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

    public BigDecimal getCapital() {
        return capital;
    }

    public void setCapital(BigDecimal capital) {
        this.capital = capital;
    }

    public String getActif() {
        return actif;
    }

    public void setActif(String actif) {
        this.actif = actif;
    }
}