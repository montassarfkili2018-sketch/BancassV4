package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.DashboardController;
import com.bancassurance.v3.controller.DashboardController.DashboardMetrics;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour DashboardV1Controller (/api/v1/dashboard).
 * Vérifie : 401/403, objet nu DashboardMetrics (G2), délégation legacy.
 */
@WebMvcTest(DashboardV1Controller.class)
@ActiveProfiles("h2")
class DashboardV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private DashboardController legacyDashboard;

    private static final String VALID_TOKEN = "Bearer valid.jwt.token";

    @Test
    void getDashboardSansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void getDashboardSansPermissionRenvoie403() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isForbidden());
    }

    @Test
    void getDashboardAvecPermissionRetourneObjetNuG2() throws Exception {
        DashboardMetrics metrics = new DashboardMetrics(
            150L, 25L, 12L, 8L,
            BigDecimal.valueOf(500000.00), BigDecimal.valueOf(125000.00), BigDecimal.valueOf(375000.00), 5L,
            List.of(new DashboardController.ProduitRepartition("MRH", "MRH", 80L, BigDecimal.valueOf(300000.00))),
            List.of(new ContratResponseDto(1L, "POL-1", "POL-1", "MRH", null, null, null, null, null, null, null, null, null, null, null, null)),
            List.of(new DashboardController.HistoriqueOperationDto(1L, java.time.LocalDateTime.now(), null, null, null, null, null, null, null, null, null, null))
        );
        when(legacyDashboard.getDashboard(any()))
            .thenReturn(ResponseEntity.ok(metrics));

        mockMvc.perform(get("/api/v1/dashboard")
                .header("Authorization", VALID_TOKEN)
                .with(req -> { req.setAttribute("org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication()",
                    new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L, List.of("DASHBOARD_VIEW", "SCOPE_ALL_AGENCIES")), null, List.of())); return req; }))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalContrats").value(150))
            .andExpect(jsonPath("$.contratsEnCours").value(25))
            .andExpect(jsonPath("$.contratsEnAttente").value(12))
            .andExpect(jsonPath("$.contratsAnnules").value(8))
            .andExpect(jsonPath("$.primeTotale").value(500000.00))
            .andExpect(jsonPath("$.primeMoyenne").value(125000.00))
            .andExpect(jsonPath("$.repartitionParProduit[0].produitCode").value("MRH"))
            .andExpect(jsonPath("$.contratsRecents[0].numeroPolice").value("POL-1"))
            .andExpect(jsonPath("$.operationsRecentes[0].id").value("OPE-1"));
    }
}