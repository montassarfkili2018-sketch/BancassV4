package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.ContratController.AnnulationFinanceRequest;
import com.bancassurance.v3.controller.ContratController.AnnulationRequest;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.ContratService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * LOT 02 — /api/v1/contrats (Type 1 + Type 2).
 *
 * - GET /recherche et alias /consultation/contrats : délégation au ContratService
 *   (source unique des règles), conversion explicite page 1-based -> page-1 puis
 *   StandardPage.from0Based (G1).
 * - POST /{id}/annulation et POST /finance/annulation (alias legacy) : délégation 1:1,
 *   {ok:true} conservé ; l'annulation utilise bien l'identifiant numérique contrat.id
 *   (pas nPolice). Même habilitation FINANCE_ANNULATION que le legacy.
 */
@RestController
@RequestMapping("/api/v1/contrats")
@Validated
public class ContratV1Controller {

    private final ContratService contratService;

    public ContratV1Controller(ContratService contratService) {
        this.contratService = contratService;
    }

    @GetMapping("/recherche")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<StandardPage<ContratResponseDto>> rechercher(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String produitCode,
        @RequestParam(required = false) String statut,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<ContratResponseDto> legacy = contratService.rechercher(principal, agenceId, produitCode, statut, q, page - 1, size);
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }

    @GetMapping("/consultation/contrats")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<StandardPage<ContratResponseDto>> rechercherConsultation(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String produitCode,
        @RequestParam(required = false) String statut,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<ContratResponseDto> legacy = contratService.rechercher(principal, agenceId, produitCode, statut, q, page - 1, size);
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }

    @PostMapping("/{id}/annulation")
    @PreAuthorize("hasAuthority('FINANCE_ANNULATION')")
    public ResponseEntity<Map<String, Boolean>> annuler(
        @PathVariable @Positive Long id,
        @RequestBody AnnulationRequest payload,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        contratService.annuler(id, payload.motif(), principal);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @PostMapping("/finance/annulation")
    @PreAuthorize("hasAuthority('FINANCE_ANNULATION')")
    public ResponseEntity<Map<String, Boolean>> annulerFinance(
        @RequestBody AnnulationFinanceRequest payload,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        contratService.annuler(payload.contratId(), payload.motif(), principal);
        return ResponseEntity.ok(Map.of("ok", true));
    }
}
