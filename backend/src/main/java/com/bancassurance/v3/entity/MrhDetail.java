package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Détail Multirisque Habitation — mappé sur la table legacy DETAIL_MRH.
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1 : PK par SEQUENCE DETAILMRH.
 * Colonnes legacy uniquement : AREA, FURNITUREPRICE, NBRPIECELESS, NBRPIECEMORE,
 * TYPE_CONTRAT, DUREE, ID_RISK_MRH, ID_QUALITE.
 */
@Entity
@Table(name = "DETAIL_MRH")
public class MrhDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "detail_seq")
    @SequenceGenerator(name = "detail_seq", sequenceName = "DETAILMRH", allocationSize = 1)
    @Column(name = "ID_DETAIL_MRH")
    private Long idDetailMrh;

    @Column(name = "AREA")
    private BigDecimal area;

    @Column(name = "FURNITUREPRICE")
    private BigDecimal furniturePrice;

    @Column(name = "NBRPIECELESS")
    private Integer nbrPieceLess;

    @Column(name = "NBRPIECEMORE")
    private Integer nbrPieceMore;

    @Column(name = "TYPE_CONTRAT")
    private String typeContrat;

    @Column(name = "DUREE")
    private Integer duree;

    @Column(name = "ID_RISK_MRH")
    private Long idRiskMrh;

    @Column(name = "ID_QUALITE")
    private Long idQualite;

    // Constructors

    public MrhDetail() {
    }

    public MrhDetail(BigDecimal area, BigDecimal furniturePrice, Integer nbrPieceLess,
                     Integer nbrPieceMore, String typeContrat, Integer duree,
                     Long idRiskMrh, Long idQualite) {
        this.area = area;
        this.furniturePrice = furniturePrice;
        this.nbrPieceLess = nbrPieceLess;
        this.nbrPieceMore = nbrPieceMore;
        this.typeContrat = typeContrat;
        this.duree = duree;
        this.idRiskMrh = idRiskMrh;
        this.idQualite = idQualite;
    }

    // Getters / Setters

    public Long getIdDetailMrh() {
        return idDetailMrh;
    }

    public void setIdDetailMrh(Long idDetailMrh) {
        this.idDetailMrh = idDetailMrh;
    }

    public BigDecimal getArea() {
        return area;
    }

    public void setArea(BigDecimal area) {
        this.area = area;
    }

    public BigDecimal getFurniturePrice() {
        return furniturePrice;
    }

    public void setFurniturePrice(BigDecimal furniturePrice) {
        this.furniturePrice = furniturePrice;
    }

    public Integer getNbrPieceLess() {
        return nbrPieceLess;
    }

    public void setNbrPieceLess(Integer nbrPieceLess) {
        this.nbrPieceLess = nbrPieceLess;
    }

    public Integer getNbrPieceMore() {
        return nbrPieceMore;
    }

    public void setNbrPieceMore(Integer nbrPieceMore) {
        this.nbrPieceMore = nbrPieceMore;
    }

    public String getTypeContrat() {
        return typeContrat;
    }

    public void setTypeContrat(String typeContrat) {
        this.typeContrat = typeContrat;
    }

    public Integer getDuree() {
        return duree;
    }

    public void setDuree(Integer duree) {
        this.duree = duree;
    }

    public Long getIdRiskMrh() {
        return idRiskMrh;
    }

    public void setIdRiskMrh(Long idRiskMrh) {
        this.idRiskMrh = idRiskMrh;
    }

    public Long getIdQualite() {
        return idQualite;
    }

    public void setIdQualite(Long idQualite) {
        this.idQualite = idQualite;
    }
}