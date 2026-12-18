package com.bancassurance.v3.controller;

import com.bancassurance.v3.entity.MrhProposition;
import com.bancassurance.v3.repository.MrhPropositionRepository;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests de sécurité du contrôleur MrhController (/api/v1/mrh/propositions).
 * Vérifie : 401 sans token, 403 sans permission CONSULTATION_CONTRATS, 200 avec.
 */
@WebMvcTest(MrhController.class)
@Import(com.bancassurance.v3.security.SecurityConfiguration.class)
@ActiveProfiles("h2")
class MrhPropositionsSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private MrhPropositionRepository repository;

    @MockitoBean
    private com.bancassurance.v3.security.JwtService jwtService;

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
    void sans_token_renvoie_401() throws Exception {
        mockMvc.perform(get("/api/v1/mrh/propositions"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void sans_permission_renvoie_403() throws Exception {
        Claims claims = mockClaims(List.of("AUTRE_PERMISSION"));
        when(jwtService.parseToken(anyString())).thenReturn(claims);

        mockMvc.perform(get("/api/v1/mrh/propositions")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isForbidden());
    }

    @Test
    void avec_permission_renvoie_200() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken(anyString())).thenReturn(claims);
        when(repository.findAll()).thenReturn(List.of(new MrhProposition()));

        mockMvc.perform(get("/api/v1/mrh/propositions")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk());
    }
}
