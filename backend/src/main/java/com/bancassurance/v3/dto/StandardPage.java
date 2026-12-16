package com.bancassurance.v3.dto;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;

import java.util.List;

/**
 * LOT 02 — Contrat de pagination G1 validé :
 * - page : 1-based
 * - pageSize : nombre d'éléments
 * - items : liste des éléments
 * - totalItems : total
 * - totalPages : nombre de pages
 *
 * Utilisé exclusivement par les endpoints /api/v1/*.
 * Les endpoints legacy /api/* conservent la PageResponse 0-based inchangée
 * (rétrocompatibilité LOT 02, Type 1). La conversion explicite est réalisée
 * par {@link #from0Based(PageResponse)}.
 */
public record StandardPage<T>(
    List<T> items,
    int page,
    int pageSize,
    long totalItems,
    int totalPages
) {
    /**
     * Conversion explicite du format legacy 0-based ({@code PageResponse})
     * vers le format standard G1 1-based.
     *
     * @param legacy réponse legacy (page 0-based)
     * @return équivalent standard (page = legacy.page + 1)
     */
    public static <T> StandardPage<T> from0Based(PageResponse<T> legacy) {
        return new StandardPage<>(
            legacy.content(),
            legacy.page() + 1,
            legacy.size(),
            legacy.totalElements(),
            legacy.totalPages()
        );
    }
}
