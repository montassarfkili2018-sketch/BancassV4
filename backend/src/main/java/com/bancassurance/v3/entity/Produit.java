package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

/**
 * Entité alignée sur le schéma legacy PRODUIT (schema-legacy-h2.sql) :
 * - Table PRODUIT (pas PRODUITS)
 * - PK ID_PRODUIT via séquence ID_PRODUIT (pas MAX+1, pas legacy_numero)
 * - Colonnes legacy : CODE_PRODUIT, FRAIS_AQUISITION, FRAIS_GESTION,
 *   LIBELLE_PRODUIT, TAUXBAS, TAUXANX, MNTFRC
 */
@Data
@Entity
@Table(name = "PRODUIT")
public class Produit {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "id_produit")
    @SequenceGenerator(name = "id_produit", sequenceName = "ID_PRODUIT", allocationSize = 1)
    @Column(name = "ID_PRODUIT")
    private Long id;

    @Column(name = "CODE_PRODUIT", nullable = false, unique = true, length = 4000)
    private String codeProduit;

    @Column(name = "FRAIS_AQUISITION", precision = 19, scale = 4)
    private BigDecimal fraisAcquisition;

    @Column(name = "FRAIS_GESTION", precision = 19, scale = 4)
    private BigDecimal fraisGestion;

    @Column(name = "LIBELLE_PRODUIT", nullable = false, length = 4000)
    private String libelleProduit;

    @Column(name = "TAUXBAS", precision = 19, scale = 4)
    private BigDecimal tauxBas;

    @Column(name = "TAUXANX", precision = 19, scale = 4)
    private BigDecimal tauxAnx;

    @Column(name = "MNTFRC", precision = 19, scale = 4)
    private BigDecimal mntFrc;
}
