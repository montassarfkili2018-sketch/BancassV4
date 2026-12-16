package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

/**
 * Entité JPA de la table {@code TARIF_ASSIST} (grille tarifaire Assistance Voyage).
 *
 * <p>Table créée vide (R-02) : aucune donnée n'est injectée par le développeur.
 * Les données réelles sont fournies par l'actuariat (grille officielle legacy).
 *
 * <p>Lookups utilisés par {@code AvTarifService} :
 * - grille classique sur {@code (idDuree, idTypeAbonnement)} ;
 * - grille TLS sur {@code (idDuree, idTypeAbonnement, police, agemin < age <= agemax)}.
 */
@Data
@Entity
@Table(name = "TARIF_ASSIST")
public class TarifAssist {

    @Id
    @Column(name = "id_assist")
    private Long idAssist;

    @Column(name = "commission", precision = 19, scale = 2)
    private BigDecimal commission;

    @Column(name = "id_duree", nullable = false)
    private Long idDuree;

    @Column(name = "id_type_abonnement", nullable = false)
    private Long idTypeAbonnement;

    @Column(name = "police", length = 50)
    private String police;

    @Column(name = "prime", precision = 19, scale = 2, nullable = false)
    private BigDecimal prime;

    @Column(name = "agemax")
    private Long agemax;

    @Column(name = "agemin")
    private Long agemin;

    @Column(name = "majoration", precision = 19, scale = 2)
    private BigDecimal majoration;

    @Column(name = "pack", length = 50)
    private String pack;
}
