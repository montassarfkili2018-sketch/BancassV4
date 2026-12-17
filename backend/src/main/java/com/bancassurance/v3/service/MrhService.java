package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.MrhDtos.MrhContratDto;
import com.bancassurance.v3.dto.MrhDtos.MrhContratCreateRequest;
import com.bancassurance.v3.dto.MrhDtos.MrhContratPage;
import com.bancassurance.v3.dto.MrhDtos.MrhDevisDto;
import com.bancassurance.v3.dto.MrhDtos.MrhDevisCreateRequest;
import com.bancassurance.v3.dto.MrhDtos.MrhDevisPage;
import com.bancassurance.v3.entity.MrhContrat;
import com.bancassurance.v3.entity.MrhDevis;
import com.bancassurance.v3.exception.MrhDevisDejaConvertiException;
import com.bancassurance.v3.exception.MrhDevisNotFoundException;
import com.bancassurance.v3.repository.MrhContratRepository;
import com.bancassurance.v3.repository.MrhDevisRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Service canonique Multirisque Habitation (MRH) — écritures et lectures.
 *
 * <p>Regroupe les opérations du module MRH :
 * <ul>
 *   <li>{@link #creerDevis} — création de devis (numérotation {@code DEV-MRH-<id>}) ;</li>
 *   <li>{@link #tariferDevis} — calcul de prime via {@link MrhTarifService} ;</li>
 *   <li>{@link #creerContrat} — création de contrat (numérotation {@code POL-MRH-<id>}) ;</li>
 *   <li>{@link #creerContratFromDevis} — conversion devis → contrat (anti-double conversion).</li>
 * </ul>
 *
 * <p>Chaque opération assigne {@code created_at}/{@code updated_at} avant persistance
 * et utilise {@link MrhDevisRepository#prochainSourceId()} /
 * {@link MrhContratRepository#prochainSourceId()} pour l'identifiant manuel.
 *
 * <p>Ce service n'utilise pas {@link ProduitContratService} : le module MRH dispose
 * de son propre service dédié, conformément à la règle "NE PAS réutiliser
 * ProduitContratService pour MRH".
 */
@Service
@Transactional
public class MrhService {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private final MrhDevisRepository devisRepository;
    private final MrhContratRepository contratRepository;
    private final MrhTarifService tarifService;
    private final AuditService auditService;

    public MrhService(
        MrhDevisRepository devisRepository,
        MrhContratRepository contratRepository,
        MrhTarifService tarifService,
        AuditService auditService
    ) {
        this.devisRepository = devisRepository;
        this.contratRepository = contratRepository;
        this.tarifService = tarifService;
        this.auditService = auditService;
    }

    // ------------------------------------------------------------ DEVIS

    /** Crée un devis MRH (numérotation DEV-MRH-<id>). */
    @Transactional
    public MrhDevisDto creerDevis(MrhDevisCreateRequest request, UserPrincipal user) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de création de devis obligatoire.");
        }

        Long sourceId = devisRepository.prochainSourceId();
        String now = LocalDateTime.now().format(FMT);

        BigDecimal primeTtc = tarifService.calculerPrime(request.packCode(), request);

        MrhDevis devis = new MrhDevis();
        devis.setSourceId(sourceId);
        devis.setNumeroDevis("DEV-MRH-" + sourceId);
        devis.setClientId(request.clientId());
        devis.setLocalisation(request.localisation());
        devis.setValeurBatie(request.valeurBatie());
        devis.setValeurBiens(request.valeurBiens());
        devis.setDureeContratMois(request.dureeContratMois());
        devis.setDateEffet(request.dateEffet());
        devis.setDateEcheance(request.dateEcheance());
        devis.setRibBancaire(request.ribBancaire());
        devis.setPrimeTtc(primeTtc);
        devis.setDetailsJson("{}");
        devis.setStatut("BROUILLON");
        devis.setAgenceId(user != null ? user.agenceId() : null);
        devis.setSocieteId(user != null ? user.agenceId() : null);
        devis.setProduitCode("MRH");
        devis.setCreeParUserId(user != null ? user.userId() : null);
        devis.setCreatedAt(now);
        devis.setUpdatedAt(now);

        devisRepository.save(devis);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            devis.getAgenceId(),
            null,
            "MRH",
            "CREER_DEVIS",
            "DEVIS",
            devis.getNumeroDevis(),
            "sourceId=" + sourceId + ", packCode=" + request.packCode()
        );

        return MrhDevisDto.from(devis);
    }

    /** Calcule la prime d'un devis MRH (règle R-02 : 501 si aucune grille). */
    public BigDecimal tariferDevis(String packCode, MrhDevisCreateRequest request, UserPrincipal user) {
        BigDecimal prime = tarifService.calculerPrime(packCode, request);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            user != null ? user.agenceId() : null,
            null,
            "MRH",
            "TARIFIER_DEVIS",
            "TARIF",
            packCode,
            "prime=" + prime
        );

        return prime;
    }

    // ------------------------------------------------------------ CONTRATS

    /** Crée un contrat MRH (numérotation POL-MRH-<id>). */
    @Transactional
    public MrhContratDto creerContrat(MrhContratCreateRequest request, UserPrincipal user) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de création de contrat obligatoire.");
        }
        if (request.numeroContrat() != null && contratRepository.existsByNumeroPolice(request.numeroContrat())) {
            throw new IllegalStateException("Un contrat avec ce numéro existe déjà : " + request.numeroContrat());
        }

        Long sourceId = contratRepository.prochainSourceId();
        String now = LocalDateTime.now().format(FMT);

        MrhContrat contrat = new MrhContrat();
        contrat.setSourceId(sourceId);
        contrat.setNumeroPolice(request.numeroContrat() != null ? request.numeroContrat() : "POL-MRH-" + sourceId);
        contrat.setDevisSourceId(request.devisSourceId());
        contrat.setClientId(request.clientId());
        contrat.setStatut(request.statut() != null ? request.statut() : "BROUILLON");
        contrat.setPrimeNette(request.primeNette());
        contrat.setTaxes(request.taxes());
        contrat.setFraisDossier(request.fraisDossier());
        contrat.setPrimeTtc(request.primeTtc());
        contrat.setMontantEncaisse(request.montantEncaisse());
        contrat.setDetailsJson(request.detailsJson());
        contrat.setAgenceId(request.agenceId() != null ? request.agenceId() : (user != null ? user.agenceId() : null));
        contrat.setSocieteId(request.societeId() != null ? request.societeId() : (user != null ? user.agenceId() : null));
        contrat.setProduitCode(request.produitCode() != null ? request.produitCode() : "MRH");
        contrat.setCreeParUserId(user != null ? user.userId() : null);
        contrat.setCreatedAt(now);
        contrat.setUpdatedAt(now);
        contrat.setSourceAgenceId(request.sourceAgenceId());
        contrat.setSourceSocieteId(request.sourceSocieteId());
        contrat.setSourceSocieteCode(request.sourceSocieteCode());
        contrat.setSourceProduitId(request.sourceProduitId());
        contrat.setSourceProduitLibelle(request.sourceProduitLibelle());
        contrat.setSourceClientId(request.sourceClientId());
        contrat.setEtatSource(request.statut() != null ? request.statut() : "BROUILLON");

        contratRepository.save(contrat);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            contrat.getAgenceId(),
            null,
            "MRH",
            "CREER_CONTRAT",
            "CONTRAT",
            contrat.getNumeroPolice(),
            "sourceId=" + sourceId + ", devisSourceId=" + request.devisSourceId()
        );

        return MrhContratDto.from(contrat);
    }

    /**
     * Convertit un devis en contrat (anti-double conversion : 409 si déjà converti).
     * Le contrat hérite de la référence du devis (patron AV).
     */
    @Transactional
    public MrhContratDto creerContratFromDevis(Long devisSourceId, UserPrincipal user) {
        MrhDevis devis = devisRepository.findById(devisSourceId)
            .orElseThrow(() -> new MrhDevisNotFoundException("Devis MRH introuvable : id=" + devisSourceId));

        if (contratRepository.existsByDevisSourceId(devisSourceId)) {
            throw new MrhDevisDejaConvertiException("Ce devis est déjà converti en contrat : id=" + devisSourceId);
        }

        MrhContratCreateRequest request = new MrhContratCreateRequest(
            devisSourceId,
            null, // numéro généré POL-MRH-<id>
            devis.getStatut(),
            devis.getPrimeNette(),
            devis.getTaxes(),
            devis.getFraisDossier(),
            devis.getPrimeTtc(),
            null, // montantEncaisse
            devis.getDetailsJson(),
            devis.getSourceClientId(),
            devis.getClientId(),
            devis.getSourceAgenceId(),
            devis.getAgenceId(),
            devis.getSourceSocieteId(),
            devis.getSourceSocieteCode(),
            devis.getSocieteId(),
            devis.getSourceProduitId(),
            devis.getSourceProduitLibelle(),
            devis.getProduitCode()
        );

        MrhContratDto contrat = creerContrat(request, user);

        // Lier le numéro de devis au contrat (patron AV : le contrat hérite de la référence du devis)
        MrhContrat entite = contratRepository.findById(contrat.sourceId())
            .orElseThrow(() -> new MrhDevisNotFoundException("Contrat introuvable après création : id=" + contrat.sourceId()));
        entite.setNumeroPolice(devis.getNumeroDevis());
        contratRepository.save(entite);

        auditService.enregistrer(
            user != null ? user.userId() : null,
            user != null ? user.username() : null,
            user != null ? user.profilCode() : null,
            devis.getAgenceId(),
            null,
            "MRH",
            "CONVERTIR_DEVIS_EN_CONTRAT",
            "CONTRAT",
            contrat.numeroPolice(),
            "devisSourceId=" + devisSourceId
        );

        return contrat;
    }

    // ------------------------------------------------------------ READ

    /** Pagination devis (1-based, max 100), scopée agence. */
    @Transactional(readOnly = true)
    public MrhDevisPage listerDevis(UserPrincipal user, int page, int size) {
        Long agenceId = user != null ? user.agenceId() : null;
        Page<MrhDevis> res = devisRepository.rechercher(
            agenceId,
            null,
            null,
            PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<MrhDevisDto> dtos = res.getContent().stream().map(MrhDevisDto::from).toList();
        return new MrhDevisPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un devis (404 si absent). */
    @Transactional(readOnly = true)
    public MrhDevisDto getDevis(Long id, UserPrincipal user) {
        MrhDevis devis = devisRepository.findById(id)
            .orElseThrow(() -> new MrhDevisNotFoundException("Devis MRH introuvable : id=" + id));
        return MrhDevisDto.from(devis);
    }

    /** Pagination contrats (1-based, max 100), scopée agence. */
    @Transactional(readOnly = true)
    public MrhContratPage listerContrats(UserPrincipal user, int page, int size) {
        Long agenceId = user != null ? user.agenceId() : null;
        Page<MrhContrat> res = contratRepository.rechercher(
            agenceId,
            null,
            null,
            PageRequest.of(page - 1, Math.min(size, 100))
        );
        List<MrhContratDto> dtos = res.getContent().stream().map(MrhContratDto::from).toList();
        return new MrhContratPage(dtos, res.getTotalElements(), page, size, res.getTotalPages());
    }

    /** Détail d'un contrat (404 si absent). */
    @Transactional(readOnly = true)
    public MrhContratDto getContrat(Long id, UserPrincipal user) {
        MrhContrat contrat = contratRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contrat MRH introuvable."));
        return MrhContratDto.from(contrat);
    }
}
