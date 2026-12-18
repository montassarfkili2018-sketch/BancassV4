package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Garantie Multirisque Habitation — mappé sur la table legacy GARANTIE_MRH.
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1 : PK par SEQUENCE GARANTIEMRH.
 * Colonnes legacy uniquement : COD_GAR (VARCHAR), PRM_GAR, ID_ADHESION, ID_PROPOSITION.
 * Pas de libelle/plafond/franchise (gap legacy documenté — voir GARANTIE_MRH).
 */
@Entity
@Table(name = "GARANTIE_MRH")
public class MrhGarantie {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "gar_seq")
    @SequenceGenerator(name = "gar_seq", sequenceName = "GARANTIEMRH", allocationSize = 1)
    @Column(name = "ID_GARMRH")
    private Long idGarMrh;

    @Column(name = "COD_GAR")
    private String codGar;

    @Column(name = "PRM_GAR")
    private BigDecimal prmGar;

    @Column(name = "ID_ADHESION")
    private Long idAdhesion;

    @Column(name = "ID_PROPOSITION")
    private Long idProposition;

    // Constructors

    public MrhGarantie() {
    }

    public MrhGarantie(String codGar, BigDecimal prmGar, Long idAdhesion, Long idProposition) {
        this.codGar = codGar;
        this.prmGar = prmGar;
        this.idAdhesion = idAdhesion;
        this.idProposition = idProposition;
    }

    // Getters / Setters

    public Long getIdGarMrh() {
        return idGarMrh;
    }

    public void setIdGarMrh(Long idGarMrh) {
        this.idGarMrh = idGarMrh;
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
