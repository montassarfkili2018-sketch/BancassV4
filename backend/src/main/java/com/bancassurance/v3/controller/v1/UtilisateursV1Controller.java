package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.UserController;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ApiDtos.UserDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.dto.UserCreateRequest;
import com.bancassurance.v3.dto.UserUpdateRequest;
import com.bancassurance.v3.security.UserPrincipal;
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
 * LOT 02 — /api/v1/admin/utilisateurs (Type 1 + Type 2).
 *
 * - GET : conversion explicite page 1-based -> page-1 puis StandardPage.from0Based
 *   (G1) ; délégation au legacy UserController (mêmes règles de cloisonnement).
 * - POST / PUT /{id} / PATCH /{id}/toggle-statut : délégation 1:1 au legacy
 *   UserController — 201 conservé sur la création, aucune règle dupliquée.
 * Mêmes habilitations que le legacy : ADMIN_UTILISATEURS.
 */
@RestController
@RequestMapping("/api/v1/admin/utilisateurs")
@Validated
public class UtilisateursV1Controller {

    private final UserController legacyUsers;

    public UtilisateursV1Controller(UserController legacyUsers) {
        this.legacyUsers = legacyUsers;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_UTILISATEURS')")
    public ResponseEntity<StandardPage<UserDto>> rechercher(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) Integer situation,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<UserDto> legacy = legacyUsers.rechercher(q, agenceId, situation, page - 1, size, principal).getBody();
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ADMIN_UTILISATEURS')")
    public ResponseEntity<UserDto> creer(
        @Valid @RequestBody UserCreateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return legacyUsers.creer(request, principal);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ADMIN_UTILISATEURS')")
    public ResponseEntity<UserDto> modifier(
        @PathVariable @Positive(message = "Identifiant utilisateur invalide") Integer id,
        @Valid @RequestBody UserUpdateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return legacyUsers.modifier(id, request, principal);
    }

    @PatchMapping("/{id}/toggle-statut")
    @PreAuthorize("hasAuthority('ADMIN_UTILISATEURS')")
    public ResponseEntity<UserDto> basculerStatut(
        @PathVariable @Positive Integer id,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return legacyUsers.basculerStatut(id, principal);
    }
}
