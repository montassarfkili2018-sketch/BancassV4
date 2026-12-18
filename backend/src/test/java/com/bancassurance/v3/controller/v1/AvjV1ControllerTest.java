package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.AvenirJeunesseController;
import com.bancassurance.v3.dto.AvjDtos.AvjAdherentCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjAdherentDto;
import com.bancassurance.v3.dto.AvjDtos.AvjContratCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjContratDto;
import com.bancassurance.v3.dto.AvjDtos.AvjContratPage;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisCreateRequest;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisDto;
import com.bancassurance.v3.dto.AvjDtos.AvjDevisPage;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.SecurityConfiguration;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.AvjService;
import com.bancassurance.v3.service.AvjTarifService;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests du contrôleur Avenir Jeunesse (AVJ) — Legacy-First.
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
@WebMvcTest(AvenirJeunesseController.class)
@ActiveProfiles("h2")
@Import(SecurityConfiguration.class)
class AvjV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AvjService avjService;

    @MockitoBean
    private AvjTarifService tarifService;

    @MockitoBean
    private JwtService jwtService;

    private UserPrincipal adminPrincipal;
    private UserPrincipal readOnlyPrincipal;
    private UserPrincipal noCreatePermPrincipal;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void authAs(UserPrincipal principal) {
        List<SimpleGrantedAuthority> authorities = principal.permissions().stream()
            .map(SimpleGrantedAuthority::new).toList();
        UsernamePasswordAuthenticationToken auth =
            new UsernamePasswordAuthenticationToken(principal, null, authorities);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    private UserPrincipal admin() {
        return new UserPrincipal(1L, "admin", "ADMIN", 1L,
            List.of("SOUSCRIPTION_CREATE", "CONSULTATION_CONTRATS"));
    }

    private UserPrincipal readOnly() {
        return new UserPrincipal(2L, "agent", "AGENCE", 2L,
            List.of("CONSULTATION_CONTRATS"));
    }

    private UserPrincipal noCreatePerm() {
        return new UserPrincipal(3L, "user", "AGENCE", 3L,
            List.of("SOME_OTHER_PERM"));
    }

    private AvjDevisDto sampleDevisDto() {
        return new AvjDevisDto(
            1L, "PROP-001", new BigDecimal("10000"), new BigDecimal("500"),
            new BigDecimal("550.000"), LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31),
            LocalDateTime.now(), LocalDateTime.now(), "BROUILLON", "Tunis", "POL-001",
            1L, 1L, 1L, 1L, "AVJ"
        );
    }

    private AvjContratDto sampleContratDto() {
        return new AvjContratDto(
            1L, "ADH-001", 1L, new BigDecimal("10000"), new BigDecimal("500"),
            new BigDecimal("550"), LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31),
            LocalDateTime.now(), LocalDateTime.now(), "VALIDE", "Tunis", "POL-001",
            1L, 1L, 1L, 1L, "AVJ"
        );
    }

    private AvjAdherentDto sampleAdherentDto() {
        return new AvjAdherentDto(
            1L, "DOE", "John", "ID-001", "MAT-001",
            LocalDate.of(1990, 1, 1), LocalDateTime.now(),
            "5551234", "CNI", "M",
            "123 Rue Test", "1000", "Tunis", "Tunis", "001",
            1L, 1L, 1L, 1L, 1L
        );
    }

    // ------------------------------------------------------------ POST /devis

    @Test
    void creerDevisSansTokenRenvoie401() throws Exception {
        // anonymous activé → pas de contexte = 401 (HttpStatusEntryPoint), pas 403.
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
            "PROP-001", new BigDecimal("10000"), new BigDecimal("500"), new BigDecimal("500"),
            LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31),
            "BROUILLON", "Tunis", "POL-001", 1L, 1L, 1L, 1L
        );
        mockMvc.perform(post("/api/avj/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void creerDevisAvecPermissionRetourne201() throws Exception {
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
            "PROP-001", new BigDecimal("10000"), new BigDecimal("500"), new BigDecimal("500"),
            LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31),
            "BROUILLON", "Tunis", "POL-001", 1L, 1L, 1L, 1L
        );
        AvjDevisDto expected = sampleDevisDto();
        when(avjService.creerDevis(eq(request), any(UserPrincipal.class))).thenReturn(expected);
        authAs(admin());

        mockMvc.perform(post("/api/avj/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.idProposition").value(1L))
            .andExpect(jsonPath("$.nProposition").value("PROP-001"))
            .andExpect(jsonPath("$.primeTot").value(550.000))
            .andExpect(jsonPath("$.typeAbonnement").value("AVJ"));
    }

    @Test
    void creerDevisSansPermissionRetourne403() throws Exception {
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
            "PROP-001", new BigDecimal("10000"), new BigDecimal("500"), new BigDecimal("500"),
            LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31),
            "BROUILLON", "Tunis", "POL-001", 1L, 1L, 1L, 1L
        );
        authAs(noCreatePerm());
        mockMvc.perform(post("/api/avj/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
            .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------ GET /devis

    @Test
    void listerDevisSansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/avj/devis"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void listerDevisAvecPermissionRetournePage() throws Exception {
        AvjDevisDto devis = sampleDevisDto();
        AvjDevisPage page = new AvjDevisPage(List.of(devis), 1L, 1, 10, 1);
        when(avjService.listerDevis(any(UserPrincipal.class), eq(1), eq(10))).thenReturn(page);
        authAs(readOnly());

        mockMvc.perform(get("/api/avj/devis")
                .param("page", "1")
                .param("size", "10"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.devis[0].nProposition").value("PROP-001"))
            .andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void listerDevisSansPermissionRetourne403() throws Exception {
        AvjDevisPage page = new AvjDevisPage(List.of(), 0L, 1, 10, 0);
        when(avjService.listerDevis(any(UserPrincipal.class), eq(1), eq(10))).thenReturn(page);
        authAs(noCreatePerm());
        mockMvc.perform(get("/api/avj/devis")
                .param("page", "1")
                .param("size", "10"))
            .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------ GET /devis/{idProposition}

    @Test
    void getDevisAvecPermissionRetourneDevis() throws Exception {
        AvjDevisDto devis = sampleDevisDto();
        when(avjService.getDevis(eq(1L), any(UserPrincipal.class))).thenReturn(devis);
        authAs(readOnly());

        mockMvc.perform(get("/api/avj/devis/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.idProposition").value(1L))
            .andExpect(jsonPath("$.nProposition").value("PROP-001"));
    }

    // ------------------------------------------------------------ POST /devis/tarifier

    @Test
    void tariferDevisAvecPermissionRetournePrime() throws Exception {
        AvjDevisCreateRequest request = new AvjDevisCreateRequest(
            "PROP-001", new BigDecimal("10000"), new BigDecimal("500"), new BigDecimal("500"),
            LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31),
            "BROUILLON", "Tunis", "POL-001", 1L, 1L, 1L, 1L
        );
        when(tarifService.calculerPrime(eq(request))).thenReturn(new BigDecimal("550.000"));
        authAs(admin());

        mockMvc.perform(post("/api/avj/devis/tarifier")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$").value(550.000));
    }

    // ------------------------------------------------------------ POST /devis/{idProposition}/contrat

    @Test
    void creerContratFromDevisSansPermissionRetourne403() throws Exception {
        authAs(noCreatePerm());
        mockMvc.perform(post("/api/avj/devis/1/contrat")
                .with(csrf()))
            .andExpect(status().isForbidden());
    }

    @Test
    void creerContratFromDevisAvecPermissionRetourne201() throws Exception {
        AvjContratDto expected = sampleContratDto();
        when(avjService.creerContratFromDevis(eq(1L), any(UserPrincipal.class))).thenReturn(expected);
        authAs(admin());

        mockMvc.perform(post("/api/avj/devis/1/contrat")
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.idAdhesion").value(1L))
            .andExpect(jsonPath("$.nAdhesion").value("ADH-001"));
    }

    // ------------------------------------------------------------ POST /contrats

    @Test
    void creerContratAvecPermissionRetourne201() throws Exception {
        AvjContratCreateRequest request = new AvjContratCreateRequest(
            "ADH-001", 1L, new BigDecimal("10000"), new BigDecimal("500"), new BigDecimal("550"),
            LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31),
            "VALIDE", "Tunis", "POL-001", 1L, 1L, 1L, 1L
        );
        AvjContratDto expected = sampleContratDto();
        when(avjService.creerContrat(eq(request), any(UserPrincipal.class))).thenReturn(expected);
        authAs(admin());

        mockMvc.perform(post("/api/avj/contrats")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.idAdhesion").value(1L))
            .andExpect(jsonPath("$.nAdhesion").value("ADH-001"));
    }

    // ------------------------------------------------------------ GET /contrats

    @Test
    void listerContratsAvecPermissionRetournePage() throws Exception {
        AvjContratDto contrat = sampleContratDto();
        AvjContratPage page = new AvjContratPage(List.of(contrat), 1L, 1, 10, 1);
        when(avjService.listerContrats(any(UserPrincipal.class), eq(1), eq(10))).thenReturn(page);
        authAs(readOnly());

        mockMvc.perform(get("/api/avj/contrats")
                .param("page", "1")
                .param("size", "10"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.contrats[0].nAdhesion").value("ADH-001"))
            .andExpect(jsonPath("$.totalItems").value(1));
    }

    // ------------------------------------------------------------ GET /contrats/{idAdhesion}

    @Test
    void getContratAvecPermissionRetourneContrat() throws Exception {
        AvjContratDto contrat = sampleContratDto();
        when(avjService.getContrat(eq(1L), any(UserPrincipal.class))).thenReturn(contrat);
        authAs(readOnly());

        mockMvc.perform(get("/api/avj/contrats/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.idAdhesion").value(1L))
            .andExpect(jsonPath("$.nAdhesion").value("ADH-001"));
    }

    // ------------------------------------------------------------ POST /adherents

    @Test
    void creerAdherentAvecPermissionRetourne201() throws Exception {
        AvjAdherentCreateRequest request = new AvjAdherentCreateRequest(
            "DOE", "John", "ID-001", "MAT-001",
            LocalDate.of(1990, 1, 1),
            "5551234", "CNI", "M",
            "123 Rue Test", "1000", "Tunis", "Tunis", "001",
            1L, 1L, 1L, 1L, 1L
        );
        AvjAdherentDto expected = sampleAdherentDto();
        when(avjService.creerAdherent(eq(request), any(UserPrincipal.class))).thenReturn(expected);
        authAs(admin());

        mockMvc.perform(post("/api/avj/adherents")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.idAdherent").value(1L))
            .andExpect(jsonPath("$.nomAdherent").value("DOE"))
            .andExpect(jsonPath("$.prenomAdherent").value("John"));
    }

    // ------------------------------------------------------------ GET /devis/{idProposition}/adherents

    @Test
    void listerAdherentsDevisAvecPermissionRetourneListe() throws Exception {
        AvjAdherentDto adherent = sampleAdherentDto();
        when(avjService.listerAdherentsDevis(eq(1L))).thenReturn(List.of(adherent));
        authAs(readOnly());

        mockMvc.perform(get("/api/avj/devis/1/adherents"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].idAdherent").value(1L))
            .andExpect(jsonPath("$[0].nomAdherent").value("DOE"));
    }

    // ------------------------------------------------------------ GET /contrats/{idAdhesion}/adherents

    @Test
    void listerAdherentsContratAvecPermissionRetourneListe() throws Exception {
        AvjAdherentDto adherent = sampleAdherentDto();
        when(avjService.listerAdherentsContrat(eq(1L))).thenReturn(List.of(adherent));
        authAs(readOnly());

        mockMvc.perform(get("/api/avj/contrats/1/adherents"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].idAdherent").value(1L))
            .andExpect(jsonPath("$[0].nomAdherent").value("DOE"));
    }
}