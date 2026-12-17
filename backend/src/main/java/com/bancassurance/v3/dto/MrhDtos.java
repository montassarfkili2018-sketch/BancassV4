package com.bancassurance.v3.dto;

import com.bancassurance.v3.entity.MrhContrat;
import com.bancassurance.v3.entity.MrhDevis;
import com.bancassurance.v3.entity.MrhGarantie;
import com.bancassurance.v3.entity.TarifMrh;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTOs du module Multirisque Habitation (MRH).
 *
 * <p>Les montants sont typés {@link BigDecimal} (précision 15, échelle 3),
 * les dates restent des chaînes {@code YYYY-MM-DD} fidèles au sch�ma legacy V3.
 * Structure miroir de {@link com.bancassurance.v3.dto.AvDtos}.
 */
public final class MrhDtos {

    private MrhDtos() {}

    /** Miroir de l'entit� {@link MrhDevis} pour la sortie JSON. */
    public record MrhDevisDto(
        Long sourceId,
        String numeroDevis,
        String legacyNumero,
        Long clientId,
        String localisation,
        BigDecimal valeurBatie,
        BigDecimal valeurBiens,
        Integer dureeContratMois,
        String dateEffet,
        String dateEcheance,
        String ribBancaire,
        BigDecimal primeNette,
        BigDecimal taxes,
        BigDecimal fraisDossier,
        BigDecimal primeTtc,
        String detailsJson,
        String statut,
        Long agenceId,
        Long societeId,
        String produitCode,
        Long creeParUserId,
        String createdAt,
        String updatedAt,
        Long sourceAgenceId,
        Long sourceSocieteId,
        String sourceSocieteCode,
        Long sourceProduitId,
        String sourceProduitLibelle,
        Long sourceClientId,
        String etatSource,
        String observation
    ) {
        public static MrhDevisDto from(MrhDevis d) {
            return new MrhDevisDto(
                d.getSourceId(),
                d.getNumeroDevis(),
                d.getLegacyNumero(),
                d.getClientId(),
                d.getLocalisation(),
                d.getValeurBatie(),
                d.getValeurBiens(),
                d.getDureeContratMois(),
                d.getDateEffet(),
                d.getDateEcheance(),
                d.getRibBancaire(),
                d.getPrimeNette(),
                d.getTaxes(),
                d.getFraisDossier(),
                d.getPrimeTtc(),
                d.getDetailsJson(),
                d.getStatut(),
                d.getAgenceId(),
                d.getSocieteId(),
                d.getProduitCode(),
                d.getCreeParUserId(),
                d.getCreatedAt(),
                d.getUpdatedAt(),
                d.getSourceAgenceId(),
                d.getSourceSocieteId(),
                d.getSourceSocieteCode(),
                d.getSourceProduitId(),
                d.getSourceProduitLibelle(),
                d.getSourceClientId(),
                d.getEtatSource(),
                d.getObservation()
            );
        }
    }

    /** Miroir de l'entit� {@link MrhContrat} pour la sortie JSON. */
    public record MrhContratDto(
        Long sourceId,
        String numeroPolice,
        Long devisSourceId,
        Long clientId,
        String localisation,
        BigDecimal valeurBatie,
        BigDecimal valeurBiens,
        Integer dureeContratMois,
        String dateEffet,
        String dateEcheance,
        String ribBancaire,
        BigDecimal primeNette,
        BigDecimal taxes,
        BigDecimal fraisDossier,
        BigDecimal primeTtc,
        BigDecimal montantEncaisse,
        String statut,
        String detailsJson,
        Long agenceId,
        Long societeId,
        String produitCode,
        Long creeParUserId,
        String createdAt,
        String updatedAt,
        Long sourceAgenceId,
        Long sourceSocieteId,
        String sourceSocieteCode,
        Long sourceProduitId,
        String sourceProduitLibelle,
        Long sourceClientId,
        String etatSource,
        String observation
    ) {
        public static MrhContratDto from(MrhContrat c) {
            return new MrhContratDto(
                c.getSourceId(),
                c.getNumeroPolice(),
                c.getDevisSourceId(),
                c.getClientId(),
                c.getLocalisation(),
                c.getValeurBatie(),
                c.getValeurBiens(),
                c.getDureeContratMois(),
                c.getDateEffet(),
                c.getDateEcheance(),
                c.getRibBancaire(),
                c.getPrimeNette(),
                c.getTaxes(),
                c.getFraisDossier(),
                c.getPrimeTtc(),
                c.getMontantEncaisse(),
                c.getStatut(),
                c.getDetailsJson(),
                c.getAgenceId(),
                c.getSocieteId(),
                c.getProduitCode(),
                c.getCreeParUserId(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                c.getSourceAgenceId(),
                c.getSourceSocieteId(),
                c.getSourceSocieteCode(),
                c.getSourceProduitId(),
                c.getSourceProduitLibelle(),
                c.getSourceClientId(),
                c.getEtatSource(),
                c.getObservation()
            );
        }
    }

    /** Miroir de l'entit� {@link MrhGarantie} pour la sortie JSON. */
    public record MrhGarantieDto(
        Long id,
        Long devisId,
        Long contratId,
        String codeGarantie,
        String libelle,
        Long plafondMillimes,
        Long franchiseMillimes,
        String createdAt
    ) {
        public static MrhGarantieDto from(MrhGarantie g) {
            return new MrhGarantieDto(
                g.getId(),
                g.getDevisId(),
                g.getContratId(),
                g.getCodeGarantie(),
                g.getLibelle(),
                g.getPlafondMillimes(),
                g.getFranchiseMillimes(),
                g.getCreatedAt()
            );
        }
    }

    /** Miroir de l'entit� {@link TarifMrh} pour la sortie JSON. */
    public record TarifMrhDto(
        Long idTarifMrh,
        String packCode,
        String libelle,
        Boolean optionIncendie,
        Boolean optionVol,
        Boolean optionDegatEau,
        Boolean optionBrisGlace,
        Boolean optionAssistance,
        BigDecimal prixPiece,
        BigDecimal majorInhab,
        BigDecimal prmAssh,
        BigDecimal prmScolaire,
        BigDecimal redAppartement,
        BigDecimal coefNonOccupant,
        BigDecimal coefEtudiant,
        BigDecimal valeurBatieMin,
        BigDecimal valeurBatieMax,
        BigDecimal valeurBiensMin,
        BigDecimal valeurBiensMax,
        Integer surfaceMin,
        Integer surfaceMax,
        Integer dureeMinMois,
        Integer dureeMaxMois,
        Boolean actif,
        String createdAt,
        String updatedAt
    ) {
        public static TarifMrhDto from(TarifMrh t) {
            return new TarifMrhDto(
                t.getIdTarifMrh(),
                t.getPackCode(),
                t.getLibelle(),
                t.getOptionIncendie(),
                t.getOptionVol(),
                t.getOptionDegatEau(),
                t.getOptionBrisGlace(),
                t.getOptionAssistance(),
                t.getPrixPiece(),
                t.getMajorInhab(),
                t.getPrmAssh(),
                t.getPrmScolaire(),
                t.getRedAppartement(),
                t.getCoefNonOccupant(),
                t.getCoefEtudiant(),
                t.getValeurBatieMin(),
                t.getValeurBatieMax(),
                t.getValeurBiensMin(),
                t.getValeurBiensMax(),
                t.getSurfaceMin(),
                t.getSurfaceMax(),
                t.getDureeMinMois(),
                t.getDureeMaxMois(),
                t.getActif(),
                t.getCreatedAt(),
                t.getUpdatedAt()
            );
        }
    }

    /** Page devis MRH : même forme que le backend Node ({@code DevisMrhPage}). */
    public record MrhDevisPage(
        List<MrhDevisDto> devis,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Page contrats MRH : même forme que le backend Node ({@code ContratMrhPage}). */
    public record MrhContratPage(
        List<MrhContratDto> contrats,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Requête de création d'un devis MRH ({@code POST /devis}). */
    public record MrhDevisCreateRequest(
        Long clientId,
        String localisation,
        BigDecimal valeurBatie,
        BigDecimal valeurBiens,
        Integer dureeContratMois,
        String dateEffet,
        String dateEcheance,
        String ribBancaire,
        String packCode,
        Boolean assh,
        Boolean sv,
        Boolean rcg,
        Boolean jp,
        Boolean scolaire,
        Boolean objM,
        Boolean pansol,
        BigDecimal valmultim,
        BigDecimal valPansol
    ) {}

    /** Requête de création d'un contrat MRH ({@code POST /contrat}). */
    public record MrhContratCreateRequest(
        Long devisSourceId,
        String numeroContrat,
        String statut,
        BigDecimal primeNette,
        BigDecimal taxes,
        BigDecimal fraisDossier,
        BigDecimal primeTtc,
        BigDecimal montantEncaisse,
        String detailsJson,
        Long sourceClientId,
        Long clientId,
        Long sourceAgenceId,
        Long agenceId,
        Long sourceSocieteId,
        String sourceSocieteCode,
        Long societeId,
        Long sourceProduitId,
        String sourceProduitLibelle,
        String produitCode
    ) {}
}
