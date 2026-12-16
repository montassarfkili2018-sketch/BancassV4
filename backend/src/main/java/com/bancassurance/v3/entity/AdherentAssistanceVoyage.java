package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Entité JPA de la table {@code adherents_assistance_voyage}
 * (profil {@code sqlite} uniquement). Exception du module AVJ : clé
 * {@code id} AUTOINCREMENT côté SQLite — génération déléguée à la base
 * ({@code GenerationType.IDENTITY}).
 */
@Data
@Entity
@Table(name = "adherents_assistance_voyage")
public class AdherentAssistanceVoyage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "devis_source_id")
    private Long devisSourceId;

    @Column(name = "contrat_id")
    private Long contratId;

    @Column(name = "nom_adherent", nullable = false)
    private String nomAdherent;

    @Column(name = "prenom_adherent", nullable = false)
    private String prenomAdherent;

    @Column(name = "date_naissance")
    private String dateNaissance;

    @Column(name = "type_piece", nullable = false)
    private String typePiece;

    @Column(name = "numero_piece", nullable = false)
    private String numeroPiece;

    @Column(name = "sexe")
    private String sexe;

    @Column(name = "age")
    private Integer age;

    @Column(name = "profession")
    private String profession;

    @Column(name = "created_at")
    private String createdAt;
}
