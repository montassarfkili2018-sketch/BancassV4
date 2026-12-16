package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.dto.ProduitDtos.DevisRequest;
import com.bancassurance.v3.dto.ProduitDtos.DevisResponseDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.ProduitContratService;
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

/**
 * LOT 02 — /api/v1/produits/hayya (Type 1 + Type 2).
 *
 * Republie le legacy /api/produits/hayya : mêmes appels au service
 * ProduitContratService (code produit "HAYYA"), aucune règle dupliquée ; 201
 * conservé sur la création et le passage devis -> contrat ; GET avec conversion
 * explicite page 1-based -> page-1 puis StandardPage.from0Based (G1).
 * Mêmes habilitations que le legacy : SOUSCRIPTION_CREATE / CONSULTATION_CONTRATS.
 */
@RestController
@RequestMapping("/api/v1/produits/hayya")
@Validated
public class HayyaV1Controller {

    private final ProduitContratService service;

    public HayyaV1Controller(ProduitContratService service) {
        this.service = service;
    }

    @PostMapping("/devis")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<DevisResponseDto> creerDevis(
        @Valid @RequestBody DevisRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.creerDevis("HAYYA", request, principal));
    }

    @PostMapping("/devis/{devisId}/contrat")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<ContratResponseDto> souscrireDepuisDevis(
        @PathVariable @Positive Long devisId,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(service.transformerDevisEnContrat("HAYYA", devisId, principal));
    }

    @GetMapping("/devis")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<StandardPage<DevisResponseDto>> listerDevis(
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<DevisResponseDto> legacy = service.listerDevis("HAYYA", principal, page - 1, size);
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }
}
