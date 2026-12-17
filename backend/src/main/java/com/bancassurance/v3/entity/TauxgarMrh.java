package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

/**
 * Entité JPA de la table {@code TAUXGAR_MRH} (taux de garantie MRH par pack).
 *
 * <p>Table de grille lecture seule (règle R-02) : une ligne par garantie × pack
 * (jusqu'à 17 garanties × 6 packs = 102 lignes). Clé primaire {@code id} en
 * AUTOINCREMENT. Contrainte d'unicité sur {@code (pack_code, code_garantie)}.
 *
 * <p>Cette entité est distincte de {@link TarifMrh} (table {@code TARIF_MRH},
 * une ligne par pack) car {@code TAUXGAR_MRH} contient plusieurs lignes par
 * pack (une par garantie).
 */
@Data
@Entity
@Table(
    name = "TAUXGAR_MRH",
    uniqueConstraints = @UniqueConstraint(columnNames = {"PACK_CODE", "CODE_GARANTIE"})
)
public class TauxgarMrh {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ID", nullable = false, precision = 19, scale = 0)
    private Long id;

    @Column(name = "PACK_CODE", nullable = false, length = 10)
    private String packCode;

    @Column(name = "CODE_GARANTIE", nullable = false, precision = 19, scale = 0)
    private Long codeGarantie;

    @Column(name = "LIBELLE_GARANTIE", nullable = false, length = 150)
    private String libelleGarantie;

    @Column(name = "TAUX", nullable = false, precision = 15, scale = 6)
    private BigDecimal taux;

    @Column(name = "ORDRE_AFFICHAGE", nullable = false, precision = 19, scale = 0)
    private Long ordreAffichage;

    @Column(name = "ACTIF", nullable = false, precision = 1, scale = 0)
    private Boolean actif;

    @Column(name = "CREATED_AT", length = 30)
    private String createdAt;

    @Column(name = "UPDATED_AT", length = 30)
    private String updatedAt;
}
