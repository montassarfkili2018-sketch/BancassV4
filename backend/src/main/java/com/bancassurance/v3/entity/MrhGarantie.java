package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Entit� JPA de la table {@code mrh_garanties} (garanties d'un devis/contrat MRH).
 *
 * <p>Cl� primaire {@code id} en AUTOINCREMENT. Une garantie peut �tre rattache
 * e � un devis (devis_id) et/ou un contrat (contrat_id).
 */
@Data
@Entity
@Table(name = "mrh_garanties")
public class MrhGarantie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "devis_id")
    private Long devisId;

    @Column(name = "contrat_id")
    private Long contratId;

    @Column(name = "code_garantie", nullable = false)
    private String codeGarantie;

    @Column(name = "libelle", nullable = false)
    private String libelle;

    @Column(name = "plafond_millimes", nullable = false)
    private Long plafondMillimes;

    @Column(name = "franchise_millimes", nullable = false)
    private Long franchiseMillimes;

    @Column(name = "created_at")
    private String createdAt;
}
