package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Entité Legacy-First pour PROPOSITION (MRH).
 * Correspondance legacy : table PROPOSITION.
 */
@Entity
@Table(name = "PROPOSITION")
public class MrhProposition {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "SEQ_PROPOSITION")
    @SequenceGenerator(name = "SEQ_PROPOSITION", sequenceName = "ID_PROPOSITION", allocationSize = 1)
    @Column(name = "ID_PROPOSITION")
    private Long id;

    @Column(name = "NPROPOSITION", length = 50)
    private String nproposition;

    @Column(name = "MT_PRIME", precision = 19, scale = 3)
    private BigDecimal mtPrime;

    @Column(name = "DAT_MAJ")
    private LocalDateTime datMaj;

    // Constructeurs, getters, setters
    public MrhProposition() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNproposition() { return nproposition; }
    public void setNproposition(String nproposition) { this.nproposition = nproposition; }

    public BigDecimal getMtPrime() { return mtPrime; }
    public void setMtPrime(BigDecimal mtPrime) { this.mtPrime = mtPrime; }

    public LocalDateTime getDatMaj() { return datMaj; }
    public void setDatMaj(LocalDateTime datMaj) { this.datMaj = datMaj; }
}
