package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Détail Avenir Jeunesse — mappé sur la table legacy DETAIL_AVJ.
 * Pas de nouvelle table, pas de MAX+1 : PK par SEQUENCE ID_DETAIL_AVJ.
 * Colonnes legacy uniquement (AREA, FURNITUREPRICE, NBRPIECELESS, NBRPIECEMORE,
 * TYPE_CONTRAT, DUREE, VALEUR_SOLAIRE, VALEUR_MULTIMEDIA, RACH_IN, RESIDENCE,
 * ID_RISK_AVJ, ID_QUALITE).
 */
@Entity
@Table(name = "DETAIL_AVJ")
public class DetailAvj {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "detail_avj_seq")
    @SequenceGenerator(name = "detail_avj_seq", sequenceName = "ID_DETAIL_AVJ", allocationSize = 1)
    @Column(name = "ID_DETAIL_AVJ")
    private Long idDetailAvj;

    @Column(name = "AREA")
    private String area;

    @Column(name = "FURNITUREPRICE")
    private BigDecimal furniturePrice;

    @Column(name = "NBRPIECELESS")
    private Integer nbrPieceLess;

    @Column(name = "NBRPIECEMORE")
    private Integer nbrPieceMore;

    @Column(name = "TYPE_CONTRAT")
    private String typeContrat;

    @Column(name = "DUREE")
    private String duree;

    @Column(name = "VALEUR_SOLAIRE")
    private BigDecimal valeurSolaire;

    @Column(name = "VALEUR_MULTIMEDIA")
    private BigDecimal valeurMultimedia;

    @Column(name = "RACH_IN")
    private BigDecimal rachIn;

    @Column(name = "RESIDENCE")
    private String residence;

    @Column(name = "ID_RISK_AVJ")
    private Long idRiskAvj;

    @Column(name = "ID_QUALITE")
    private Long idQualite;

    // Constructors

    public DetailAvj() {
    }

    public DetailAvj(String area, BigDecimal furniturePrice, Integer nbrPieceLess, Integer nbrPieceMore,
                     String typeContrat, String duree, BigDecimal valeurSolaire, BigDecimal valeurMultimedia,
                     BigDecimal rachIn, String residence, Long idRiskAvj, Long idQualite) {
        this.area = area;
        this.furniturePrice = furniturePrice;
        this.nbrPieceLess = nbrPieceLess;
        this.nbrPieceMore = nbrPieceMore;
        this.typeContrat = typeContrat;
        this.duree = duree;
        this.valeurSolaire = valeurSolaire;
        this.valeurMultimedia = valeurMultimedia;
        this.rachIn = rachIn;
        this.residence = residence;
        this.idRiskAvj = idRiskAvj;
        this.idQualite = idQualite;
    }

    // Getters / Setters

    public Long getIdDetailAvj() {
        return idDetailAvj;
    }

    public void setIdDetailAvj(Long idDetailAvj) {
        this.idDetailAvj = idDetailAvj;
    }

    public String getArea() {
        return area;
    }

    public void setArea(String area) {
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

    public String getDuree() {
        return duree;
    }

    public void setDuree(String duree) {
        this.duree = duree;
    }

    public BigDecimal getValeurSolaire() {
        return valeurSolaire;
    }

    public void setValeurSolaire(BigDecimal valeurSolaire) {
        this.valeurSolaire = valeurSolaire;
    }

    public BigDecimal getValeurMultimedia() {
        return valeurMultimedia;
    }

    public void setValeurMultimedia(BigDecimal valeurMultimedia) {
        this.valeurMultimedia = valeurMultimedia;
    }

    public BigDecimal getRachIn() {
        return rachIn;
    }

    public void setRachIn(BigDecimal rachIn) {
        this.rachIn = rachIn;
    }

    public String getResidence() {
        return residence;
    }

    public void setResidence(String residence) {
        this.residence = residence;
    }

    public Long getIdRiskAvj() {
        return idRiskAvj;
    }

    public void setIdRiskAvj(Long idRiskAvj) {
        this.idRiskAvj = idRiskAvj;
    }

    public Long getIdQualite() {
        return idQualite;
    }

    public void setIdQualite(Long idQualite) {
        this.idQualite = idQualite;
    }
}