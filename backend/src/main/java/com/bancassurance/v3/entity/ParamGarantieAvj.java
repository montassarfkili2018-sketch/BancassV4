package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Paramètre Garantie Avenir Jeunesse — mappé sur la table legacy PARAM_GARANTIE_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE ID_PARAM_GARANTIE_AVJ.
 * Colonnes legacy uniquement (COD_GAR, ID_QUALITE, ID_RISK_AVJ, TAUX, PLAFOND, FRANCHISE, CAPITAL, ACTIF).
 */
@Entity
@Table(name = "PARAM_GARANTIE_AVJ")
public class ParamGarantieAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "param_garantie_avj_seq")
    @SequenceGenerator(name = "param_garantie_avj_seq", sequenceName = "ID_PARAM_GARANTIE_AVJ", allocationSize = 1)
    @Column(name = "ID_PARAM_GARANTIE_AVJ")
    private Long idParamGarantieAvj;

    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "ID_QUALITE")
    private Long idQualite;

    @Column(name = "ID_RISK_AVJ")
    private Long idRiskAvj;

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

    public ParamGarantieAvj() {
    }

    public ParamGarantieAvj(String codGar, Long idQualite, Long idRiskAvj, BigDecimal taux,
                            BigDecimal plafond, BigDecimal franchise, BigDecimal capital, String actif) {
        this.codGar = codGar;
        this.idQualite = idQualite;
        this.idRiskAvj = idRiskAvj;
        this.taux = taux;
        this.plafond = plafond;
        this.franchise = franchise;
        this.capital = capital;
        this.actif = actif;
    }

    // Getters / Setters

    public Long getIdParamGarantieAvj() {
        return idParamGarantieAvj;
    }

    public void setIdParamGarantieAvj(Long idParamGarantieAvj) {
        this.idParamGarantieAvj = idParamGarantieAvj;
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