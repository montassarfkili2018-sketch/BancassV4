package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.DashboardController;
import com.bancassurance.v3.controller.DashboardController.DashboardMetrics;
import com.bancassurance.v3.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * LOT 02 — /api/v1/dashboard (Type 1 + Type 2).
 *
 * Republie le legacy GET /api/dashboard sous /api/v1/dashboard : délégation 1:1 au
 * bean DashboardController (mêmes métriques, même cloisonnement agence, aucune règle
 * dupliquée) et retour du corps nu DashboardMetrics (G2, pas d'enveloppe).
 * Même habilitation que le legacy : DASHBOARD_VIEW.
 */
@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardV1Controller {

    private final DashboardController legacyDashboard;

    public DashboardV1Controller(DashboardController legacyDashboard) {
        this.legacyDashboard = legacyDashboard;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('DASHBOARD_VIEW')")
    public ResponseEntity<DashboardMetrics> getDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return legacyDashboard.getDashboard(principal);
    }
}
