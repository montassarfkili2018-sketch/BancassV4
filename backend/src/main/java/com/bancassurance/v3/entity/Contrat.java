package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "ADHESION")
public class Contrat implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_adhesion")
    @SequenceGenerator(name = "seq_adhesion", sequenceName = "ID_ADHESION", allocationSize = 1)
    @Column(name = "ID_ADHESION")
    private Long id;

    @Version
    @Column(name = "VERSION", nullable = false)
    private Long version = 0L;

    @Column(name = "N_POLICE", nullable = false, unique = true)
    private String numeroPolice;

    @Column(name = "N_POLICE", insertable = false, updatable = false)
    private String nPolice;

    @Column(name = "CODE_P", nullable = false)
    private String produitCode;

    @Column(name = "NUM_PROPOSITION")
    private Long devisId;

    @Column(name = "ID_CLIENT")
    private Long clientId;

    @Column(name = "SOUSCRIPTEUR_NOM", nullable = false)
    private String souscripteurNom;

    @Column(name = "SOUSCRIPTEUR_CIN", nullable = false)
    private String souscripteurCin;

    @Column(name = "SOUSCRIPTEUR_TEL", nullable = false)
    private String souscripteurTel;

    @Column(name = "SOUSCRIPTEUR_EMAIL")
    private String souscripteurEmail;

    @Column(name = "RIB_BANCAIRE", nullable = false)
    private String ribBancaire;

    @Column(name = "DAT_DEBUT", nullable = false)
    private LocalDate dateEffet;

    @Column(name = "DAT_FIN", nullable = false)
    private LocalDate dateEcheance;

    @Column(name = "CAPITAL", nullable = false, precision = 15, scale = 3)
    private BigDecimal capitalAssure;

    @Column(name = "MT_PRIME", nullable = false, precision = 15, scale = 3)
    private BigDecimal primeNette;

    @Column(name = "TAXES", nullable = false, precision = 15, scale = 3)
    private BigDecimal taxes;

    @Column(name = "FRAIS_DOSSIER", nullable = false, precision = 15, scale = 3)
    private BigDecimal fraisDossier;

    @Column(name = "PRIME_TTC", nullable = false, precision = 15, scale = 3)
    private BigDecimal primeTtc;

    @Column(name = "MONTANT_ENCAISSE", nullable = false, precision = 15, scale = 3)
    private BigDecimal montantEncaisse = BigDecimal.ZERO;

    @Column(name = "ETAT", nullable = false)
    private String statut;

    @Lob
    @Column(name = "DETAILS_JSON")
    private String detailsJson;

    @Column(name = "AGENCE_ID", nullable = false)
    private Long agenceId;

    @Column(name = "SOCIETE_ID", nullable = false)
    private Long societeId;

    @Column(name = "ID_UTILISATEURS", nullable = false)
    private Long creeParUserId;

    @Column(name = "MOTIF_ANNULATION")
    private String motifAnnulation;

    @Column(name = "DATE_ANNULATION")
    private LocalDate dateAnnulation;

    @Column(name = "DATE_CREATION", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
