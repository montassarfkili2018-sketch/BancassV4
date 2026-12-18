package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Tarif Multirisque Habitation — mappé sur la table legacy TARIF_MRH.
 * Pas de nouvelle table, pas de legacy_numero, pas de MAX+1 : PK par SEQUENCE ID_TARIF_MRH.
 * Colonnes legacy uniquement : MAJOR_INHAB, PRIX_PIECE, PRM_ASSH, PRM_SCOLAIRE, RED_APPARTEMENT.
 * Lecture seule depuis la base legacy (pas de chargement de production).
 */
@Entity
@Table(name = "TARIF_MRH")
public class TarifMrh {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "tarif_seq")
    @SequenceGenerator(name = "tarif_seq", sequenceName = "ID_TARIF_MRH", allocationSize = 1)
    @Column(name = "ID_TARIF_MRH")
    private Long idTarifMrh;

    @Column(name = "MAJOR_INHAB")
    private BigDecimal majorInhab;

    @Column(name = "PRIX_PIECE")
    private BigDecimal prixPiece;

    @Column(name = "PRM_ASSH")
    private BigDecimal prmAssh;

    @Column(name = "PRM_SCOLAIRE")
    private BigDecimal prmScolaire;

    @Column(name = "RED_APPARTEMENT")
    private BigDecimal redAppartement;

    // Constructors

    public TarifMrh() {
    }

    public TarifMrh(BigDecimal majorInhab, BigDecimal prixPiece, BigDecimal prmAssh,
                    BigDecimal prmScolaire, BigDecimal redAppartement) {
        this.majorInhab = majorInhab;
        this.prixPiece = prixPiece;
        this.prmAssh = prmAssh;
        this.prmScolaire = prmScolaire;
        this.redAppartement = redAppartement;
    }

    // Getters / Setters

    public Long getIdTarifMrh() {
        return idTarifMrh;
    }

    public void setIdTarifMrh(Long idTarifMrh) {
        this.idTarifMrh = idTarifMrh;
    }

    public BigDecimal getMajorInhab() {
        return majorInhab;
    }

    public void setMajorInhab(BigDecimal majorInhab) {
        this.majorInhab = majorInhab;
    }

    public BigDecimal getPrixPiece() {
        return prixPiece;
    }

    public void setPrixPiece(BigDecimal prixPiece) {
        this.prixPiece = prixPiece;
    }

    public BigDecimal getPrmAssh() {
        return prmAssh;
    }

    public void setPrmAssh(BigDecimal prmAssh) {
        this.prmAssh = prmAssh;
    }

    public BigDecimal getPrmScolaire() {
        return prmScolaire;
    }

    public void setPrmScolaire(BigDecimal prmScolaire) {
        this.prmScolaire = prmScolaire;
    }

    public BigDecimal getRedAppartement() {
        return redAppartement;
    }

    public void setRedAppartement(BigDecimal redAppartement) {
        this.redAppartement = redAppartement;
    }
}
