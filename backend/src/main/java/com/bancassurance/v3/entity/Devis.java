package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "PROPOSITION")
public class Devis {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_proposition")
    @SequenceGenerator(name = "seq_proposition", sequenceName = "ID_PROPOSITION", allocationSize = 1)
    private Long id;

    @Version
    @Column(name = "VERSION", nullable = false)
    private Long version = 0L;

    @Column(name = "NPROPOSITION", nullable = false, unique = true)
    private String numeroDevis;

    @Column(name = "CODE_P", nullable = false)
    private String produitCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ID_CLIENT", nullable = false)
    private Client client;

    @Column(name = "DAT_DEBUT", nullable = false)
    private LocalDate dateEffet;

    @Column(name = "DAT_FIN", nullable = false)
    private LocalDate dateEcheance;

    @Column(name = "CAPITAL", nullable = false, precision = 15, scale = 3)
    private BigDecimal capitalAssure;

    @Column(name = "MT_PRIME", nullable = false, precision = 15, scale = 3)
    private BigDecimal primeNette;

    @Column(name = "TAXE", nullable = false, precision = 15, scale = 3)
    private BigDecimal taxes;

    @Column(name = "FRA_POLICE", nullable = false, precision = 15, scale = 3)
    private BigDecimal fraisDossier;

    @Column(name = "PRIMETOT", nullable = false, precision = 15, scale = 3)
    private BigDecimal primeTtc;

    @Column(name = "RIB_BANCAIRE", nullable = false)
    private String ribBancaire;

    @Lob
    @Column(name = "DETAILS_JSON")
    private String detailsJson;

    @Column(name = "ETAT", nullable = false)
    private String statut; // BROUILLON, VALIDE, TRANSFORME, EXPIRE

    @Column(name = "AGENCE_ID", nullable = false)
    private Long agenceId;

    @Column(name = "ID_UTILISATEURS", nullable = false)
    private Long creeParUserId;

    @Column(name = "DATE_CREATION", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
