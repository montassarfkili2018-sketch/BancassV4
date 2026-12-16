package com.bancassurance.v3.controller;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.entity.Contrat;
import com.bancassurance.v3.entity.DocumentPiece;
import com.bancassurance.v3.repository.ContratRepository;
import com.bancassurance.v3.repository.DocumentPieceRepository;
import com.bancassurance.v3.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
@Validated
public class DocumentController {

    private final DocumentPieceRepository documentRepository;
    private final ContratRepository contratRepository;

    public DocumentController(DocumentPieceRepository documentRepository, ContratRepository contratRepository) {
        this.documentRepository = documentRepository;
        this.contratRepository = contratRepository;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<PageResponse<DocumentPiece>> lister(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String status,
        @RequestParam(defaultValue = "10") @Min(1) @Max(100) int limit,
        @RequestParam(defaultValue = "0") @Min(0) int offset,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long scoped = principal.hasAllAgenciesScope() ? agenceId : principal.agenceId();
        String query = (q != null && !q.isBlank()) ? q.trim() : null;
        String statut = (status != null && !status.isBlank()) ? status.trim() : null;

        int page = offset / limit;
        Page<DocumentPiece> res = documentRepository.searchScoped(scoped, query, statut, PageRequest.of(page, limit));

        return ResponseEntity.ok(new PageResponse<>(
            res.getContent(),
            res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        ));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('DOCUMENTS_UPLOAD')")
    public ResponseEntity<DocumentPiece> deposerPiece(
        @Valid @RequestBody DocumentPiece piece,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        Contrat contrat = contratRepository.findByNumeroPolice(piece.getContratId())
            .orElseThrow(() -> new IllegalArgumentException("Contrat introuvable"));
        if (!principal.hasAllAgenciesScope() && !contrat.getAgenceId().equals(principal.agenceId())) {
            throw new AccessDeniedException("Dépôt interdit hors agence.");
        }
        piece.setAgenceId(contrat.getAgenceId());
        piece.setUploadParUserId(principal.userId());
        piece.setStatutValidation("RECU");
        return ResponseEntity.ok(documentRepository.save(piece));
    }

    @PatchMapping("/{id}/validation")
    @PreAuthorize("hasAuthority('DOCUMENTS_VALIDATE')")
    public ResponseEntity<DocumentPiece> validerPiece(
        @PathVariable Long id,
        @RequestBody ValidationRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        DocumentPiece piece = documentRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Pièce introuvable"));

        if (!principal.hasAllAgenciesScope() && !piece.getAgenceId().equals(principal.agenceId())) {
            throw new AccessDeniedException("Validation interdite hors agence.");
        }

        piece.setStatutValidation(request.statutValidation());
        if (request.commentaire() != null) {
            piece.setCommentaire(request.commentaire());
        }
        return ResponseEntity.ok(documentRepository.save(piece));
    }

    public record ValidationRequest(
        @NotBlank @Pattern(regexp = "VALIDE|REJETE") String statutValidation,
        String commentaire
    ) {}
}
