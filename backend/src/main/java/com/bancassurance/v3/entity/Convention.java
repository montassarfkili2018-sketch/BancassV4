package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.util.List;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "CONVENTION")
public class Convention {

    @Id
    @Column(name = "ID_CONVENTION", precision = 19, scale = 4, nullable = false)
    private Long idConvention;

    @Column(name = "DATE_DEB", columnDefinition = "DATE")
    private LocalDate dateDeb;

    @Column(name = "DATE_FIN", columnDefinition = "DATE")
    private LocalDate dateFin;

    @Column(name = "DATE_SIGNATURE", columnDefinition = "DATE")
    private LocalDate dateSignature;

    @Column(name = "DATE_DERNIE_MISE_A_JOUR", columnDefinition = "DATE")
    private LocalDate dateDerriereMiseAJour;

    @Column(name = "COD_SOCIET", length = 12)
    private String codSociete;

    @OneToMany(mappedBy = "convention")
    private List<Police> polices;
}