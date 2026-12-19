package com.bancassurance.v3.dto;

import com.bancassurance.v3.entity.DevisAssistanceVoyage;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO de sortie Assistance Voyage (contrat JSON identique au backend Node
 * {@code /api/v1/assistance-voyage}).
 *
 * <p>Les montants TEXT de SQLite sont convertis en {@link BigDecimal} ici
 * (équivalent du {@code Number(...)} côté Node). Les dates restent des
 * chaînes {@code YYYY-MM-DD} fidèles au format stocké.
 */
public final class AvDtos {

    private AvDtos() {}

    /** Miroir de {@code AvDevisRow} (Node) / {@code DevisAssistanceVoyage} (frontend). */
    public record AvDevisDto(
        Long id,
        String numeroPolice,
        String typePiece,
        String identifiant,
        String nomClient,
        String prenomClient,
        String passeport,
        String dateNaissance,
        String sexe,
        String profil,
        String paysDestination,
        String formule,
        String dateDepart,
        String dateRetour,
        Integer dureeJours,
        BigDecimal capitalAssurance,
        BigDecimal primeTotale,
        String etatSource,
        String observation,
        String zoneCouverture,
        Integer nombrePersonnes,
        String personneAPrevenir,
        String telephone,
        Long sourceAgenceId,
        Long agenceId,
        Long sourceSocieteId,
        String sourceSocieteCode,
        Long societeId,
        Long sourceProduitId,
        String sourceProduitLibelle,
        String produitCode,
        Long sourceClientId,
        Long clientId,
        String createdAt,
        String updatedAt
    ) {
        public static AvDevisDto from(DevisAssistanceVoyage d) {
            return new AvDevisDto(
                d.getSourceId(),
                d.getNumeroPolice(),
                d.getTypePiece(),
                d.getIdentifiant(),
                d.getNomClient(),
                d.getPrenomClient(),
                d.getPasseport(),
                d.getDateNaissance(),
                d.getSexe(),
                d.getProfil(),
                d.getPaysDestination(),
                d.getFormule(),
                d.getDateDepart(),
                d.getDateRetour(),
                d.getDureeJours(),
                toDecimal(d.getCapitalAssistance()),
                toDecimal(d.getPrimeTotale()),
                d.getEtatSource(),
                d.getObservation(),
                d.getZoneCouverture(),
                d.getNombrePersonnes(),
                d.getPersonneAPrevenir(),
                d.getTelephone(),
                d.getSourceAgenceId(),
                d.getAgenceId(),
                d.getSourceSocieteId(),
                d.getSourceSocieteCode(),
                d.getSocieteId(),
                d.getSourceProduitId(),
                d.getSourceProduitLibelle(),
                d.getProduitCode(),
                d.getSourceClientId(),
                d.getClientId(),
                d.getCreatedAt(),
                d.getUpdatedAt()
            );
        }
    }

    /**
     * Miroir de {@code AvContratRow} (Node). {@code dureeJours} et
     * {@code capitalAssurance} proviennent du LEFT JOIN devis
     * (null si le contrat n'est pas relié à un devis).
     */
    public record AvContratDto(
        Long id,
        String numeroPolice,
        Long devisSourceId,
        String numeroContrat,
        String dateSouscription,
        String dateDepart,
        String dateRetour,
        Integer dureeJours,
        BigDecimal capitalAssurance,
        BigDecimal primeTotale,
        String zoneCouverture,
        Integer nombrePersonnes,
        String personneAPrevenir,
        String telephone,
        Long sourceClientId,
        Long clientId,
        String etatSource,
        String observation,
        Long sourceAgenceId,
        Long agenceId,
        Long sourceSocieteId,
        String sourceSocieteCode,
        Long societeId,
        Long sourceProduitId,
        String sourceProduitLibelle,
        String produitCode,
        String createdAt,
        String updatedAt
    ) {
        /** Constructeur direct depuis {@link AvContratNativeProjection} (LEFT JOIN). */
        public static AvContratDto from(AvContratNativeProjection p) {
            return new AvContratDto(
                toLong(p.sourceId()),
                p.numeroPolice(),
                toLong(p.devisSourceId()),
                p.numeroContrat(),
                p.dateSouscription(),
                p.dateDepart(),
                p.dateRetour(),
                p.dureeJointe() != null ? p.dureeJointe().intValue() : null,
                toDecimal(p.capitalJoint()),
                toDecimal(p.primeTotale()),
                p.zoneCouverture(),
                p.nombrePersonnes() != null ? p.nombrePersonnes().intValue() : null,
                p.personneAPrevenir(),
                p.telephone(),
                toLong(p.sourceClientId()),
                toLong(p.clientId()),
                p.etatSource(),
                p.observation(),
                toLong(p.sourceAgenceId()),
                toLong(p.agenceId()),
                toLong(p.sourceSocieteId()),
                p.sourceSocieteCode(),
                toLong(p.societeId()),
                toLong(p.sourceProduitId()),
                p.sourceProduitLibelle(),
                p.produitCode(),
                p.createdAt(),
                p.updatedAt()
            );
        }
    }

    /** Page devis : même forme que le backend Node ({@code DevisAssistanceVoyagePage}). */
    public record AvDevisPage(
        List<AvDevisDto> devis,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /** Page contrats : même forme que le backend Node ({@code ContratAssistanceVoyagePage}). */
    public record AvContratPage(
        List<AvContratDto> contrats,
        long totalItems,
        int page,
        int pageSize,
        int totalPages
    ) {}

    /**
     * Projection native pour {@code ContratAssistanceVoyageRepository.rechercherAvecDevis}
     * (entité contrat + duree_jointe + capital_joint via LEFT JOIN devis).
     * Le constructeur reçoit les colonnes dans l'ordre exact de la requête SELECT.
     * <p>
     * Les types reflètent ce que renvoie réellement le driver JDBC (profils
     * {@code h2} en mode Oracle et {@code oracle}) : les colonnes {@code NUMBER}
     * (IDs, {@code nombre_voyageurs}, {@code nombre_personnes}, {@code duree_jours})
     * reviennent en {@link BigDecimal} — jamais Long/Integer — et les colonnes
     * {@code VARCHAR2} (dont {@code prime_totale} et {@code capital_assistance})
     * en {@link String}. Les conversions BigDecimal→Long / BigDecimal→Integer /
     * String→BigDecimal se font dans {@link AvContratDto#from(AvContratNativeProjection)}.
     */
    public record AvContratNativeProjection(
        BigDecimal sourceId,
        String numeroPolice,
        BigDecimal devisSourceId,
        String numeroContrat,
        String dateSouscription,
        String dateDepart,
        String dateRetour,
        String primeTotale,
        BigDecimal sourceClientId,
        BigDecimal clientId,
        String etatSource,
        String observation,
        BigDecimal sourceAgenceId,
        BigDecimal agenceId,
        BigDecimal sourceSocieteId,
        String sourceSocieteCode,
        BigDecimal societeId,
        BigDecimal sourceProduitId,
        String sourceProduitLibelle,
        String produitCode,
        String createdAt,
        String updatedAt,
        String typeVoyage,
        String paysDestinationCodes,
        BigDecimal nombreVoyageurs,
        String zoneCouverture,
        BigDecimal nombrePersonnes,
        String personneAPrevenir,
        String telephone,
        BigDecimal dureeJointe,
        String capitalJoint
    ) {}

    /** Conversion TEXT → nombre (null si absent ou non numérique). */
    static BigDecimal toDecimal(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return new BigDecimal(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** Conversion nombre JDBC (BigDecimal, colonnes NUMBER) → Long (null si absent). */
    static Long toLong(BigDecimal value) {
        return value != null ? value.longValue() : null;
    }

    /** Requête de tarification d'un devis Assistance Voyage ({@code POST /devis/tarifier}). */
    public record AvTarifRequest(
        String dateNaissance,   // YYYY-MM-DD
        Integer dureeJours,
        String formule,
        Integer nombrePersonnes // défaut 1 si absent (règle D-06)
    ) {}

    /** Requête de création d'un devis Assistance Voyage ({@code POST /devis}). */
    public record AvDevisCreateRequest(
        String numeroPolice,
        String typePiece,
        String identifiant,
        String nomClient,
        String prenomClient,
        String passeport,
        String dateNaissance,
        String sexe,
        String profil,
        String paysDestination,
        String formule,
        String dateDepart,
        String dateRetour,
        Integer dureeJours,
        String capitalAssistance,
        String primeTotale,
        String etatSource,
        String observation,
        Long sourceAgenceId,
        Long agenceId,
        Long sourceSocieteId,
        String sourceSocieteCode,
        Long societeId,
        Long sourceProduitId,
        String sourceProduitLibelle,
        String produitCode,
        Long sourceClientId,
        Long clientId,
        String typeVoyage,
        String paysDestinationCodes,
        Integer nombreVoyageurs,
        String zoneCouverture,
        Integer nombrePersonnes,
        String personneAPrevenir,
        String telephone
    ) {}

    /** Requête de création d'un contrat Assistance Voyage ({@code POST /contrat}). */
    public record AvContratCreateRequest(
        Long devisSourceId,
        String numeroContrat,
        String dateSouscription,
        String dateDepart,
        String dateRetour,
        String primeTotale,
        Long sourceClientId,
        Long clientId,
        String etatSource,
        String observation,
        Long sourceAgenceId,
        Long agenceId,
        Long sourceSocieteId,
        String sourceSocieteCode,
        Long societeId,
        Long sourceProduitId,
        String sourceProduitLibelle,
        String produitCode,
        String typeVoyage,
        String paysDestinationCodes,
        Integer nombreVoyageurs,
        String zoneCouverture,
        Integer nombrePersonnes,
        String personneAPrevenir,
        String telephone
    ) {}

    /** Requête de changement de statut d'un contrat Assistance Voyage ({@code PUT /contrat/{id}/status}). */
    public record AvStatutRequest(
        @NotBlank @Pattern(regexp = "VALIDE|REJETE") String statutValidation,
        String commentaire
    ) {}
}
