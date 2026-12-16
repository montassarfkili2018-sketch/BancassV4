package com.bancassurance.v3.controller;

import com.bancassurance.v3.dto.AvDtos.AvContratDto;
import com.bancassurance.v3.dto.AvDtos.AvContratPage;
import com.bancassurance.v3.dto.AvDtos.AvDevisDto;
import com.bancassurance.v3.dto.AvDtos.AvDevisPage;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.AssistanceVoyageV1Service;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * Endpoints de lecture Assistance Voyage v1 — contrat identique au backend Node
 * ({@code /api/v1/assistance-voyage/*}, réponses bare-object non enveloppées).
 *
 * <p>Profil {@code sqlite} uniquement : coexiste avec le contrôleur générique
 * {@link AssistanceVoyageController} ({@code /api/produits/assistance-voyage},
 * tables Oracle/H2 DEVIS/CONTRATS) sans le remplacer.
 *
 * <p>Lot AVJ-01 : lectures seules. Création, tarification, statut et
 * conversion from-devis relèvent des Lots 2-3.
 */
@RestController
@Profile("sqlite")
@RequestMapping("/api/v1/assistance-voyage")
@Validated
public class AssistanceVoyageV1Controller {

    private final AssistanceVoyageV1Service service;

    public AssistanceVoyageV1Controller(AssistanceVoyageV1Service service) {
        this.service = service;
    }

    /** GET /devis/page — liste paginée des devis (filtres q, agenceId, etatSource, formule, paysDestination). */
    @GetMapping("/devis/page")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvDevisPage> listerDevis(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) @Pattern(regexp = "BROUILLON|VALIDE|REJETE") String etatSource,
        @RequestParam(required = false) @Pattern(regexp = "PREMIERE|CONFORT|ECONOMIE") String formule,
        @RequestParam(required = false) String paysDestination,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "10") @Min(1) @Max(100) int pageSize,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(service.listerDevisPage(principal, agenceId, etatSource, formule, paysDestination, q, page, pageSize));
    }

    /** GET /devis/{id} — détail d'un devis (404 si introuvable). */
    @GetMapping("/devis/{id}")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvDevisDto> getDevis(
        @PathVariable @Positive Long id
    ) {
        return ResponseEntity.ok(service.getDevis(id));
    }

    /** GET /contrat/page — liste paginée des contrats (filtres q, agenceId, etatSource). */
    @GetMapping("/contrat/page")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvContratPage> listerContrats(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) @Pattern(regexp = "BROUILLON|VALIDE|REJETE") String etatSource,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "10") @Min(1) @Max(100) int pageSize,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(service.listerContratsPage(principal, agenceId, etatSource, q, page, pageSize));
    }

    /** GET /contrat/{id} — détail d'un contrat (404 si introuvable). */
    @GetMapping("/contrat/{id}")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvContratDto> getContrat(
        @PathVariable @Positive Long id
    ) {
        return ResponseEntity.ok(service.getContrat(id));
    }
}
