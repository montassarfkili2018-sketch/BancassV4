package com.bancassurance.v3.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.io.Serializable;
import java.util.Date;

@Data
@Entity
@Table(name = "UTILISATEURS")
public class Utilisateur implements Serializable {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "id_utilisateurs")
    @SequenceGenerator(name = "id_utilisateurs", sequenceName = "ID_UTILISATEURS", allocationSize = 1)
    @Column(name = "ID", nullable = false, updatable = false)
    private Long idUtilisateurs;

    @Column(name = "NBR_TENTATIVE")
    private Integer nbrTentative;

    @Column(name = "DATE_CREATION")
    private Date dateCreation;

    @Column(name = "DATE_DESACTIVATION")
    private Date dateDesactivation;

    @Column(name = "DATE_REACTIVATION")
    private Date dateReactivation;

    @Column(name = "DATE_LAST_CONNECTION")
    private Date dateLastConnection;

    @Column(name = "DATE_LAST_CHANGED_PWD")
    private Date dateLastChangedPwd;

    @Column(name = "SITUATION_BLOCAGE")
    private Integer situationBlocage = 0;

    @Column(name = "DATE_BLOCAGE")
    private Date dateBlocage;

    @Column(name = "DATE_DEBLOCAGE")
    private Date dateDeblocage;

    @Column(name = "FIRST_LOGIN")
    private Integer firstLogin = 1;

    @ManyToOne
    @JoinColumn(name = "PROFIL", referencedColumnName = "ID_PROFIL")
    private Profil profil;

    @Column(name = "ID_AGENCE")
    private Long idAgence;

    @ManyToOne
    @JoinColumn(name = "ID_AGENCE", referencedColumnName = "ID", insertable = false, updatable = false)
    private Agence agence;

    @Column(name = "ACTIF")
    private Integer actif;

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

    @Column(name = "SITUATION")
    private Integer situation;
}
