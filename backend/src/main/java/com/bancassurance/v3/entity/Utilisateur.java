package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.io.Serializable;
import java.util.Date;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "UTILISATEURS")
public class Utilisateur implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "SEQ_UTILISATEURS")
    @SequenceGenerator(name = "SEQ_UTILISATEURS", sequenceName = "SEQ_UTILISATEURS", allocationSize = 1)
    @Column(name = "ID_UTILISATEURS")
    private Integer idUtilisateurs;

    @Column(name = "LOGIN")
    private String login;

    @Column(name = "NOM")
    private String nom;

    @Column(name = "MAIL")
    private String mail;

    @Column(name = "PRENOM")
    private String prenom;

    @Column(name = "PASSWORD")
    private String password;

    @ManyToOne
    @JoinColumn(name = "PROFIL")
    private Profil profil;

    @Column(name = "SITUATION")
    private Integer situation;

    @ManyToOne
    @JoinColumn(name = "ID_AGENCE")
    private Agence agence;

    @Column(name = "DATE_CREATION")
    private Date dateCreation;

    @Column(name = "DATE_DESACTIVATION")
    private Date dateDesactivation;

    @Column(name = "DATE_LAST_CONNECTION")
    private Date dateLastConnection;

    @Column(name = "SITUATION_BLOCAGE")
    private Integer situationBlocage = 0;

    @Column(name = "FIRST_LOGIN")
    private Integer firstLogin = 1;
}
