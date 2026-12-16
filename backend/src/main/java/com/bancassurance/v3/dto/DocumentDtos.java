package com.bancassurance.v3.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

/**
 * LOT 02 — DTOs harmonisés /api/v1/documents (Type 1 + Type 2).
 *
 * - DocumentDto : projection de l'entité DocumentPiece sans l'entité JPA exposée.
 *   Renommage explicite documenté : contenuBase64 (entité) -> fichierDataUrl (v1),
 *   le champ frontend s'appelant ainsi dans les écrans existants (pas de règle
 *   métier inventée : simple mapping de nom de champ).
 * - DocumentUploadRequest : forme d'upload attendue par le frontend (fichierDataUrl),
 *   convertie explicitement en DocumentPiece (contenuBase64) avant déléguage au
 *   contrôle legacy DocumentController.deposerPiece (source unique des règles métier).
 */
public class DocumentDtos {

    public record DocumentDto(
        Long id,
        String contratId,
        String typePiece,
        String nomFichier,
        String mimeType,
        Long tailleOctets,
        String statutValidation,
        String fichierDataUrl,
        String commentaire,
        Long agenceId,
        Long uploadParUserId,
        LocalDateTime createdAt
    ) {}

    public record DocumentUploadRequest(
        @NotBlank String contratId,
        @NotBlank String typePiece,
        @NotBlank String nomFichier,
        @NotBlank String mimeType,
        @NotNull Long tailleOctets,
        @NotBlank String fichierDataUrl,
        String commentaire
    ) {}
}
