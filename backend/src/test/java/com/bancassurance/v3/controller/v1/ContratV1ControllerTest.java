package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.ContratController.AnnulationFinanceRequest;
import com.bancassurance.v3.controller.ContratController.AnnulationRequest;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.SecurityConfiguration;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.ContratService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour ContratV1Controller (/api/v1/contrats).
 * Vérifie : 401/403, pagination G1 (page 1-based, param "size"), format réponse StandardPage (G1),
 * annulation par ID numérique, alias legacy préservés.
 */
@WebMvcTest(ContratV1Controller.class)
@Import(SecurityConfiguration.class)
@ActiveProfiles("h2")
class ContratV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ContratService contratService;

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

    private ContratResponseDto sampleContrat() {
        return new ContratResponseDto(
            100L, "POL-2026-001", "POL-2026-001", "MRH", 50L, 1L,
            "Client Test", "CIN12345", "RIB12345678901234567890",
            java.time.LocalDate.now(), java.time.LocalDate.now().plusYears(1),
            java.math.BigDecimal.valueOf(1500.00),
            java.math.BigDecimal.valueOf(1800.00),
            java.math.BigDecimal.valueOf(500.00),
            "EN_COURS", 1L
        );
    }

    @Test
    void rechercheSansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/v1/contrats/recherche"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void rechercheSansPermissionRenvoie403() throws Exception {
        Claims claims = mockClaims(List.of("OTHER_PERMISSION"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        mockMvc.perform(get("/api/v1/contrats/recherche")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isForbidden());
    }

    @Test
    void rechercheAvecPermissionRenvoieStandardPageG1() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        ContratResponseDto dto = sampleContrat();
        PageResponse<ContratResponseDto> legacy = new PageResponse<>(List.of(dto), 0, 20, 1L, 1);
        when(contratService.rechercher(any(), any(), any(), any(), any(), anyInt(), anyInt()))
            .thenReturn(legacy);

        mockMvc.perform(get("/api/v1/contrats/recherche")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))  // G1: 1-based
            .andExpect(jsonPath("$.pageSize").value(20))
            .andExpect(jsonPath("$.totalItems").value(1))
            .andExpect(jsonPath("$.totalPages").value(1))
            .andExpect(jsonPath("$.items[0].id").value(100L))
            .andExpect(jsonPath("$.items[0].numeroPolice").value("POL-2026-001"))
            .andExpect(jsonPath("$.items[0].produitCode").value("MRH"));
    }

    @Test
    void recherchePaginationPage1BasedParamSize() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        PageResponse<ContratResponseDto> legacy = new PageResponse<>(List.of(), 1, 10, 0L, 0);
        when(contratService.rechercher(any(), any(), any(), any(), any(), eq(1), eq(10)))
            .thenReturn(legacy);

        mockMvc.perform(get("/api/v1/contrats/recherche")
                .param("page", "2")
                .param("size", "10")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(2))
            .andExpect(jsonPath("$.pageSize").value(10));

        // Vérifier la conversion page-1 -> page 0-based vers le service
        verify(contratService).rechercher(any(), any(), any(), any(), any(), eq(1), eq(10));
    }

    @Test
    void aliasConsultationContratsFonctionne() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        PageResponse<ContratResponseDto> legacy = new PageResponse<>(List.of(sampleContrat()), 0, 20, 1L, 1);
        when(contratService.rechercher(any(), any(), any(), any(), any(), anyInt(), anyInt()))
            .thenReturn(legacy);

        mockMvc.perform(get("/api/v1/contrats/consultation/contrats")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.items[0].numeroPolice").value("POL-2026-001"));
    }

    @Test
    void annulerParIdNumeriqueRenvoieOkTrue() throws Exception {
        Claims claims = mockClaims(List.of("FINANCE_ANNULATION", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        mockMvc.perform(post("/api/v1/contrats/123/annulation")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"motif\":\"Test annulation\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.ok").value(true));

        verify(contratService).annuler(eq(123L), eq("Test annulation"), any());
    }

    @Test
    void annulerFinanceAliasAvecContratIdNumerique() throws Exception {
        Claims claims = mockClaims(List.of("FINANCE_ANNULATION", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        mockMvc.perform(post("/api/v1/contrats/finance/annulation")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"contratId\":456,\"motif\":\"Annulation finance\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.ok").value(true));

        verify(contratService).annuler(eq(456L), eq("Annulation finance"), any());
    }

    @Test
    void routesLegacyApiContratsFonctionnentToujours() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        PageResponse<ContratResponseDto> legacy = new PageResponse<>(List.of(), 0, 20, 0L, 0);
        when(contratService.rechercher(any(), any(), any(), any(), any(), anyInt(), anyInt()))
            .thenReturn(legacy);

        mockMvc.perform(get("/api/v1/contrats/recherche")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk());
    }
}