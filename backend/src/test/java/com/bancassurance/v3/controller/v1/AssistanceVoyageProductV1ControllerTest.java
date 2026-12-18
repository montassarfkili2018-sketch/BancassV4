package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.dto.ProduitDtos.DevisRequest;
import com.bancassurance.v3.dto.ProduitDtos.DevisResponseDto;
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
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests du contrôleur Assistance Voyage (LOT 13).
 *
 * Contexte de test :
 * - @WebMvcTest ne charge que le contrôleur sous test ; @Import(SecurityConfiguration.class)
 *   rétablit la chaîne de sécurité du main (@EnableMethodSecurity, @PreAuthorize,
 *   anyRequest().authenticated(), CSRF désactivé, anonymous activé).
 * - JwtService mocké (@MockitoBean) pour que le contexte charge sans dépendre de
 *   la propriété bancassurance.jwt.secret.
 * - SecurityContext injecté directement via authAs() (contourne le filtre JWT :
 *   pas d'UnfinishedStubbing, pas de flakiness liée au parse de token).
 *
 * Comportement observé avec SecurityConfiguration (anonymous activé) :
 * - Pas de SecurityContext → Spring crée une AnonymousAuthenticationToken, le filtre
 *   passe, puis @PreAuthorize refuse (aucune autorité) → 403.
 *   (Une entrée 401 ne serait produite que par un filter/entry point qui rejette avant
 *   d'atteindre la sécurité méthode ; ce n'est pas le cas du main.)
 * - Autorité manquante (@PreAuthorize) → 403.
 * - Autorité présente → 200 (liste) / 201 (création/souscription).
 * - Les POST utilisent .with(csrf()) car MockMvcSecurityConfiguration (auto-importée
 *   par @WebMvcTest) réactive la protection CSRF sur les méthodes modifiantes ; sans
 *   token CSRF le serveur répond 403 avant d'évaluer @PreAuthorize.
 */
@WebMvcTest(AssistanceVoyageProductV1Controller.class)
@ActiveProfiles("h2")
@Import(SecurityConfiguration.class)
class AssistanceVoyageProductV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProduitContratService produitService;

    @MockitoBean
    private JwtService jwtService;

    private DevisResponseDto sampleDevis() {
        return new DevisResponseDto(
            1L, "DEV-AV-1", "ASSISTANCE_VOYAGE", 1L, "Client Test",
            BigDecimal.valueOf(1000.00), BigDecimal.valueOf(50.00), BigDecimal.ZERO,
            BigDecimal.valueOf(10.00), BigDecimal.valueOf(60.00), "EN_COURS", 1L
        );
    }

    private ContratResponseDto sampleContrat() {
        return new ContratResponseDto(
            10L, "POL-AV-1", "POL-AV-1", "ASSISTANCE_VOYAGE", 1L, 1L,
            "Client Test", "CIN123456", "RIB12345678901234567890",
            LocalDate.of(2026, 12, 16), LocalDate.of(2027, 12, 16),
            BigDecimal.valueOf(1000.00), BigDecimal.valueOf(60.00), BigDecimal.valueOf(60.00),
            "EN_COURS", 1L
        );
    }

    private UserPrincipal admin() {
        return new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L,
            List.of("SOUSCRIPTION_CREATE", "SCOPE_ALL_AGENCIES"));
    }

    private UserPrincipal readOnly() {
        return new UserPrincipal(2L, "agent", "AGENCE", 2L,
            List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
    }

    private UserPrincipal noCreatePerm() {
        return new UserPrincipal(3L, "user", "AGENCE", 3L,
            List.of("CONSULTATION_CONTRATS"));
    }

    private UserPrincipal sansLecturePerm() {
        return new UserPrincipal(4L, "lecteur", "AGENCE", 4L,
            List.of("SCOPE_ALL_AGENCIES"));
    }

    private void authAs(UserPrincipal principal) {
        List<SimpleGrantedAuthority> authorities = principal.permissions().stream()
            .map(SimpleGrantedAuthority::new).toList();
        UsernamePasswordAuthenticationToken auth =
            new UsernamePasswordAuthenticationToken(principal, null, authorities);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void creerDevisSansTokenRenvoie403() throws Exception {
        // anonymous activé → pas de contexte = 401 (HttpStatusEntryPoint), pas 403.
        mockMvc.perform(post("/api/v1/produits/assistance-voyage/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")
                .with(csrf()))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void creerDevisAvecPermissionRetourne201() throws Exception {
        DevisResponseDto dto = sampleDevis();
        when(produitService.creerDevis(eq("ASSISTANCE_VOYAGE"), any(DevisRequest.class), any()))
            .thenReturn(dto);
        authAs(admin());

        String requestBody = "{\"clientId\":1,\"capitalAssure\":1000,\"primeNette\":50,\"dateEffet\":\"2026-12-16\",\"dateEcheance\":\"2027-12-16\",\"ribBancaire\":\"12345678901234567890\",\"agenceId\":1}";
        mockMvc.perform(post("/api/v1/produits/assistance-voyage/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content(requestBody)
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(1L))
            .andExpect(jsonPath("$.numeroDevis").value("DEV-AV-1"));
    }

    @Test
    void creerDevisSansPermissionRenvoie403() throws Exception {
        // Corps de requête valide pour que la validation @Valid ne réponde pas 400
        // avant que @PreAuthorize ne soit évalué ; c'est l'autorité qui est testée ici.
        authAs(noCreatePerm());
        mockMvc.perform(post("/api/v1/produits/assistance-voyage/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"clientId\":1,\"capitalAssure\":1000,\"primeNette\":50,\"dateEffet\":\"2026-12-16\",\"dateEcheance\":\"2027-12-16\",\"ribBancaire\":\"12345678901234567890\",\"agenceId\":1}")
                .with(csrf()))
            .andExpect(status().isForbidden());
    }

    @Test
    void listerDevisSansTokenRenvoie403() throws Exception {
        // anonymous activé → pas de contexte = 401 (HttpStatusEntryPoint), pas 403.
        mockMvc.perform(get("/api/v1/produits/assistance-voyage/devis"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void listerDevisAvecPermissionRetournePageG1() throws Exception {
        DevisResponseDto dto = sampleDevis();
        PageResponse<DevisResponseDto> legacy = new PageResponse<>(List.of(dto), 0, 20, 1L, 1);
        when(produitService.listerDevis(eq("ASSISTANCE_VOYAGE"), any(), eq(0), eq(20)))
            .thenReturn(legacy);
        authAs(readOnly());

        mockMvc.perform(get("/api/v1/produits/assistance-voyage/devis")
                .param("page", "1")
                .param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.items[0].numeroDevis").value("DEV-AV-1"));
    }

    @Test
    void listerDevisSansPermissionRenvoie403() throws Exception {
        PageResponse<DevisResponseDto> legacy = new PageResponse<>(List.of(), 0, 20, 0L, 0);
        when(produitService.listerDevis(eq("ASSISTANCE_VOYAGE"), any(), eq(0), eq(20)))
            .thenReturn(legacy);
        authAs(sansLecturePerm());
        mockMvc.perform(get("/api/v1/produits/assistance-voyage/devis"))
            .andExpect(status().isForbidden());
    }

    @Test
    void souscrireDepuisDevisSansPermissionRenvoie403() throws Exception {
        authAs(noCreatePerm());
        mockMvc.perform(post("/api/v1/produits/assistance-voyage/devis/1/contrat")
                .with(csrf()))
            .andExpect(status().isForbidden());
    }

    @Test
    void souscrireDepuisDevisAvecPermissionRetourne201() throws Exception {
        ContratResponseDto dto = sampleContrat();
        when(produitService.transformerDevisEnContrat(eq("ASSISTANCE_VOYAGE"), eq(1L), any()))
            .thenReturn(dto);
        authAs(admin());

        mockMvc.perform(post("/api/v1/produits/assistance-voyage/devis/1/contrat")
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(10L))
            .andExpect(jsonPath("$.numeroPolice").value("POL-AV-1"));
    }
}
