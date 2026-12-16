package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.DocumentController;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.DocumentDtos.DocumentDto;
import com.bancassurance.v3.dto.DocumentDtos.DocumentUploadRequest;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.entity.DocumentPiece;
import com.bancassurance.v3.repository.DocumentPieceRepository;
import com.bancassurance.v3.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * LOT 02 — /api/v1/documents (Type 1 + Type 2).
 *
 * - GET : le legacy utilise limit/offset ; la v1 expose page/pageSize 1-based avec
 *   conversion explicite PageRequest.of(page - 1, pageSize) (G1) et mapping
 *   DocumentPiece -> DocumentDto avec le renommage explicite
 *   contenuBase64 -> fichierDataUrl (G2, aucun champ inventé).
 * - POST / PATCH : les règles métier (contrôle de contrat, cloisonnement agence,
 *   statut initial, commentaire de validation) vivent inline dans DocumentController ;
 *   la v1 délègue au bean legacy pour une source unique de règles, sans dupliquer
 *   aucun comportement. Renommage explicite fichierDataUrl -> contenuBase64
 *   à l'entrée du POST.
 * Mêmes habilitations que le legacy : CONSULTATION_CONTRATS / DOCUMENTS_UPLOAD /
 * DOCUMENTS_VALIDATE.
 */
@RestController
@RequestMapping("/api/v1/documents")
@Validated
public class DocumentV1Controller {

    private final DocumentController legacyDocuments;
    private final DocumentPieceRepository documentRepository;

    public DocumentV1Controller(DocumentController legacyDocuments, DocumentPieceRepository documentRepository) {
        this.legacyDocuments = legacyDocuments;
        this.documentRepository = documentRepository;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<StandardPage<DocumentDto>> lister(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String status,
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "10") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long scoped = principal.hasAllAgenciesScope() ? agenceId : principal.agenceId();
        String query = (q != null && !q.isBlank()) ? q.trim() : null;
        String statut = (status != null && !status.isBlank()) ? status.trim() : null;

        Page<DocumentPiece> res = documentRepository.searchScoped(scoped, query, statut, PageRequest.of(page - 1, size));

        PageResponse<DocumentDto> mapped = new PageResponse<>(
            res.getContent().stream().map(this::toDto).toList(),
            res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        );
        return ResponseEntity.ok(StandardPage.from0Based(mapped));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('DOCUMENTS_UPLOAD')")
    public ResponseEntity<DocumentDto> deposerPiece(
        @Valid @RequestBody DocumentUploadRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        DocumentPiece piece = toEntity(request);
        DocumentPiece saved = legacyDocuments.deposerPiece(piece, principal).getBody();
        return ResponseEntity.ok(toDto(saved));
    }

    @PatchMapping("/{id}/validation")
    @PreAuthorize("hasAuthority('DOCUMENTS_VALIDATE')")
    public ResponseEntity<DocumentDto> validerPiece(
        @PathVariable Long id,
        @RequestBody DocumentController.ValidationRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        DocumentPiece saved = legacyDocuments.validerPiece(id, request, principal).getBody();
        return ResponseEntity.ok(toDto(saved));
    }

    private DocumentDto toDto(DocumentPiece p) {
        return new DocumentDto(
            p.getId(), p.getContratId(), p.getTypePiece(), p.getNomFichier(), p.getMimeType(),
            p.getTailleOctets(), p.getStatutValidation(), p.getContenuBase64(), p.getCommentaire(),
            p.getAgenceId(), p.getUploadParUserId(), p.getCreatedAt()
        );
    }

    private DocumentPiece toEntity(DocumentUploadRequest request) {
        DocumentPiece piece = new DocumentPiece();
        piece.setContratId(request.contratId());
        piece.setTypePiece(request.typePiece());
        piece.setNomFichier(request.nomFichier());
        piece.setMimeType(request.mimeType());
        piece.setTailleOctets(request.tailleOctets());
        piece.setContenuBase64(request.fichierDataUrl());
        piece.setCommentaire(request.commentaire());
        return piece;
    }
}
