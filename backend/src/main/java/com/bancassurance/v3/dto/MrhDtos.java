package com.bancassurance.v3.dto;

import com.bancassurance.v3.entity.MrhContrat;
import com.bancassurance.v3.entity.MrhDevis;
import com.bancassurance.v3.entity.MrhGarantie;
import com.bancassurance.v3.entity.TarifMrh;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTOs du module Multirisque Habitation (MRH) — Legacy-First.
 * Mappés sur les tables legacy PROPOSITION, ADHESION, GARANTIE_MRH, TARIF_MRH.
 * Pas de source_*, pas d'etat_source, pas d'observation (supprimés).
 * Montants en BigDecimal (précision legacy), dates en LocalDate/LocalDateTime.
 */
public final class MrhDtos {

    private MrhDtos() {}

    /** Miroir de l'entité {@link MrhDevis} (table PROPOSITION) pour la sortie JSON. */
    public record MrhDevisDto(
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
        Long idDetailMrh,
        String typeAbonnement
    ) {
        public static MrhDevisDto from(MrhDevis d) {
            return new MrhDevisDto(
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
                d.getIdDetailMrh(),
                d.getTypeAbonnement()
            );
        }
    }

    /** Miroir de l'entité {@link MrhContrat} (table ADHESION) pour la sortie JSON. */
    public record MrhContratDto(
        Long idAdhesion,
        String nAdhesion,
        String numProposition,
        BigDecimal mtPrime,
        BigDecimal primeTot,
        LocalDate datDebut,
        LocalDate datFin,
        String etat,
        String nPolice,
        Long idClient,
        Long idPack,
        Long idUtilisateurs,
        LocalDateTime dateCreation,
        LocalDateTime datMaj
    ) {
        public static MrhContratDto from(MrhContrat c) {
            return new MrhContratDto(
                c.getIdAdhesion(),
                c.getNAdhesion(),
                c.getNumProposition(),
                c.getMtPrime(),
                c.getPrimeTot(),
                c.getDatDebut(),
                c.getDatFin(),
                c.getEtat(),
                c.getNPolice(),
                c.getIdClient(),
                c.getIdPack(),
                c.getIdUtilisateurs(),
                c.getDateCreation(),
                c.getDatMaj()
            );
        }
    }

    /** Miroir de l'entité {@link MrhGarantie} (table GARANTIE_MRH) pour la sortie JSON. */
    public record MrhGarantieDto(
        Long idGarMrh,
        String codGar,
        BigDecimal prmGar,
        Long idAdhesion,
        Long idProposition
    ) {
        public static MrhGarantieDto from(MrhGarantie g) {
            return new MrhGarantieDto(
                g.getIdGarMrh(),
                g.getCodGar(),
                g.getPrmGar(),
                g.getIdAdhesion(),
                g.getIdProposition()
            );
        }
    }

    /** Miroir de l'entité {@link TarifMrh} (table TARIF_MRH) pour la sortie JSON. */
    public record TarifMrhDto(
        Long idTarifMrh,
        BigDecimal majorInhab,
        BigDecimal prixPiece,
        BigDecimal prmAssh,
        BigDecimal prmScolaire,
        BigDecimal redAppartement
    ) {
        public static TarifMrhDto from(TarifMrh t) {
            return new TarifMrhDto(
                t.getIdTarifMrh(),
                t.getMajorInhab(),
                t.getPrixPiece(),
                t.getPrmAssh(),
                t.getPrmScolaire(),
                t.getRedAppartement()
            );
        }
    }

    /** Page devis MRH (PROPOSITION). */
    public record MrhDevisPage(
        List<MrhDevisDto> devis,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Page contrats MRH (ADHESION). */
    public record MrhContratPage(
        List<MrhContratDto> contrats,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Requête de création d'un devis MRH (POST /devis) — champs legacy PROPOSITION. */
    public record MrhDevisCreateRequest(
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
        Long idDetailMrh,
        String typeAbonnement
    ) {}

    /** Requête de création d'un contrat MRH (POST /contrat) — champs legacy ADHESION. */
    public record MrhContratCreateRequest(
        String nAdhesion,
        String numProposition,
        BigDecimal mtPrime,
        BigDecimal primeTot,
        LocalDate datDebut,
        LocalDate datFin,
        String etat,
        String nPolice,
        Long idClient,
        Long idPack,
        Long idUtilisateurs
    ) {}
}