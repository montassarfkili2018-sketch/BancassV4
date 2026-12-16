package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.EncaissementsController;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementDto;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementRequest;
import com.bancassurance.v3.dto.EncaissementDtos.StatistiquesEncaissementDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.EncaissementsService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * LOT 02 — /api/v1/encaissements (Type 1 + Type 2).
 *
 * - POST / et /finance/encaissement : délégation au legacy EncaissementsController
 *   (service + clé d'idempotence X-Idempotency-Key inchangés) — 201 conservé.
 * - GET : conversion explicite page 1-based -> page-1 puis StandardPage.from0Based (G1).
 * - GET /statistiques : objet nu (G2).
 * Mêmes habilitations que le legacy : FINANCE_ENCAISSEMENT / CONSULTATION_REGLEMENTS.
 */
@RestController
@RequestMapping("/api/v1/encaissements")
@Validated
public class EncaissementsV1Controller {

    private final EncaissementsController legacyEncaissements;
    private final EncaissementsService encaissementsService;

    public EncaissementsV1Controller(EncaissementsController legacyEncaissements, EncaissementsService encaissementsService) {
        this.legacyEncaissements = legacyEncaissements;
        this.encaissementsService = encaissementsService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('FINANCE_ENCAISSEMENT')")
    public ResponseEntity<EncaissementDto> encaisser(
        @Valid @RequestBody EncaissementRequest request,
        @RequestHeader(value = "X-Idempotency-Key", required = false) String idempotencyKey,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return legacyEncaissements.encaisser(request, idempotencyKey, principal);
    }

    // Alias pour compatibilité frontend : /api/v1/finance/encaissement
    @PostMapping("/finance/encaissement")
    @PreAuthorize("hasAuthority('FINANCE_ENCAISSEMENT')")
    public ResponseEntity<EncaissementDto> encaisserFinance(
        @Valid @RequestBody EncaissementRequest request,
        @RequestHeader(value = "X-Idempotency-Key", required = false) String idempotencyKey,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return legacyEncaissements.encaisserFinance(request, idempotencyKey, principal);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('CONSULTATION_REGLEMENTS')")
    public ResponseEntity<StandardPage<EncaissementDto>> lister(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String typeOperation,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<EncaissementDto> legacy = encaissementsService.rechercher(principal, agenceId, typeOperation, page - 1, size);
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }

    @GetMapping("/statistiques")
    @PreAuthorize("hasAuthority('CONSULTATION_REGLEMENTS')")
    public ResponseEntity<StatistiquesEncaissementDto> statistiques(
        @RequestParam(required = false) @Positive Long agenceId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return legacyEncaissements.statistiques(agenceId, principal);
    }
}
