package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Tarif Avenir Jeunesse — mappé sur la table legacy TARIF_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE TARIF_AVJ.
 * Colonnes legacy uniquement (ID_TARIF_AVJ, TAUX_BASE, FRAIS_GESTION, MAJORATION_JEUNE, REDUCTION_FAMILLE).
 */
@Entity
@Table(name = "TARIF_AVJ")
public class TarifAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "tarif_avj_seq")
    @SequenceGenerator(name = "tarif_avj_seq", sequenceName = "TARIF_AVJ", allocationSize = 1)
    @Column(name = "ID_TARIF_AVJ")
    private Long idTarifAvj;

    @Column(name = "TAUX_BASE")
    private BigDecimal tauxBase;

    @Column(name = "FRAIS_GESTION")
    private BigDecimal fraisGestion;

    @Column(name = "MAJORATION_JEUNE")
    private BigDecimal majorationJeune;

    @Column(name = "REDUCTION_FAMILLE")
    private BigDecimal reductionFamille;

    // Constructors

    public TarifAvj() {
    }

    public TarifAvj(BigDecimal tauxBase, BigDecimal fraisGestion, BigDecimal majorationJeune, BigDecimal reductionFamille) {
        this.tauxBase = tauxBase;
        this.fraisGestion = fraisGestion;
        this.majorationJeune = majorationJeune;
        this.reductionFamille = reductionFamille;
    }

    // Getters / Setters

    public Long getIdTarifAvj() {
        return idTarifAvj;
    }

    public void setIdTarifAvj(Long idTarifAvj) {
        this.idTarifAvj = idTarifAvj;
    }

    public BigDecimal getTauxBase() {
        return tauxBase;
    }

    public void setTauxBase(BigDecimal tauxBase) {
        this.tauxBase = tauxBase;
    }

    public BigDecimal getFraisGestion() {
        return fraisGestion;
    }

    public void setFraisGestion(BigDecimal fraisGestion) {
        this.fraisGestion = fraisGestion;
    }

    public BigDecimal getMajorationJeune() {
        return majorationJeune;
    }

    public void setMajorationJeune(BigDecimal majorationJeune) {
        this.majorationJeune = majorationJeune;
    }

    public BigDecimal getReductionFamille() {
        return reductionFamille;
    }

    public void setReductionFamille(BigDecimal reductionFamille) {
        this.reductionFamille = reductionFamille;
    }
}