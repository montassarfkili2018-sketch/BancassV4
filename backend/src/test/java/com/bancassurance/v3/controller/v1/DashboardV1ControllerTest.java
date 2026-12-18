package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.DashboardController;
import com.bancassurance.v3.controller.DashboardController.DashboardMetrics;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.SecurityConfiguration;
import com.bancassurance.v3.security.UserPrincipal;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour DashboardV1Controller (/api/v1/dashboard).
 * Vérifie : 401/403, objet nu DashboardMetrics (G2), délégation legacy.
 */
@WebMvcTest(DashboardV1Controller.class)
@Import(SecurityConfiguration.class)
@ActiveProfiles("h2")
class DashboardV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DashboardController legacyDashboard;

    @MockitoBean
    private JwtService jwtService;

    private static final String VALID_TOKEN = "Bearer valid.jwt.token";

    private Claims mockClaims(List<String> permissions) {
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("admin");
        when(claims.get("uid", Long.class)).thenReturn(1L);
        when(claims.get("profil", String.class)).thenReturn("ADMIN_SIEGE");
        when(claims.get("agenceId", Long.class)).thenReturn(1L);
        when(claims.get("permissions", List.class)).thenReturn(permissions);
        return claims;
    }

    @Test
    void getDashboardSansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/v1/dashboard"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void getDashboardSansPermissionRenvoie403() throws Exception {
        Claims claims = mockClaims(List.of("OTHER_PERMISSION"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        mockMvc.perform(get("/api/v1/dashboard")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isForbidden());
    }

    @Test
    void getDashboardAvecPermissionRetourneObjetNuG2() throws Exception {
        Claims claims = mockClaims(List.of("DASHBOARD_VIEW", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        DashboardMetrics metrics = new DashboardMetrics(
            150L, 25L, 12L, 8L,
            BigDecimal.valueOf(500000.00), BigDecimal.valueOf(125000.00), BigDecimal.valueOf(375000.00), 5L,
            List.of(new DashboardController.ProduitRepartition("MRH", "MRH", 80L, BigDecimal.valueOf(300000.00))),
            List.of(new ContratResponseDto(1L, "POL-1", "POL-1", "MRH", null, null, null, null, null, null, null, null, null, null, null, null)),
            List.of(new DashboardController.HistoriqueOperationDto(1L, java.time.LocalDateTime.now(), null, "OPE-1", null, null, null, null, null, null, null, null))
        );
        when(legacyDashboard.getDashboard(any()))
            .thenReturn(ResponseEntity.ok(metrics));

        mockMvc.perform(get("/api/v1/dashboard")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalContrats").value(150))
            .andExpect(jsonPath("$.contratsActifs").value(25))
            .andExpect(jsonPath("$.contratsAttente").value(12))
            .andExpect(jsonPath("$.contratsAnnules").value(8))
            .andExpect(jsonPath("$.primeTotaleTtc").value(500000.00))
            .andExpect(jsonPath("$.totalEncaisse").value(125000.00))
            .andExpect(jsonPath("$.repartitionProduits[0].produitCode").value("MRH"))
            .andExpect(jsonPath("$.derniersContrats[0].numeroPolice").value("POL-1"))
            .andExpect(jsonPath("$.dernieresOperations[0].id").value(1L));
    }
}