package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Taux Garantie Avenir Jeunesse — mappé sur la table legacy TAUXGAR_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE TAUXGAR_AVJ.
 * Colonnes legacy uniquement (COD_GAR, ID_QUALITE, ID_RISK_AVJ, TAUX, ACTIF).
 */
@Entity
@Table(name = "TAUXGAR_AVJ")
public class TauxgarAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "tauxgar_avj_seq")
    @SequenceGenerator(name = "tauxgar_avj_seq", sequenceName = "TAUXGAR_AVJ", allocationSize = 1)
    @Column(name = "ID_TAUXGAR_AVJ")
    private Long idTauxgarAvj;

    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "ID_QUALITE")
    private Long idQualite;

    @Column(name = "ID_RISK_AVJ")
    private Long idRiskAvj;

    @Column(name = "TAUX")
    private BigDecimal taux;

    @Column(name = "ACTIF")
    private String actif;

    // Constructors

    public TauxgarAvj() {
    }

    public TauxgarAvj(String codGar, Long idQualite, Long idRiskAvj, BigDecimal taux, String actif) {
        this.codGar = codGar;
        this.idQualite = idQualite;
        this.idRiskAvj = idRiskAvj;
        this.taux = taux;
        this.actif = actif;
    }

    // Getters / Setters

    public Long getIdTauxgarAvj() {
        return idTauxgarAvj;
    }

    public void setIdTauxgarAvj(Long idTauxgarAvj) {
        this.idTauxgarAvj = idTauxgarAvj;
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

    public String getActif() {
        return actif;
    }

    public void setActif(String actif) {
        this.actif = actif;
    }
}