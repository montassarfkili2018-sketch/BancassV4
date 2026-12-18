package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "POLICE")
public class Police {

    @Id
    @Column(name = "N_POLICE", nullable = false, length = 4000)
    private String nPolice;

    @Column(name = "AGELIMIT", precision = 19, scale = 4)
    private Long agelimit;

    @Column(name = "APP_TX", precision = 19, scale = 4)
    private Long appTx;

    @Column(name = "COD_PRODUI", length = 4000)
    private String codProduit;

    @Column(name = "DAT_DEB", columnDefinition = "DATE")
    private LocalDate datDeb;

    @Column(name = "DAT_FIN", columnDefinition = "DATE")
    private LocalDate datFin;

    @Column(name = "DAT_MAJ", columnDefinition = "DATE")
    private LocalDate datMaj;

    @Column(name = "ECH_POLICE", length = 4000)
    private String echPolice;

    @Column(name = "ETA_POLICE", length = 4000)
    private String etaPolice;

    @Column(name = "MODE_PAYE", length = 4000)
    private String modePaye;

    @Column(name = "MT_ACC", precision = 19, scale = 4)
    private Long mtAcc;

    @Column(name = "FGA", length = 4000)
    private String fga;

    @Column(name = "TAUX_PRIME", precision = 19, scale = 4)
    private Long tauxPrime;

    @Column(name = "TAXE_POL", precision = 19, scale = 4)
    private Long taxePol;

    @Column(name = "TX_COM", precision = 19, scale = 4)
    private Long txCom;

    @Column(name = "TYP_AMORT", length = 4000)
    private String typAmort;

    @Column(name = "TYP_POLICE", length = 4000)
    private String typPolice;

    @Column(name = "TYPE_TX", length = 4000)
    private String typeTx;

    @Column(name = "ID_CONVENTION", precision = 19)
    private Long idConvention;

    @Column(name = "TAXE", precision = 19, scale = 4)
    private Long taxe;

    @Column(name = "LIBELLE", length = 4000)
    private String libelle;

    @ManyToOne
    @JoinColumn(name = "ID_CONVENTION", referencedColumnName = "ID_CONVENTION", insertable = false, updatable = false)
    private Convention convention;
}