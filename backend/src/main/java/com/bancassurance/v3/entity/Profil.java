package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "PROFIL")
public class Profil {
    @Id
    @Column(name = "ID_PROFIL", nullable = false)
    private Long idProfil;

    @Column(name = "CODE", nullable = false, unique = true)
    private String code;

    @Column(name = "LIBELLE", nullable = false)
    private String libelle;

    @Column(name = "DESCRIPTION")
    private String description;

    @Column(name = "NIVEAU_ACCES")
    private Integer niveauAcces;

    @Lob
    @Column(name = "PERMISSIONS_JSON")
    private String permissionsJson;

    // Getter for compatibility with existing code using getId()
    public Long getId() {
        return idProfil;
    }

    // Setter for compatibility
    public void setId(Long id) {
        this.idProfil = id;
    }
}
