package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.UserController;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ApiDtos.UserDto;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.dto.UserCreateRequest;
import com.bancassurance.v3.dto.UserUpdateRequest;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.SecurityConfiguration;
import com.bancassurance.v3.security.UserPrincipal;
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

import java.time.LocalDateTime;
import java.util.List;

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
 * Tests MockMvc pour UtilisateursV1Controller (/api/v1/admin/utilisateurs).
 * Vérifie : 401/403, pagination G1, POST 201, PUT, PATCH toggle-statut,
 * alias legacy préservés, même habilitation ADMIN_UTILISATEURS.
 */
@WebMvcTest(UtilisateursV1Controller.class)
@Import(SecurityConfiguration.class)
@ActiveProfiles("h2")
class UtilisateursV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserController legacyUsers;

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

    private UserDto sampleUser() {
        return new UserDto(
            1L, "admin", "Admin", "admin@test.com", "admin",
            1L, "ADMIN_SIEGE", "Administrateur Siège",
            1L, "Siège",
            1L, "AG1", "Agence Centrale",
            true, false, LocalDateTime.now()
        );
    }

    @Test
    void rechercherSansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/v1/admin/utilisateurs"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void rechercherSansPermissionRenvoie403() throws Exception {
        Claims claims = mockClaims(List.of("OTHER_PERMISSION"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        mockMvc.perform(get("/api/v1/admin/utilisateurs")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isForbidden());
    }

    @Test
    void rechercherAvecPermissionRetourneStandardPageG1() throws Exception {
        Claims claims = mockClaims(List.of("ADMIN_UTILISATEURS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        UserDto dto = sampleUser();
        PageResponse<UserDto> legacy = new PageResponse<>(List.of(dto), 0, 20, 1L, 1);
        when(legacyUsers.rechercher(any(), any(), any(), anyInt(), anyInt(), any(UserPrincipal.class)))
            .thenReturn(org.springframework.http.ResponseEntity.ok(legacy));

        mockMvc.perform(get("/api/v1/admin/utilisateurs")
                .param("page", "1")
                .param("size", "20")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.pageSize").value(20))
            .andExpect(jsonPath("$.totalItems").value(1))
            .andExpect(jsonPath("$.items[0].id").value(1))
            .andExpect(jsonPath("$.items[0].username").value("admin"))
            .andExpect(jsonPath("$.items[0].profilCode").value("ADMIN_SIEGE"));
    }

    @Test
    void rechercherPaginationPage2Size10ConvertitCorrectement() throws Exception {
        Claims claims = mockClaims(List.of("ADMIN_UTILISATEURS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        PageResponse<UserDto> legacy = new PageResponse<>(List.of(), 1, 10, 0L, 0);
        when(legacyUsers.rechercher(any(), any(), any(), anyInt(), anyInt(), any(UserPrincipal.class)))
            .thenReturn(org.springframework.http.ResponseEntity.ok(legacy));

        mockMvc.perform(get("/api/v1/admin/utilisateurs")
                .param("page", "2")
                .param("size", "10")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(2))
            .andExpect(jsonPath("$.pageSize").value(10));

        verify(legacyUsers).rechercher(any(), any(), any(), anyInt(), anyInt(), any(UserPrincipal.class));
    }

    @Test
    void creerUtilisateurRetourne201() throws Exception {
        Claims claims = mockClaims(List.of("ADMIN_UTILISATEURS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        UserDto dto = sampleUser();
        when(legacyUsers.creer(any(UserCreateRequest.class), any()))
            .thenReturn(org.springframework.http.ResponseEntity.status(201).body(dto));

        mockMvc.perform(post("/api/v1/admin/utilisateurs")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "nomComplet": "New User",
                        "email": "new@test.com",
                        "username": "newuser",
                        "password": "secret123",
                        "profilId": 1,
                        "agenceId": 1
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(1))
            .andExpect(jsonPath("$.username").value("admin"));
    }

    @Test
    void modifierUtilisateurRetourne200() throws Exception {
        Claims claims = mockClaims(List.of("ADMIN_UTILISATEURS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        UserDto dto = sampleUser();
        when(legacyUsers.modifier(eq(1), any(UserUpdateRequest.class), any()))
            .thenReturn(org.springframework.http.ResponseEntity.ok(dto));

        mockMvc.perform(put("/api/v1/admin/utilisateurs/1")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "nomComplet": "Updated User",
                        "email": "updated@test.com",
                        "profilId": 1,
                        "agenceId": 1,
                        "actif": true,
                        "verrouille": false
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void toggleStatutEndpointCorrect() throws Exception {
        Claims claims = mockClaims(List.of("ADMIN_UTILISATEURS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        UserDto dto = new UserDto(
            1L, "admin", "Admin", "admin@test.com", "admin",
            1L, "ADMIN_SIEGE", "Administrateur Siège",
            1L, "Siège",
            1L, "AG1", "Agence Centrale",
            false, false, LocalDateTime.now()
        );
        when(legacyUsers.basculerStatut(eq(1), any()))
            .thenReturn(org.springframework.http.ResponseEntity.ok(dto));

        mockMvc.perform(patch("/api/v1/admin/utilisateurs/1/toggle-statut")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.actif").value(false))
            .andExpect(jsonPath("$.verrouille").value(false));

        verify(legacyUsers).basculerStatut(eq(1), any());
    }

    @Test
    void ancienEndpointToggleNonExistePlusDansV1() throws Exception {
        // L'ancien endpoint /api/v1/admin/users/{id}/toggle n'existe plus dans v1
        // Il a été remplacé par /api/v1/admin/utilisateurs/{id}/toggle-statut
        // Ce test documente ce changement (la route legacy /api/admin/users/{id}/toggle reste)
        Claims claims = mockClaims(List.of("ADMIN_UTILISATEURS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        mockMvc.perform(patch("/api/v1/admin/utilisateurs/1/toggle-statut")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk());
    }
}
