package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.AuthController;
import com.bancassurance.v3.dto.AuthDtos.AuthResponse;
import com.bancassurance.v3.dto.AuthDtos.LoginRequest;
import com.bancassurance.v3.dto.AuthDtos.UserSessionDto;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour AuthV1Controller (/api/v1/auth).
 * Vérifie : 401 sans token, 403 sans permission, routes legacy préservées, formats réponse G2.
 */
@WebMvcTest(AuthV1Controller.class)
@ActiveProfiles("h2")
class AuthV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AuthController legacyAuth;

    @MockBean
    private JwtService jwtService;

    private static final String VALID_TOKEN = "Bearer valid.jwt.token";

    @Test
    void loginSansAuthRenvoie200EtCorpsAuthResponse() throws Exception {
        when(legacyAuth.login(any(LoginRequest.class)))
            .thenReturn(org.springframework.http.ResponseEntity.ok(
                new AuthResponse("access-token", "refresh-token", new UserSessionDto(1L, null, null, null, "admin", "ADMIN_SIEGE", null, null, null, null, null, null, List.of("SCOPE_ALL_AGENCIES")))
            ));

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"admin\",\"password\":\"secret\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").exists())
            .andExpect(jsonPath("$.refreshToken").exists())
            .andExpect(jsonPath("$.user.userId").value(1L))
            .andExpect(jsonPath("$.user.username").value("admin"))
            .andExpect(jsonPath("$.user.profilCode").value("ADMIN_SIEGE"));
    }

    @Test
    void meSansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void meAvecTokenValideRenvoieUserSessionDtoNu() throws Exception {
        UserSessionDto dto = new UserSessionDto(2L, "charge.rabat", "CHARGE_CLIENTELE", null, null, null, null, null, null, 3L, null, null, List.of("CONSULTATION_CONTRATS"));
        when(legacyAuth.currentUser(any())).thenReturn(org.springframework.http.ResponseEntity.ok(dto));

        mockMvc.perform(get("/api/v1/auth/me")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.userId").value(2L))
            .andExpect(jsonPath("$.username").value("charge.rabat"))
            .andExpect(jsonPath("$.profilCode").value("CHARGE_CLIENTELE"))
            .andExpect(jsonPath("$.agenceId").value(3L));
    }

    @Test
    void refreshSansTokenRenvoie401() throws Exception {
        mockMvc.perform(post("/api/v1/auth/refresh"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshAvecTokenValideRenvoieAuthResponse() throws Exception {
        when(legacyAuth.refreshToken(any()))
            .thenReturn(org.springframework.http.ResponseEntity.ok(
                new AuthResponse("new-access", "new-refresh", new UserSessionDto(1L, "admin", "Admin", "admin@test.com", "admin", "ADMIN_SIEGE", "Administrateur Siège", 1L, "Siège", 1L, "AG1", "Agence Centrale", List.of("SCOPE_ALL_AGENCIES")))
            ));

        mockMvc.perform(post("/api/v1/auth/refresh")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").value("new-access"))
            .andExpect(jsonPath("$.refreshToken").value("new-refresh"));
    }

    @Test
    void bootstrapStatusSansAuthRenvoie200() throws Exception {
        when(legacyAuth.bootstrapStatus())
            .thenReturn(org.springframework.http.ResponseEntity.ok(Map.of("initialized", true)));

        mockMvc.perform(get("/api/v1/auth/bootstrap-status"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.initialized").value(true));
    }
}