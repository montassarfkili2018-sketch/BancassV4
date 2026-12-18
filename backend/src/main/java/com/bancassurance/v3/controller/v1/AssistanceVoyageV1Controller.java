package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.dto.EncaissementDtos.EncaissementDto;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementRequest;
import com.bancassurance.v3.dto.AvDtos.AvContratCreateRequest;
import com.bancassurance.v3.dto.AvDtos.AvContratDto;
import com.bancassurance.v3.dto.AvDtos.AvContratPage;
import com.bancassurance.v3.dto.AvDtos.AvDevisCreateRequest;
import com.bancassurance.v3.dto.AvDtos.AvDevisDto;
import com.bancassurance.v3.dto.AvDtos.AvDevisPage;
import com.bancassurance.v3.dto.AvDtos.AvStatutRequest;
import com.bancassurance.v3.dto.AvDtos.AvTarifRequest;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.AssistanceVoyageService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

/**
 * Contrôleur canonique Assistance Voyage (écritures + lecture) — profils {@code oracle} et {@code h2}.
 *
 * <p>9 endpoints sous {@code /api/v1/assistance-voyage} :
 * <ul>
 *   <li>{@code POST   /devis/tarifier}     — calcul de prime (R-06 : 501 si grille absente)</li>
 *   <li>{@code POST   /devis}              — création devis (numérotation DEV-AV-<id>, D-01)</li>
 *   <li>{@code GET    /devis/page}         — pagination devis (1-based, max 100)</li>
 *   <li>{@code GET    /devis/{id}}         — détail devis</li>
 *   <li>{@code POST   /contrat}            — création contrat (numérotation POL-AV-<id>)</li>
 *   <li>{@code GET    /contrat/page}       — pagination contrats</li>
 *   <li>{@code GET    /contrat/{id}}       — détail contrat</li>
 *   <li>{@code PUT    /contrat/{id}/status}— changement statut (CONTRATS_VALIDER)</li>
 *   <li>{@code POST   /contrat/from-devis/{id}} — conversion devis→contrat (anti-double, 409)</li>
 * </ul>
 *
 * <p>Habilitations (règle R-07) :
 * <ul>
 *   <li>Écriture : {@code SOUSCRIPTION_CREATE}</li>
 *   <li>Lecture  : {@code CONSULTATION_CONTRATS}</li>
 *   <li>Statut   : {@code CONTRATS_VALIDER}</li>
 * </ul>
 *
 * <p>DTO {@code AvDtos} (règle R-09), scoping agence via service (règle R-10),
 * audit automatique via {@link AuditService} (règle R-11).
 */
@RestController
@RequestMapping("/api/v1/assistance-voyage")
@Validated
public class AssistanceVoyageV1Controller {

    private final AssistanceVoyageService service;

    public AssistanceVoyageV1Controller(AssistanceVoyageService service) {
        this.service = service;
    }

    // ------------------------------------------------------------ TARIFICATION

    /**
     * Calcule la prime d'un devis Assistance Voyage.
     *
     * @param request dateNaissance (YYYY-MM-DD), dureeJours, formule (ex. "30J"), nombrePersonnes (défaut 1)
     * @return prime totale (BigDecimal, 2 décimales)
     * @throws ResponseStatusException HTTP 501 si aucune grille TARIF_ASSIST ne correspond (R-06)
     */
    @PostMapping("/devis/tarifier")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<BigDecimal> tarifierDevis(
            @Valid @RequestBody AvTarifRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        BigDecimal prime = service.tariferDevis(request, principal);
        return ResponseEntity.ok(prime);
    }

    // ------------------------------------------------------------ DEVIS

    /**
     * Crée un devis Assistance Voyage.
     *
     * @param request corps de création (règle D-01 : numérotation DEV-AV-<sourceId> si numeroPolice absent)
     * @return le devis créé (HTTP 201)
     */
    @PostMapping("/devis")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<AvDevisDto> creerDevis(
            @Valid @RequestBody AvDevisCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        AvDevisDto dto = service.creerDevis(request, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    /**
     * Liste paginée des devis Assistance Voyage.
     *
     * @param page  numéro de page (1-based, défaut 1)
     * @param size  taille de page (défaut 20, max 100)
     * @return page de devis
     */
    @GetMapping("/devis/page")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvDevisPage> listerDevis(
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(service.listerDevis(principal, page, size));
    }

    /**
     * Détail d'un devis Assistance Voyage.
     *
     * @param id sourceId du devis
     * @return le devis (HTTP 200) ou 404
     */
    @GetMapping("/devis/{id}")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvDevisDto> getDevis(
            @PathVariable @Positive Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(service.getDevis(id, principal));
    }

    // ------------------------------------------------------------ CONTRATS

    /**
     * Crée un contrat Assistance Voyage.
     *
     * @param request corps de création (devisSourceId obligatoire, numérotation POL-AV-<sourceId>)
     * @return le contrat créé (HTTP 201)
     */
    @PostMapping("/contrat")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<AvContratDto> creerContrat(
            @Valid @RequestBody AvContratCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        AvContratDto dto = service.creerContrat(request, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    /**
     * Liste paginée des contrats Assistance Voyage.
     *
     * @param page  numéro de page (1-based, défaut 1)
     * @param size  taille de page (défaut 20, max 100)
     * @return page de contrats
     */
    @GetMapping("/contrat/page")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvContratPage> listerContrats(
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(service.listerContrats(principal, page, size));
    }

    /**
     * Détail d'un contrat Assistance Voyage.
     *
     * @param id sourceId du contrat
     * @return le contrat (HTTP 200) ou 404
     */
    @GetMapping("/contrat/{id}")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvContratDto> getContrat(
            @PathVariable @Positive Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(service.getContrat(id, principal));
    }

    /**
     * Change le statut d'un contrat Assistance Voyage.
     *
     * @param id          sourceId du contrat
     * @param nouveauStatut nouveau statut (ex. VALIDE, ANNULE, EN_COURS)
     * @return le contrat mis à jour
     */
    @PutMapping("/contrat/{id}/status")
    @PreAuthorize("hasAuthority('CONTRATS_VALIDER')")
    public ResponseEntity<AvContratDto> changerStatutContrat(
            @PathVariable @Positive Long id,
            @Valid @RequestBody AvStatutRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(service.changerStatutContrat(id, request.statutValidation(), request.commentaire(), principal));
    }

    /**
     * Convertit un devis en contrat (anti-double conversion).
     *
     * @param devisSourceId sourceId du devis à convertir
     * @return le contrat créé (HTTP 201)
     * @throws DevisNotFoundException      si devis introuvable (HTTP 404)
     * @throws DevisDejaConvertiException  si déjà converti (HTTP 409)
     */
    @PostMapping("/contrat/from-devis/{id}")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<AvContratDto> creerContratFromDevis(
            @PathVariable @Positive Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        AvContratDto dto = service.creerContratFromDevis(id, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    // ------------------------------------------------------------ ENCAISSSEMENTS

    /**
     * Enregistre un encaissement Assistance Voyage.
     *
     * @param request corps de l'encaissement (numeroQuittance, montant, typeOperation, modePaiement,
     *                referenceBancaire, dateValeur, statut, agenceId, operateurId)
     * @return l'encaissement créé (HTTP 201)
     * @throws ResponseStatusException HTTP 501 si grille tarifaire absente (R-06)
     */
    @PostMapping("/encaissement")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<EncaissementDto> enregistrerEncaissement(
            @Valid @RequestBody EncaissementRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        EncaissementDto dto = service.enregistrerEncaissement(request, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    // ------------------------------------------------------------ IMPRESSION

    /**
     * Génère et télécharge le devis Assistance Voyage au format PDF.
     *
     * @param devisId sourceId du devis
     * @return le PDF du devis (HTTP 200 avec content-type application/pdf)
     * @throws DevisNotFoundException si devis introuvable (HTTP 404)
     */
    @PostMapping("/devis/{devisId}/imprimer")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<byte[]> imprimerDevis(
            @PathVariable @Positive Long devisId,
            @AuthenticationPrincipal UserPrincipal principal) {
        byte[] pdf = service.imprimerDevis(devisId, principal);
        return new ResponseEntity<>(pdf, org.springframework.http.HttpStatus.OK);
    }

    /**
     * Génère et télécharge la notice tarifaire Assistance Voyage au format PDF.
     *
     * @param contratId sourceId du contrat
     * @return le PDF de la notice tarifaire (HTTP 200 avec content-type application/pdf)
     * @throws ResponseStatusException si contrat introuvable ou grille absente
     */
    @PostMapping("/notice/{contratId}/imprimer")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<byte[]> imprimerNotice(
            @PathVariable @Positive Long contratId,
            @AuthenticationPrincipal UserPrincipal principal) {
        byte[] pdf = service.imprimerNotice(contratId, principal);
        return new ResponseEntity<>(pdf, org.springframework.http.HttpStatus.OK);
    }
}
