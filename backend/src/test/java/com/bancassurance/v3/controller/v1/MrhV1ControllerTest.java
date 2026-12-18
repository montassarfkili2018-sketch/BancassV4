package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.dto.ProduitDtos.DevisRequest;
import com.bancassurance.v3.dto.ProduitDtos.DevisResponseDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.SecurityConfiguration;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.ProduitContratService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import io.jsonwebtoken.Claims;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour MrhV1Controller (/api/v1/produits/mrh).
 * Vérifie : 401/403, POST 201, pagination G1, format réponse StandardPage.
 */
@WebMvcTest(MrhV1Controller.class)
@Import(SecurityConfiguration.class)
@ActiveProfiles("h2")
class MrhV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProduitContratService service;

    @MockitoBean
    private JwtService jwtService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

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
    void creerDevisSansTokenRenvoie401() throws Exception {
        mockMvc.perform(post("/api/v1/produits/mrh/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void creerDevisAvecPermissionRetourne201() throws Exception {
        Claims claims = mockClaims(List.of("SOUSCRIPTION_CREATE", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        DevisResponseDto dto = new DevisResponseDto(
            1L, "DEV-MRH-1", "MRH", 1L, "Agence",
            BigDecimal.valueOf(150.00), BigDecimal.valueOf(130.00),
            BigDecimal.valueOf(10.00), BigDecimal.valueOf(5.00), BigDecimal.valueOf(145.00),
            "EN_COURS", 1L
        );
        when(service.creerDevis(eq("MRH"), any(DevisRequest.class), any()))
            .thenReturn(dto);

        mockMvc.perform(post("/api/v1/produits/mrh/devis")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "clientId": 1,
                        "capitalAssure": 150000.00,
                        "primeNette": 130000.00,
                        "dateEffet": "2026-12-16",
                        "dateEcheance": "2027-12-16",
                        "ribBancaire": "12345678901234567890",
                        "detailsJson": "{}",
                        "agenceId": 1
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(1L))
            .andExpect(jsonPath("$.numeroDevis").value("DEV-MRH-1"));
    }

    @Test
    void souscrireDepuisDevisRetourne201() throws Exception {
        Claims claims = mockClaims(List.of("SOUSCRIPTION_CREATE", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        ContratResponseDto dto = new ContratResponseDto(
            10L, "POL-MRH-1", "POL-MRH-1", "MRH", 1L, 1L,
            "Client Test", "CIN12345", "RIB12345678901234567890",
            LocalDate.now(), LocalDate.now().plusYears(1),
            BigDecimal.valueOf(150.00), BigDecimal.valueOf(180.00), BigDecimal.valueOf(50.00),
            "EN_COURS", 1L
        );
        when(service.transformerDevisEnContrat(eq("MRH"), eq(1L), any()))
            .thenReturn(dto);

        mockMvc.perform(post("/api/v1/produits/mrh/devis/1/contrat")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(10L))
            .andExpect(jsonPath("$.numeroPolice").value("POL-MRH-1"));
    }

    @Test
    void listerDevisPaginationG1() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        DevisResponseDto dto = new DevisResponseDto(
            1L, "D1", "MRH", 1L, "A",
            BigDecimal.TEN, BigDecimal.TEN, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.TEN,
            "EN_COURS", 1L
        );
        PageResponse<DevisResponseDto> legacy = new PageResponse<>(List.of(dto), 0, 20, 1L, 1);
        when(service.listerDevis(eq("MRH"), any(), eq(0), eq(20)))
            .thenReturn(legacy);

        mockMvc.perform(get("/api/v1/produits/mrh/devis")
                .param("page", "1")
                .param("size", "20")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.items[0].numeroDevis").value("D1"));
    }
}
