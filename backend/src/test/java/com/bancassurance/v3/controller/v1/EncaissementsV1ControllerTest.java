package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.EncaissementsController;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementDto;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementRequest;
import com.bancassurance.v3.dto.EncaissementDtos.StatistiquesEncaissementDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.SecurityConfiguration;
import com.bancassurance.v3.security.UserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import io.jsonwebtoken.Claims;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour EncaissementsV1Controller (/api/v1/encaissements).
 * Vérifie : 401/403, idempotence (X-Idempotency-Key), pagination G1, alias legacy /finance/encaissement,
 * statistiques objet nu (G2), routes legacy préservées.
 */
@WebMvcTest(EncaissementsV1Controller.class)
@Import(SecurityConfiguration.class)
@ActiveProfiles("h2")
class EncaissementsV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private EncaissementsController legacyEncaissements;

    @MockitoBean
    private com.bancassurance.v3.service.EncaissementsService encaissementsService;

    @MockitoBean
    private JwtService jwtService;

    private static final String VALID_TOKEN = "Bearer valid.jwt.token";

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private Claims mockClaims(List<String> permissions) {
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("admin");
        when(claims.get("uid", Long.class)).thenReturn(1L);
        when(claims.get("profil", String.class)).thenReturn("ADMIN_SIEGE");
        when(claims.get("agenceId", Long.class)).thenReturn(1L);
        when(claims.get("permissions", List.class)).thenReturn(permissions);
        return claims;
    }

    private EncaissementDto sampleEncaissement() {
        return new EncaissementDto(
            1L, "QUI-2026-ABCDEF", "POL-10", "ENCAISSEMENT_TERME", "ESPECES",
            BigDecimal.valueOf(500.00), "REF-1", LocalDate.now(),
            "EN_COURS", 1L, 1L
        );
    }

    private StatistiquesEncaissementDto sampleStats() {
        return new StatistiquesEncaissementDto(
            25L, BigDecimal.valueOf(10000.00), BigDecimal.valueOf(6000.00), BigDecimal.valueOf(4000.00)
        );
    }

    @Test
    void encaisserSansTokenRenvoie401() throws Exception {
        mockMvc.perform(post("/api/v1/encaissements")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"numeroPolice\":\"POL-10\",\"typeOperation\":\"ENCAISSEMENT_TERME\",\"modePaiement\":\"ESPECES\",\"montant\":500,\"reference\":\"REF-1\",\"dateOperation\":\"2026-12-16\"}"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void encaisserSansPermissionRenvoie403() throws Exception {
        Claims claims = mockClaims(List.of("OTHER_PERMISSION"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        // Valid payload so validation passes and @PreAuthorize check runs
        mockMvc.perform(post("/api/v1/encaissements")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "contratId": "POL-10",
                        "typeOperation": "ENCAISSEMENT_TERME",
                        "modePaiement": "ESPECES",
                        "montant": 500.00,
                        "referenceBancaire": "REF-1",
                        "dateValeur": "2026-12-16"
                    }
                    """))
            .andExpect(status().isForbidden());
    }

    @Test
    void encaisserAvecIdempotencyKeyRetourne201() throws Exception {
        Claims claims = mockClaims(List.of("FINANCE_ENCAISSEMENT", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        EncaissementDto dto = sampleEncaissement();
        when(legacyEncaissements.encaisser(any(EncaissementRequest.class), eq("idem-test-1"), any()))
            .thenReturn(org.springframework.http.ResponseEntity.status(201).body(dto));

        mockMvc.perform(post("/api/v1/encaissements")
                .header("Authorization", VALID_TOKEN)
                .header("X-Idempotency-Key", "idem-test-1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "contratId": "POL-10",
                        "typeOperation": "ENCAISSEMENT_TERME",
                        "modePaiement": "ESPECES",
                        "montant": 500.00,
                        "referenceBancaire": "REF-1",
                        "dateValeur": "2026-12-16"
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(1L))
            .andExpect(jsonPath("$.numeroQuittance").value("QUI-2026-ABCDEF"))
            .andExpect(jsonPath("$.montant").value(500.00));
    }

    @Test
    void encaisserIdempotenceMemeCleRetourneOperationExistante() throws Exception {
        Claims claims = mockClaims(List.of("FINANCE_ENCAISSEMENT", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        EncaissementDto existing = sampleEncaissement();
        when(legacyEncaissements.encaisser(any(EncaissementRequest.class), eq("idem-unique"), any()))
            .thenReturn(org.springframework.http.ResponseEntity.status(201).body(existing))
            .thenReturn(org.springframework.http.ResponseEntity.status(201).body(existing)); // Same response for duplicate

        // Premier appel
        mockMvc.perform(post("/api/v1/encaissements")
                .header("Authorization", VALID_TOKEN)
                .header("X-Idempotency-Key", "idem-unique")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "contratId": "POL-10",
                        "typeOperation": "ENCAISSEMENT_TERME",
                        "modePaiement": "ESPECES",
                        "montant": 500.00,
                        "referenceBancaire": "REF-1",
                        "dateValeur": "2026-12-16"
                    }
                    """))
            .andExpect(status().isCreated());

        // Deuxième appel avec même clé - devrait retourner la même opération
        mockMvc.perform(post("/api/v1/encaissements")
                .header("Authorization", VALID_TOKEN)
                .header("X-Idempotency-Key", "idem-unique")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "contratId": "POL-10",
                        "typeOperation": "ENCAISSEMENT_TERME",
                        "modePaiement": "VIREMENT",
                        "montant": 500.00,
                        "referenceBancaire": "REF-2",
                        "dateValeur": "2026-12-16"
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.numeroQuittance").value("QUI-2026-ABCDEF"));
    }

    @Test
    void aliasFinanceEncaissementFonctionne() throws Exception {
        Claims claims = mockClaims(List.of("FINANCE_ENCAISSEMENT", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        EncaissementDto dto = sampleEncaissement();
        when(legacyEncaissements.encaisserFinance(any(EncaissementRequest.class), any(), any()))
            .thenReturn(org.springframework.http.ResponseEntity.status(201).body(dto));

        mockMvc.perform(post("/api/v1/encaissements/finance/encaissement")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "contratId": "POL-10",
                        "typeOperation": "ENCAISSEMENT_TERME",
                        "modePaiement": "ESPECES",
                        "montant": 500.00,
                        "referenceBancaire": "REF-1",
                        "dateValeur": "2026-12-16"
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.numeroQuittance").value("QUI-2026-ABCDEF"));
    }

    @Test
    void listerAvecPaginationG1() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_REGLEMENTS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        EncaissementDto dto = sampleEncaissement();
        PageResponse<EncaissementDto> legacy = new PageResponse<>(List.of(dto), 0, 25, 1L, 1);
        when(encaissementsService.rechercher(any(), any(), any(), eq(0), eq(25)))
            .thenReturn(legacy);

        mockMvc.perform(get("/api/v1/encaissements")
                .param("page", "1")
                .param("size", "25")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.pageSize").value(25))
            .andExpect(jsonPath("$.totalItems").value(1))
            .andExpect(jsonPath("$.items[0].numeroQuittance").value("QUI-2026-ABCDEF"));

        verify(encaissementsService).rechercher(any(), any(), any(), eq(0), eq(25));
    }

    @Test
    void listerPaginationPage2Size10ConvertitEnPage1Size10() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_REGLEMENTS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        PageResponse<EncaissementDto> legacy = new PageResponse<>(List.of(), 1, 10, 0L, 0);
        when(encaissementsService.rechercher(any(), any(), any(), eq(1), eq(10)))
            .thenReturn(legacy);

        mockMvc.perform(get("/api/v1/encaissements")
                .param("page", "2")
                .param("size", "10")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(2))
            .andExpect(jsonPath("$.pageSize").value(10));

        verify(encaissementsService).rechercher(any(), any(), any(), eq(1), eq(10));
    }

    @Test
    void statistiquesObjetNuG2() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_REGLEMENTS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        StatistiquesEncaissementDto stats = sampleStats();
        when(legacyEncaissements.statistiques(any(), any()))
            .thenReturn(org.springframework.http.ResponseEntity.ok(stats));

        mockMvc.perform(get("/api/v1/encaissements/statistiques")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalEncaissementsTerme").value(10000.00))
            .andExpect(jsonPath("$.nombreOperations").value(25))
            .andExpect(jsonPath("$.totalVersementsLibres").value(6000.00))
            .andExpect(jsonPath("$.totalRemboursements").value(4000.00));
    }
}
