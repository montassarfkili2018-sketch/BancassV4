package com.bancassurance.v3.dto;

import java.time.LocalDateTime;

/**
 * LOT 02 — DTO de consultation /api/v1/consultation/historique (Type 2).
 *
 * Le legacy expose l'entité JPA HistoriqueOperation en direct (PageResponse<HistoriqueOperation>).
 * La v1 n'expose que ce DTO, aux 12 champs identiques au record imbriqué
 * DashboardController.HistoriqueOperationDto (aucune règle inventée : même forme,
 * sans exposer l'entité JPA).
 */
public class HistoriqueDtos {

    public record HistoriqueOperationDto(
        Long id,
        LocalDateTime horodatage,
        Long utilisateurId,
        String utilisateurNom,
        String profilCode,
        Long agenceId,
        String agenceLibelle,
        String module,
        String action,
        String entiteType,
        String entiteRef,
        String details
    ) {}
}
