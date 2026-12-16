package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.dto.ProduitDtos.DevisRequest;
import com.bancassurance.v3.dto.ProduitDtos.DevisResponseDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.ProduitContratService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour MrhV1Controller (/api/v1/produits/mrh).
 * Vérifie : 401/403, POST 201, pagination G1, format réponse StandardPage.
 */
@WebMvcTest(MrhV1Controller.class)
@ActiveProfiles("h2")
class MrhV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProduitContratService service;

    private static final String VALID_TOKEN = "Bearer valid.jwt.token";

    @Test
    void creerDevisSansTokenRenvoie401() throws Exception {
        mockMvc.perform(post("/api/v1/produits/mrh/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void creerDevisAvecPermissionRetourne201() throws Exception {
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
                        "client": { "nom": "Client", "email": "c@t.com" },
                        "periodicite": "ANNUELLE",
                        "garanties": ["INCENDIE"]
                    }
                    """)
                .with(req -> { req.setAttribute("org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication()",
                    new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L, List.of("SOUSCRIPTION_CREATE", "SCOPE_ALL_AGENCIES")), null, List.of())); return req; }))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(1L))
            .andExpect(jsonPath("$.numeroDevis").value("DEV-MRH-1"));
    }

    @Test
    void souscrireDepuisDevisRetourne201() throws Exception {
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
                .header("Authorization", VALID_TOKEN)
                .with(req -> { req.setAttribute("org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication()",
                    new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L, List.of("SOUSCRIPTION_CREATE", "SCOPE_ALL_AGENCIES")), null, List.of())); return req; }))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(10L))
            .andExpect(jsonPath("$.numeroPolice").value("POL-MRH-1"));
    }

    @Test
    void listerDevisPaginationG1() throws Exception {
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
                .header("Authorization", VALID_TOKEN)
                .with(req -> { req.setAttribute("org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication()",
                    new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L, List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES")), null, List.of())); return req; }))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.items[0].numeroDevis").value("D1"));
    }
}