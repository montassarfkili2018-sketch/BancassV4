package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

/**
 * Entit� JPA de la table {@code TARIF_MRH} (grille tarifaire MRH, lecture seule).
 *
 * <p>Table cr��e vide (R-02) : aucune donn�e n'est inject�e par le d�veloppeur.
 * Les donn�es r�elles sont fournies par l'actuariat (grille officielle legacy).
 *
 * <p>6 variantes : ETU (tudiant), PNO (Propri�taire Non Occupant),
 * PAC (Pack), SEC (Scurit), SEP (Scurit +), SER (Srnit).
 * Chaque variante d�cline ses garanties via {@linkplain com.bancassurance.v3.entity.MrhGarantie MrhGarantie}
 * et ses taux via la grille {@code tauxgar_mrh}.
 */
@Data
@Entity
@Table(name = "TARIF_MRH")
public class TarifMrh {

    @Id
    @Column(name = "id_tarif_mrh")
    private Long idTarifMrh;

    @Column(name = "pack_code", nullable = false, unique = true, length = 10)
    private String packCode;

    @Column(name = "libelle", nullable = false)
    private String libelle;

    @Column(name = "option_incendie", nullable = false)
    private Boolean optionIncendie;

    @Column(name = "option_vol", nullable = false)
    private Boolean optionVol;

    @Column(name = "option_degat_eau", nullable = false)
    private Boolean optionDegatEau;

    @Column(name = "option_bris_glace", nullable = false)
    private Boolean optionBrisGlace;

    @Column(name = "option_assistance", nullable = false)
    private Boolean optionAssistance;

    @Column(name = "prix_piece", precision = 15, scale = 3)
    private BigDecimal prixPiece;

    @Column(name = "major_inhab", precision = 15, scale = 3)
    private BigDecimal majorInhab;

    @Column(name = "prm_assh", precision = 15, scale = 3)
    private BigDecimal prmAssh;

    @Column(name = "prm_scolaire", precision = 15, scale = 3)
    private BigDecimal prmScolaire;

    @Column(name = "red_appartement", precision = 15, scale = 3)
    private BigDecimal redAppartement;

    @Column(name = "coef_non_occupant", precision = 10, scale = 4)
    private BigDecimal coefNonOccupant;

    @Column(name = "coef_etudiant", precision = 10, scale = 4)
    private BigDecimal coefEtudiant;

    @Column(name = "valeur_batie_min", precision = 15, scale = 3)
    private BigDecimal valeurBatieMin;

    @Column(name = "valeur_batie_max", precision = 15, scale = 3)
    private BigDecimal valeurBatieMax;

    @Column(name = "valeur_biens_min", precision = 15, scale = 3)
    private BigDecimal valeurBiensMin;

    @Column(name = "valeur_biens_max", precision = 15, scale = 3)
    private BigDecimal valeurBiensMax;

    @Column(name = "surface_min")
    private Integer surfaceMin;

    @Column(name = "surface_max")
    private Integer surfaceMax;

    @Column(name = "duree_min_mois")
    private Integer dureeMinMois;

    @Column(name = "duree_max_mois")
    private Integer dureeMaxMois;

    @Column(name = "actif", nullable = false)
    private Boolean actif;

    @Column(name = "created_at")
    private String createdAt;

    @Column(name = "updated_at")
    private String updatedAt;
}
