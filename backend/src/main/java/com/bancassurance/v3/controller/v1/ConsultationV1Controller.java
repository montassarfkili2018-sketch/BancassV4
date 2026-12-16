package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.ConsultationController;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementDto;
import com.bancassurance.v3.dto.HistoriqueDtos.HistoriqueOperationDto;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.entity.HistoriqueOperation;
import com.bancassurance.v3.security.UserPrincipal;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * LOT 02 — /api/v1/consultation (Type 1 + Type 2).
 *
 * - GET /reglements et /contrats : délégation 1:1 au legacy ConsultationController
 *   (règles de cloisonnement agence inchangées) avec conversion explicite page
 *   1-based -> page-1 puis StandardPage.from0Based (G1).
 * - GET /historique : idem, mais le legacy expose l'entité JPA HistoriqueOperation en
 *   direct ; la v1 expose le DTO HistoriqueOperationDto (mêmes 12 champs) — G2,
 *   aucun champ inventé.
 * Mêmes habilitations que le legacy : CONSULTATION_REGLEMENTS /
 * CONSULTATION_HISTORIQUE / CONSULTATION_CONTRATS.
 */
@RestController
@RequestMapping("/api/v1/consultation")
@Validated
public class ConsultationV1Controller {

    private final ConsultationController legacyConsultation;

    public ConsultationV1Controller(ConsultationController legacyConsultation) {
        this.legacyConsultation = legacyConsultation;
    }

    @GetMapping("/reglements")
    @PreAuthorize("hasAuthority('CONSULTATION_REGLEMENTS')")
    public ResponseEntity<StandardPage<EncaissementDto>> reglements(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String typeOperation,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<EncaissementDto> legacy = legacyConsultation.reglements(agenceId, typeOperation, page - 1, size, principal).getBody();
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }

    @GetMapping("/historique")
    @PreAuthorize("hasAuthority('CONSULTATION_HISTORIQUE')")
    public ResponseEntity<StandardPage<HistoriqueOperationDto>> historique(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<HistoriqueOperation> legacy = legacyConsultation.historique(agenceId, page - 1, size, principal).getBody();
        PageResponse<HistoriqueOperationDto> mapped = new PageResponse<>(
            legacy.content().stream().map(this::toDto).toList(),
            legacy.page(), legacy.size(), legacy.totalElements(), legacy.totalPages()
        );
        return ResponseEntity.ok(StandardPage.from0Based(mapped));
    }

    @GetMapping("/contrats")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<StandardPage<ContratResponseDto>> contrats(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String produitCode,
        @RequestParam(required = false) String statut,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        PageResponse<ContratResponseDto> legacy = legacyConsultation.contrats(agenceId, produitCode, statut, q, page - 1, size, principal).getBody();
        return ResponseEntity.ok(StandardPage.from0Based(legacy));
    }

    private HistoriqueOperationDto toDto(HistoriqueOperation h) {
        return new HistoriqueOperationDto(
            h.getId(), h.getHorodatage(), h.getUtilisateurId(), h.getUtilisateurNom(),
            h.getProfilCode(), h.getAgenceId(), h.getAgenceLibelle(),
            h.getModule(), h.getAction(), h.getEntiteType(), h.getEntiteRef(), h.getDetails()
        );
    }
}
