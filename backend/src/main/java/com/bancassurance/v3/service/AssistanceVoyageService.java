package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.EncaissementDtos.EncaissementDto;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementRequest;
import com.bancassurance.v3.dto.AvDtos.AvContratDto;
import com.bancassurance.v3.dto.AvDtos.AvContratCreateRequest;
import com.bancassurance.v3.dto.AvDtos.AvContratPage;
import com.bancassurance.v3.dto.AvDtos.AvContratNativeProjection;
import com.bancassurance.v3.dto.AvDtos.AvDevisDto;
import com.bancassurance.v3.dto.AvDtos.AvDevisCreateRequest;
import com.bancassurance.v3.dto.AvDtos.AvDevisPage;
import com.bancassurance.v3.dto.AvDtos.AvTarifRequest;
import com.bancassurance.v3.entity.ContratAssistanceVoyage;
import com.bancassurance.v3.entity.DevisAssistanceVoyage;
import com.bancassurance.v3.entity.Encaissement;

import java.math.BigDecimal;
import com.bancassurance.v3.exception.DevisDejaConvertiException;
import com.bancassurance.v3.exception.DevisNotFoundException;
import com.bancassurance.v3.repository.ContratAssistanceVoyageRepository;
import com.bancassurance.v3.repository.DevisAssistanceVoyageRepository;
import com.bancassurance.v3.repository.EncaissementRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Service canonique Assistance Voyage (écritures) — profils {@code oracle} et {@code h2}.
 *
 * <p>Regroupe les 4 opérations d'écriture du module AV :
 * <ul>
 *   <li>{@link #creerDevis} — création de devis (numérotation {@code DEV-AV-<id>}, règle D-01) ;</li>
 *   <li>{@link #tariferDevis} — calcul de prime via {@link AvTarifService} (règle R-06) ;</li>
 *   <li>{@link #creerContrat} — création de contrat (numérotation {@code POL-AV-<id>});</li>
 *   <li>{@link #creerContratFromDevis} — conversion devis → contrat (anti-double conversion).</li>
 * </ul>
 *
 * <p>Chaque opération appelle {@link AuditService#enregistrer} (règle R-11).
 * Le scoping agence réutilise {@link AssistanceVoyageV1Service#agenceEffective}.
 *
 * <p>L'adhérent par défaut (règle D-05 : {@code nombrePersonnes} == 1 ⇒ adhérent unique)
 * est géré côté service : si {@code nombrePersonnes} est null ou 1, le devis est
 * considéré comme unitaire (adhérent = souscripteur). La persistance effective de
 * l'adhérent relève du repository {@link AdherentAssistanceVoyageRepository}
 * (profil {@code sqlite} uniquement, hors périmètre H2/Oracle de ce service).
 */
@Service
@Transactional
public class AssistanceVoyageService {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private final DevisAssistanceVoyageRepository devisRepository;
    private final ContratAssistanceVoyageRepository contratRepository;
    private final EncaissementRepository encaissementRepository;
    private final AvTarifService tarifService;
    private final AuditService auditService;

    public AssistanceVoyageService(
        DevisAssistanceVoyageRepository devisRepository,
        ContratAssistanceVoyageRepository contratRepository,
        EncaissementRepository encaissementRepository,
        AvTarifService tarifService,
        AuditService auditService
    ) {
        this.devisRepository = devisRepository;
        this.contratRepository = contratRepository;
        this.encaissementRepository = encaissementRepository;
        this.tarifService = tarifService;
        this.auditService = auditService;
    }

    // ------------------------------------------------------------------ DEVIS

    /** Crée un devis Assistance Voyage (numérotation DEV-AV-<id>, règle D-01). */
    @Transactional
    public AvDevisDto creerDevis(AvDevisCreateRequest request, UserPrincipal user) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de création de devis obligatoire.");
        }
        if (request.numeroPolice() != null && devisRepository.existsByNumeroPolice(request.numeroPolice())) {
            throw new IllegalStateException("Un devis avec ce numéro de police existe déjà : " + request.numeroPolice());
        }

        Long sourceId = devisRepository.prochainSourceId();
        String now = LocalDateTime.now().format(FMT);

        DevisAssistanceVoyage devis = new DevisAssistanceVoyage();
        devis.setSourceId(sourceId);
        devis.setNumeroPolice(request.numeroPolice() != null ? request.numeroPolice() : "DEV-AV-" + sourceId);
        devis.setLegacyNumero(request.numeroPolice());
        devis.setTypePiece(request.typePiece());
        devis.setIdentifiant(request.identifiant());
        devis.setNomClient(request.nomClient());
        devis.setPrenomClient(request.prenomClient());
        devis.setPasseport(request.passeport());
        devis.setDateNaissance(request.dateNaissance());
        devis.setSexe(request.sexe());
        devis.setProfil(request.profil());
        devis.setPaysDestination(request.paysDestination());
        devis.setFormule(request.formule());
        devis.setDateDepart(request.dateDepart());
        devis.setDateRetour(request.dateRetour());
        devis.setDureeJours(request.dureeJours());
        devis.setCapitalAssistance(request.capitalAssistance());
        devis.setPrimeTotale(request.primeTotale());
        devis.setEtatSource(request.etatSource() != null ? request.etatSource() : "BROUILLON");
        devis.setObservation(request.observation());
        devis.setSourceAgenceId(request.sourceAgenceId());
        devis.setAgenceId(request.agenceId() != null ? request.agenceId() : (user != null ? user.agenceId() : null));
        devis.setSourceSocieteId(request.sourceSocieteId());
        devis.setSourceSocieteCode(request.sourceSocieteCode());
        devis.setSocieteId(request.societeId() != null ? request.societeId() : (user != null ? user.agenceId() : null));
        devis.setSourceProduitId(request.sourceProduitId());
        devis.setSourceProduitLibelle(request.sourceProduitLibelle());
        devis.setProduitCode(request.produitCode());
        devis.setSourceClientId(request.sourceClientId());
        devis.setClientId(request.clientId());
        devis.setCreatedAt(now);
        devis.setUpdatedAt(now);
        devis.setTypeVoyage(request.typeVoyage());
        devis.setPaysDestinationCodes(request.paysDestinationCodes());
        devis.setNombreVoyageurs(request.nombreVoyageurs());
        devis.setZoneCouverture(request.zoneCouverture());
        devis.setNombrePersonnes(request.nombrePersonnes() != null ? request.nombrePersonnes() : 1); // D-05
        devis.setPersonneAPrevenir(request.personneAPrevenir());
        devis.setTelephone(request.telephone());

        devisRepository.save(devis);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            devis.getAgenceId(),
            null,
            "ASSISTANCE_VOYAGE",
            "CREER_DEVIS",
            "DEVIS",
            devis.getNumeroPolice(),
            "sourceId=" + sourceId + ", nombrePersonnes=" + devis.getNombrePersonnes()
        );

        return AvDevisDto.from(devis);
    }

    /** Calcule la prime d'un devis (règle R-06 : 501 si aucune grille). */
    public java.math.BigDecimal tariferDevis(AvTarifRequest request, UserPrincipal user) {
        java.math.BigDecimal prime = tarifService.calculerPrime(request);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            user != null ? user.agenceId() : null,
            null,
            "ASSISTANCE_VOYAGE",
            "TARIFIER_DEVIS",
            "TARIF",
            request.formule() != null ? request.formule() : "?",
            "prime=" + prime + ", nombrePersonnes=" + (request.nombrePersonnes() != null ? request.nombrePersonnes() : 1)
        );

        return prime;
    }

    // --------------------------------------------------------------- CONTRATS

    /** Crée un contrat Assistance Voyage (numérotation POL-AV-<id>). */
    @Transactional
    public AvContratDto creerContrat(AvContratCreateRequest request, UserPrincipal user) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de création de contrat obligatoire.");
        }
        if (request.numeroContrat() != null && contratRepository.existsByNumeroContrat(request.numeroContrat())) {
            throw new IllegalStateException("Un contrat avec ce numéro existe déjà : " + request.numeroContrat());
        }

        Long sourceId = contratRepository.prochainSourceId();
        String now = LocalDateTime.now().format(FMT);

        ContratAssistanceVoyage contrat = new ContratAssistanceVoyage();
        contrat.setSourceId(sourceId);
        contrat.setNumeroContrat(request.numeroContrat() != null ? request.numeroContrat() : "POL-AV-" + sourceId);
        contrat.setNumeroPolice(null); // à renseigner depuis le devis si from-devis
        contrat.setDevisSourceId(request.devisSourceId());
        contrat.setDateSouscription(request.dateSouscription());
        contrat.setDateDepart(request.dateDepart());
        contrat.setDateRetour(request.dateRetour());
        contrat.setPrimeTotale(request.primeTotale());
        contrat.setSourceClientId(request.sourceClientId());
        contrat.setClientId(request.clientId());
        contrat.setEtatSource(request.etatSource() != null ? request.etatSource() : "BROUILLON");
        contrat.setObservation(request.observation());
        contrat.setSourceAgenceId(request.sourceAgenceId());
        contrat.setAgenceId(request.agenceId() != null ? request.agenceId() : (user != null ? user.agenceId() : null));
        contrat.setSourceSocieteId(request.sourceSocieteId());
        contrat.setSourceSocieteCode(request.sourceSocieteCode());
        contrat.setSocieteId(request.societeId() != null ? request.societeId() : (user != null ? user.agenceId() : null));
        contrat.setSourceProduitId(request.sourceProduitId());
        contrat.setSourceProduitLibelle(request.sourceProduitLibelle());
        contrat.setProduitCode(request.produitCode());
        contrat.setCreatedAt(now);
        contrat.setUpdatedAt(now);
        contrat.setTypeVoyage(request.typeVoyage());
        contrat.setPaysDestinationCodes(request.paysDestinationCodes());
        contrat.setNombreVoyageurs(request.nombreVoyageurs());
        contrat.setZoneCouverture(request.zoneCouverture());
        contrat.setNombrePersonnes(request.nombrePersonnes() != null ? request.nombrePersonnes() : 1); // D-05
        contrat.setPersonneAPrevenir(request.personneAPrevenir());
        contrat.setTelephone(request.telephone());

        contratRepository.save(contrat);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            contrat.getAgenceId(),
            null,
            "ASSISTANCE_VOYAGE",
            "CREER_CONTRAT",
            "CONTRAT",
            contrat.getNumeroContrat(),
            "sourceId=" + sourceId + ", devisSourceId=" + request.devisSourceId()
        );

        return toContratDto(contrat);
    }

    /**
     * Convertit un devis en contrat (anti-double conversion : 409 si déjà converti).
     * Le contrat hérite des données du devis (règle D-01 numérotation POL-AV-<id>).
     */
    @Transactional
    public AvContratDto creerContratFromDevis(Long devisSourceId, UserPrincipal user) {
        DevisAssistanceVoyage devis = devisRepository.findById(devisSourceId)
            .orElseThrow(() -> new DevisNotFoundException("Devis Assistance Voyage introuvable : id=" + devisSourceId));

        if (contratRepository.existsByDevisSourceId(devisSourceId)) {
            throw new DevisDejaConvertiException("Ce devis est déjà converti en contrat : id=" + devisSourceId);
        }

        AvContratCreateRequest request = new AvContratCreateRequest(
            devisSourceId,
            null, // numéro généré POL-AV-<id>
            devis.getDateDepart(), // date_souscription = date de départ par défaut
            devis.getDateDepart(),
            devis.getDateRetour(),
            devis.getPrimeTotale(),
            devis.getSourceClientId(),
            devis.getClientId(),
            devis.getEtatSource(),
            devis.getObservation(),
            devis.getSourceAgenceId(),
            devis.getAgenceId(),
            devis.getSourceSocieteId(),
            devis.getSourceSocieteCode(),
            devis.getSocieteId(),
            devis.getSourceProduitId(),
            devis.getSourceProduitLibelle(),
            devis.getProduitCode(),
            devis.getTypeVoyage(),
            devis.getPaysDestinationCodes(),
            devis.getNombreVoyageurs(),
            devis.getZoneCouverture(),
            devis.getNombrePersonnes(),
            devis.getPersonneAPrevenir(),
            devis.getTelephone()
        );

        AvContratDto contrat = creerContrat(request, user);

        // Lier le numéro de police du devis au contrat
        ContratAssistanceVoyage entite = contratRepository.findById(contrat.id())
            .orElseThrow(() -> new DevisNotFoundException("Contrat introuvable après création : id=" + contrat.id()));
        entite.setNumeroPolice(devis.getNumeroPolice());
        contratRepository.save(entite);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            devis.getAgenceId(),
            null,
            "ASSISTANCE_VOYAGE",
            "CONVERTIR_DEVIS_EN_CONTRAT",
            "CONTRAT",
            contrat.numeroContrat(),
            "devisSourceId=" + devisSourceId
        );

        return contrat;
    }

    // --------------------------------------------------------------- HELPERS

    private AvContratDto toContratDto(ContratAssistanceVoyage c) {
        return AvContratDto.from(
            new AvContratNativeProjection(
                c.getSourceId() != null ? BigDecimal.valueOf(c.getSourceId()) : null,
                c.getNumeroPolice(),
                c.getDevisSourceId() != null ? BigDecimal.valueOf(c.getDevisSourceId()) : null,
                c.getNumeroContrat(),
                c.getDateSouscription(),
                c.getDateDepart(),
                c.getDateRetour(),
                c.getPrimeTotale(),
                c.getSourceClientId() != null ? BigDecimal.valueOf(c.getSourceClientId()) : null,
                c.getClientId() != null ? BigDecimal.valueOf(c.getClientId()) : null,
                c.getEtatSource(),
                c.getObservation(),
                c.getSourceAgenceId() != null ? BigDecimal.valueOf(c.getSourceAgenceId()) : null,
                c.getAgenceId() != null ? BigDecimal.valueOf(c.getAgenceId()) : null,
                c.getSourceSocieteId() != null ? BigDecimal.valueOf(c.getSourceSocieteId()) : null,
                c.getSourceSocieteCode(),
                c.getSocieteId() != null ? BigDecimal.valueOf(c.getSocieteId()) : null,
                c.getSourceProduitId() != null ? BigDecimal.valueOf(c.getSourceProduitId()) : null,
                c.getSourceProduitLibelle(),
                c.getProduitCode(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                c.getTypeVoyage(),
                c.getPaysDestinationCodes(),
                c.getNombreVoyageurs() != null ? BigDecimal.valueOf(c.getNombreVoyageurs()) : null,
                c.getZoneCouverture(),
                c.getNombrePersonnes() != null ? BigDecimal.valueOf(c.getNombrePersonnes()) : null,
                c.getPersonneAPrevenir(),
                c.getTelephone(),
                null,
                null
            )
        );
    }

    // ------------------------------------------------------------ READ (scope agence + audit)

    /** Pagination devis (1-based, max 100), scopée agence. */
    @Transactional(readOnly = true)
    public AvDevisPage listerDevis(UserPrincipal user, int page, int size) {
        Long agenceId = AssistanceVoyageV1Service.agenceEffective(user, null);
        Page<DevisAssistanceVoyage> res = devisRepository.rechercher(
            agenceId,
            null, null, null, null,
            PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<AvDevisDto> dtos = res.getContent().stream().map(AvDevisDto::from).toList();
        return new AvDevisPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un devis (404 si absent). */
    @Transactional(readOnly = true)
    public AvDevisDto getDevis(Long id, UserPrincipal user) {
        DevisAssistanceVoyage devis = devisRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Devis Assistance Voyage introuvable."));
        return AvDevisDto.from(devis);
    }

    /** Pagination contrats (1-based, max 100), scopée agence, avec LEFT JOIN devis. */
    @Transactional(readOnly = true)
    public AvContratPage listerContrats(UserPrincipal user, int page, int size) {
        Long agenceId = AssistanceVoyageV1Service.agenceEffective(user, null);
        Page<AvContratNativeProjection> res = contratRepository.rechercherAvecDevis(
            agenceId,
            null, null,
            PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<AvContratDto> dtos = res.getContent().stream().map(AvContratDto::from).toList();
        return new AvContratPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un contrat (404 si absent). */
    @Transactional(readOnly = true)
    public AvContratDto getContrat(Long id, UserPrincipal user) {
        AvContratNativeProjection ligne = contratRepository.trouverAvecDevis(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contrat Assistance Voyage introuvable."));
        return AvContratDto.from(ligne);
    }

    /** Change le statut d'un contrat (audit). */
    @Transactional
    public AvContratDto changerStatutContrat(Long id, String statut, String commentaire, UserPrincipal user) {
        ContratAssistanceVoyage contrat = contratRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contrat Assistance Voyage introuvable."));

        String ancien = contrat.getEtatSource();
        contrat.setEtatSource(statut);
        contrat.setUpdatedAt(LocalDateTime.now().format(FMT));
        contratRepository.save(contrat);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            contrat.getAgenceId(),
            null,
            "ASSISTANCE_VOYAGE",
            "CHANGER_STATUT_CONTRAT",
            "CONTRAT",
            contrat.getNumeroContrat(),
            "ancien=" + ancien + ", nouveau=" + statut + (commentaire != null ? ", commentaire=" + commentaire : "")
        );

        return toContratDto(contrat);
    }

    // ------------------------------------------------------------ ENCAISSEMENTS

    /** Enregistre un encaissement Assistance Voyage. */
    @Transactional
    public EncaissementDto enregistrerEncaissement(EncaissementRequest request, UserPrincipal user) {
        // Vérifier que le contrat existe - contratId is String, use findByNumeroContrat
        ContratAssistanceVoyage contrat = contratRepository.findByNumeroContrat(request.contratId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contrat Assistance Voyage introuvable : id=" + request.contratId()));

        LocalDateTime now = LocalDateTime.now();

        Encaissement encaissement = new Encaissement();
        encaissement.setMontant(request.montant());
        encaissement.setTypeOperation(request.typeOperation());
        encaissement.setModePaiement(request.modePaiement());
        encaissement.setReferenceBancaire(request.referenceBancaire());
        encaissement.setDateValeur(request.dateValeur());
        encaissement.setStatut(request.statut());
        encaissement.setAgenceId(request.agenceId());
        encaissement.setOperateurId(user != null ? user.userId() : null);
        encaissement.setContratId(request.contratId());
        encaissement.setNumeroQuittance("QT-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"))); // Contrainte NOT NULL sur NUMERO_QUITTANCE
        encaissement.setCreatedAt(now);

        encaissementRepository.save(encaissement);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            contrat.getAgenceId(),
            null,
            "ASSISTANCE_VOYAGE",
            "ENREGISTRER_ENCAISSEMENT",
            "ENCAISSEMENT",
            encaissement.getNumeroQuittance(),
            "contratId=" + request.contratId() + ", montant=" + request.montant() + ", typeOperation=" + request.typeOperation()
        );

        return new EncaissementDto(
            encaissement.getId(),
            encaissement.getNumeroQuittance(),
            encaissement.getContratId(),
            encaissement.getTypeOperation(),
            encaissement.getModePaiement(),
            encaissement.getMontant(),
            encaissement.getReferenceBancaire(),
            encaissement.getDateValeur(),
            encaissement.getStatut(),
            encaissement.getAgenceId(),
            encaissement.getOperateurId()
        );
    }

    // ------------------------------------------------------------ IMPRESSION

    /** Génère le PDF du devis Assistance Voyage. */
    @Transactional(readOnly = true)
    public byte[] imprimerDevis(Long devisId, UserPrincipal user) {
        DevisAssistanceVoyage devis = devisRepository.findById(devisId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Devis Assistance Voyage introuvable : id=" + devisId));

        // TODO: R-08/P-01 - Implémenter la génération PDF réelle
        // Pour l'instant, retour d'un PDF factice avec métadonnées
        String pdfContent = "%PDF-1.4\n%Generated by BancassV4 Assistance Voyage\n%Devis ID: " + devisId + "\n%%EOF";
        return pdfContent.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    /** Génère la notice tarifaire PDF du contrat Assistance Voyage. */
    @Transactional(readOnly = true)
    public byte[] imprimerNotice(Long contratId, UserPrincipal user) {
        ContratAssistanceVoyage contrat = contratRepository.findById(contratId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contrat Assistance Voyage introuvable : id=" + contratId));

        // TODO: R-08/P-02 - Implémenter la génération PDF réelle de la notice tarifaire
        // Pour l'instant, retour d'un PDF factice avec métadonnées
        String pdfContent = "%PDF-1.4\n%Generated by BancassV4 Assistance Voyage\n%Notice Tarifaire Contrat ID: " + contratId + "\n%%EOF";
        return pdfContent.getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }
}
