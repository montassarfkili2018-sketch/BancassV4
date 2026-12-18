package com.bancassurance.v3.dto;

import com.bancassurance.v3.entity.AvjAdherent;
import com.bancassurance.v3.entity.AvjContrat;
import com.bancassurance.v3.entity.AvjDevis;
import com.bancassurance.v3.entity.DetailAvj;
import com.bancassurance.v3.entity.DetailsEvGarantieAvj;
import com.bancassurance.v3.entity.GarantieAvj;
import com.bancassurance.v3.entity.ParamGarantieAvj;
import com.bancassurance.v3.entity.TarifAvj;
import com.bancassurance.v3.entity.TauxgarAvj;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTOs du module Avenir Jeunesse (AVJ) — Legacy-First.
 * Mappés sur les tables legacy PROPOSITION, ADHESION, ASSURE, DETAIL_AVJ,
 * GARANTIE_AVJ, PARAM_GARANTIE_AVJ, DETAILS_EV_GARANTIE_AVJ, TAUXGAR_AVJ, TARIF_AVJ.
 * Pas de source_*, pas d'etat_source, pas d'observation (supprimés).
 * Montants en BigDecimal (précision legacy), dates en LocalDate/LocalDateTime.
 */
public final class AvjDtos {

    private AvjDtos() {}

    /** Miroir de l'entité {@link AvjDevis} (table PROPOSITION, TYPE_ABONNEMENT='AVJ') pour la sortie JSON. */
    public record AvjDevisDto(
        Long idProposition,
        String nProposition,
        BigDecimal capital,
        BigDecimal mtPrime,
        BigDecimal primeTot,
        LocalDate datDebut,
        LocalDate datFin,
        LocalDateTime datMaj,
        LocalDateTime dateCreation,
        String etat,
        String destination,
        String nPolice,
        Long idClient,
        Long idPack,
        Long idUtilisateurs,
        Long idDetailAvj,
        String typeAbonnement
    ) {
        public static AvjDevisDto from(AvjDevis d) {
            return new AvjDevisDto(
                d.getIdProposition(),
                d.getNProposition(),
                d.getCapital(),
                d.getMtPrime(),
                d.getPrimeTot(),
                d.getDatDebut(),
                d.getDatFin(),
                d.getDatMaj(),
                d.getDateCreation(),
                d.getEtat(),
                d.getDestination(),
                d.getNPolice(),
                d.getIdClient(),
                d.getIdPack(),
                d.getIdUtilisateurs(),
                d.getIdDetailAvj(),
                d.getTypeAbonnement()
            );
        }
    }

    /** Miroir de l'entité {@link AvjContrat} (table ADHESION, TYPE_ABONNEMENT='AVJ') pour la sortie JSON. */
    public record AvjContratDto(
        Long idAdhesion,
        String nAdhesion,
        Long numProposition,
        BigDecimal capital,
        BigDecimal mtPrime,
        BigDecimal primeTot,
        LocalDate datDebut,
        LocalDate datFin,
        LocalDateTime datMaj,
        LocalDateTime dateCreation,
        String etat,
        String destination,
        String nPolice,
        Long idClient,
        Long idPack,
        Long idUtilisateurs,
        Long idDetailAvj,
        String typeAbonnement
    ) {
        public static AvjContratDto from(AvjContrat c) {
            return new AvjContratDto(
                c.getIdAdhesion(),
                c.getNAdhesion(),
                c.getNumProposition(),
                c.getCapital(),
                c.getMtPrime(),
                c.getPrimeTot(),
                c.getDatDebut(),
                c.getDatFin(),
                c.getDatMaj(),
                c.getDateCreation(),
                c.getEtat(),
                c.getDestination(),
                c.getNPolice(),
                c.getIdClient(),
                c.getIdPack(),
                c.getIdUtilisateurs(),
                c.getIdDetailAvj(),
                c.getTypeAbonnement()
            );
        }
    }

    /** Miroir de l'entité {@link AvjAdherent} (table ASSURE) pour la sortie JSON. */
    public record AvjAdherentDto(
        Long idAdherent,
        String nomAdherent,
        String prenomAdherent,
        String identifiant,
        String matricule,
        LocalDate datNaiss,
        LocalDateTime dateCreation,
        String tel,
        String typeDoc,
        String sexe,
        String adresse,
        String codePostal,
        String localite,
        String gouver,
        String numAdr,
        Long idAdhesion,
        Long idProposition,
        Long idClient,
        Long profession,
        Long typeVoie
    ) {
        public static AvjAdherentDto from(AvjAdherent a) {
            return new AvjAdherentDto(
                a.getIdAdherent(),
                a.getNomAdherent(),
                a.getPrenomAdherent(),
                a.getIdentifiant(),
                a.getMatricule(),
                a.getDatNaiss(),
                a.getDateCreation(),
                a.getTel(),
                a.getTypeDoc(),
                a.getSexe(),
                a.getAdresse(),
                a.getCodePostal(),
                a.getLocalite(),
                a.getGouver(),
                a.getNumAdr(),
                a.getIdAdhesion(),
                a.getIdProposition(),
                a.getIdClient(),
                a.getProfession(),
                a.getTypeVoie()
            );
        }
    }

    /** Miroir de l'entité {@link DetailAvj} (table DETAIL_AVJ) pour la sortie JSON. */
    public record DetailAvjDto(
        Long idDetailAvj,
        String area,
        BigDecimal furniturePrice,
        Integer nbrPieceLess,
        Integer nbrPieceMore,
        String typeContrat,
        String duree,
        BigDecimal valeurSolaire,
        BigDecimal valeurMultimedia,
        BigDecimal rachIn,
        String residence,
        Long idRiskAvj,
        Long idQualite
    ) {
        public static DetailAvjDto from(DetailAvj d) {
            return new DetailAvjDto(
                d.getIdDetailAvj(),
                d.getArea(),
                d.getFurniturePrice(),
                d.getNbrPieceLess(),
                d.getNbrPieceMore(),
                d.getTypeContrat(),
                d.getDuree(),
                d.getValeurSolaire(),
                d.getValeurMultimedia(),
                d.getRachIn(),
                d.getResidence(),
                d.getIdRiskAvj(),
                d.getIdQualite()
            );
        }
    }

    /** Miroir de l'entité {@link GarantieAvj} (table GARANTIE_AVJ) pour la sortie JSON. */
    public record GarantieAvjDto(
        Long idGarantieAvj,
        String codGar,
        String libelle,
        BigDecimal plafond,
        BigDecimal franchise,
        String typeGarantie,
        BigDecimal tauxCotisation,
        BigDecimal capital,
        Integer ordre,
        String actif
    ) {
        public static GarantieAvjDto from(GarantieAvj g) {
            return new GarantieAvjDto(
                g.getIdGarantieAvj(),
                g.getCodGar(),
                g.getLibelle(),
                g.getPlafond(),
                g.getFranchise(),
                g.getTypeGarantie(),
                g.getTauxCotisation(),
                g.getCapital(),
                g.getOrdre(),
                g.getActif()
            );
        }
    }

    /** Miroir de l'entité {@link ParamGarantieAvj} (table PARAM_GARANTIE_AVJ) pour la sortie JSON. */
    public record ParamGarantieAvjDto(
        Long idParamGarantieAvj,
        String codGar,
        Long idQualite,
        Long idRiskAvj,
        BigDecimal taux,
        BigDecimal plafond,
        BigDecimal franchise,
        BigDecimal capital,
        String actif
    ) {
        public static ParamGarantieAvjDto from(ParamGarantieAvj p) {
            return new ParamGarantieAvjDto(
                p.getIdParamGarantieAvj(),
                p.getCodGar(),
                p.getIdQualite(),
                p.getIdRiskAvj(),
                p.getTaux(),
                p.getPlafond(),
                p.getFranchise(),
                p.getCapital(),
                p.getActif()
            );
        }
    }

    /** Miroir de l'entité {@link DetailsEvGarantieAvj} (table DETAILS_EV_GARANTIE_AVJ) pour la sortie JSON. */
    public record DetailsEvGarantieAvjDto(
        Long idDetailsEvGarantieAvj,
        String codGar,
        Long idQualite,
        Long idRiskAvj,
        String typeEv,
        BigDecimal taux,
        BigDecimal plafond,
        BigDecimal franchise,
        BigDecimal capital,
        String actif
    ) {
        public static DetailsEvGarantieAvjDto from(DetailsEvGarantieAvj d) {
            return new DetailsEvGarantieAvjDto(
                d.getIdDetailsEvGarantieAvj(),
                d.getCodGar(),
                d.getIdQualite(),
                d.getIdRiskAvj(),
                d.getTypeEv(),
                d.getTaux(),
                d.getPlafond(),
                d.getFranchise(),
                d.getCapital(),
                d.getActif()
            );
        }
    }

    /** Miroir de l'entité {@link TauxgarAvj} (table TAUXGAR_AVJ) pour la sortie JSON. */
    public record TauxgarAvjDto(
        Long idTauxgarAvj,
        String codGar,
        Long idQualite,
        Long idRiskAvj,
        BigDecimal taux,
        String actif
    ) {
        public static TauxgarAvjDto from(TauxgarAvj t) {
            return new TauxgarAvjDto(
                t.getIdTauxgarAvj(),
                t.getCodGar(),
                t.getIdQualite(),
                t.getIdRiskAvj(),
                t.getTaux(),
                t.getActif()
            );
        }
    }

    /** Miroir de l'entité {@link TarifAvj} (table TARIF_AVJ) pour la sortie JSON. */
    public record TarifAvjDto(
        Long idTarifAvj,
        String codTarif,
        String libelle,
        BigDecimal taux,
        BigDecimal frais,
        String actif
    ) {
        public static TarifAvjDto from(TarifAvj t) {
            return new TarifAvjDto(
                t.getIdTarifAvj(),
                t.getCodTarif(),
                t.getLibelle(),
                t.getTaux(),
                t.getFrais(),
                t.getActif()
            );
        }
    }

    /** Page devis AVJ (PROPOSITION). */
    public record AvjDevisPage(
        List<AvjDevisDto> devis,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Page contrats AVJ (ADHESION). */
    public record AvjContratPage(
        List<AvjContratDto> contrats,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Page adhérents AVJ (ASSURE). */
    public record AvjAdherentPage(
        List<AvjAdherentDto> adherents,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Requête de création d'un devis AVJ (POST /devis) — champs legacy PROPOSITION. */
    public record AvjDevisCreateRequest(
        String nProposition,
        BigDecimal capital,
        BigDecimal mtPrime,
        BigDecimal primeTot,
        LocalDate datDebut,
        LocalDate datFin,
        String etat,
        String destination,
        String nPolice,
        Long idClient,
        Long idPack,
        Long idUtilisateurs,
        Long idDetailAvj
    ) {}

    /** Requête de création d'un contrat AVJ (POST /contrat) — champs legacy ADHESION. */
    public record AvjContratCreateRequest(
        String nAdhesion,
        Long numProposition,
        BigDecimal capital,
        BigDecimal mtPrime,
        BigDecimal primeTot,
        LocalDate datDebut,
        LocalDate datFin,
        String etat,
        String destination,
        String nPolice,
        Long idClient,
        Long idPack,
        Long idUtilisateurs,
        Long idDetailAvj
    ) {}

    /** Requête de création d'un adhérent AVJ (POST /adherent) — champs legacy ASSURE. */
    public record AvjAdherentCreateRequest(
        String nomAdherent,
        String prenomAdherent,
        String identifiant,
        String matricule,
        LocalDate datNaiss,
        String tel,
        String typeDoc,
        String sexe,
        String adresse,
        String codePostal,
        String localite,
        String gouver,
        String numAdr,
        Long idAdhesion,
        Long idProposition,
        Long idClient,
        Long profession,
        Long typeVoie
    ) {}
}