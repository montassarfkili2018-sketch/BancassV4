package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Tarif Avenir Jeunesse — mappé sur la table legacy TARIF_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE TARIF_AVJ.
 * Colonnes legacy uniquement (COD_TARIF, LIBELLE, TAUX, FRAIS, ACTIF).
 */
@Entity
@Table(name = "TARIF_AVJ")
public class TarifAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "tarif_avj_seq")
    @SequenceGenerator(name = "tarif_avj_seq", sequenceName = "TARIF_AVJ", allocationSize = 1)
    @Column(name = "ID_TARIF_AVJ")
    private Long idTarifAvj;

    @Column(name = "COD_TARIF")
    private String codTarif;

    @Column(name = "LIBELLE")
    private String libelle;

    @Column(name = "TAUX")
    private BigDecimal taux;

    @Column(name = "FRAIS")
    private BigDecimal frais;

    @Column(name = "ACTIF")
    private String actif;

    // Constructors

    public TarifAvj() {
    }

    public TarifAvj(String codTarif, String libelle, BigDecimal taux, BigDecimal frais, String actif) {
        this.codTarif = codTarif;
        this.libelle = libelle;
        this.taux = taux;
        this.frais = frais;
        this.actif = actif;
    }

    // Getters / Setters

    public Long getIdTarifAvj() {
        return idTarifAvj;
    }

    public void setIdTarifAvj(Long idTarifAvj) {
        this.idTarifAvj = idTarifAvj;
    }

    public String getCodTarif() {
        return codTarif;
    }

    public void setCodTarif(String codTarif) {
        this.codTarif = codTarif;
    }

    public String getLibelle() {
        return libelle;
    }

    public void setLibelle(String libelle) {
        this.libelle = libelle;
    }

    public BigDecimal getTaux() {
        return taux;
    }

    public void setTaux(BigDecimal taux) {
        this.taux = taux;
    }

    public BigDecimal getFrais() {
        return frais;
    }

    public void setFrais(BigDecimal frais) {
        this.frais = frais;
    }

    public String getActif() {
        return actif;
    }

    public void setActif(String actif) {
        this.actif = actif;
    }
}