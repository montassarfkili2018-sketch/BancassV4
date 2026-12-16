package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.ClientController;
import com.bancassurance.v3.controller.ClientController.ClientCreateRequest;
import com.bancassurance.v3.controller.ClientController.ClientDto;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * LOT 02 — /api/v1/clients (Type 1 + Type 2).
 *
 * - GET : délégation au legacy ClientController.rechercher (0-based) avec conversion
 *   explicite page 1-based -> page-1, puis StandardPage.from0Based (G1).
 * - POST : délégation 1:1, 201 CREATED, objet nu ClientDto (G2, plus d'enveloppe {client}).
 * Mêmes habilitations que le legacy : CONSULTATION_CONTRATS / SOUSCRIPTION_CREATE.
 */
@RestController
@RequestMapping("/api/v1/clients")
@Validated
public class ClientV1Controller {

    private final ClientController legacyClients;

    public ClientV1Controller(ClientController legacyClients) {
        this.legacyClients = legacyClients;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<StandardPage<ClientDto>> rechercher(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<ClientDto> legacy = legacyClients.rechercher(q, agenceId, page - 1, size, principal).getBody();
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<ClientDto> creer(
        @Valid @RequestBody ClientCreateRequest req,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return legacyClients.creer(req, principal);
    }
}
