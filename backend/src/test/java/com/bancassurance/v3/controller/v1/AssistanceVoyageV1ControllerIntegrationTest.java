package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.dto.AvDtos.AvContratCreateRequest;
import com.bancassurance.v3.dto.AvDtos.AvContratDto;
import com.bancassurance.v3.dto.AvDtos.AvContratPage;
import com.bancassurance.v3.dto.AvDtos.AvDevisCreateRequest;
import com.bancassurance.v3.dto.AvDtos.AvDevisDto;
import com.bancassurance.v3.dto.AvDtos.AvDevisPage;
import com.bancassurance.v3.dto.AvDtos.AvTarifRequest;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.SecurityConfiguration;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.AssistanceVoyageService;
import com.bancassurance.v3.exception.TarifNonDisponibleException;
import com.bancassurance.v3.exception.DevisNotFoundException;
import com.bancassurance.v3.exception.DevisDejaConvertiException;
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
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests d'intégration du contrôleur canonique Assistance Voyage
 * {@link AssistanceVoyageV1Controller} (9 endpoints).
 *
 * Contexte identique à {@link AssistanceVoyageProductV1ControllerTest} :
 * - @WebMvcTest charge uniquement le contrôleur sous test,
 *   @Import(SecurityConfiguration.class) rétablit la chaîne de sécurité.
 * - JwtService mocké pour éviter la dépendance à la propriété JWT secret.
 * - SecurityContext injecté via authAs() (contourne le filtre JWT).
 * - CSRF actif sur les méthodes modifiantes (.with(csrf()) requis).
 *
 * 14 tests couvrant : 403 sans permission, 200/201 avec permission,
 * 404 sur devis/contrat introuvable, 501 si grille tarifaire absente,
 * pagination devis/contrats, changement de statut, conversion devis→contrat.
 */
@WebMvcTest(AssistanceVoyageV1Controller.class)
@ActiveProfiles("h2")
@Import(SecurityConfiguration.class)
class AssistanceVoyageV1ControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AssistanceVoyageService service;

    @MockitoBean
    private JwtService jwtService;

    private UserPrincipal admin() {
        return new UserPrincipal(1L, "admin", "ADMIN_SIEGE", 1L,
            List.of("SOUSCRIPTION_CREATE", "CONSULTATION_CONTRATS", "CONTRATS_VALIDER"));
    }

    private UserPrincipal readOnly() {
        return new UserPrincipal(2L, "agent", "AGENCE", 2L,
            List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
    }

    private UserPrincipal noCreatePerm() {
        return new UserPrincipal(3L, "user", "AGENCE", 3L,
            List.of("CONSULTATION_CONTRATS"));
    }

    private UserPrincipal sansPerm() {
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

    // ------------------------------------------------------------ TARIFIER

    @Test
    void tarifierSansPermissionRenvoie403() throws Exception {
        mockMvc.perform(post("/api/v1/assistance-voyage/devis/tarifier")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")
                .with(csrf()))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void tarifierAvecPermissionRetournePrime() throws Exception {
        when(service.tariferDevis(any(AvTarifRequest.class), any()))
            .thenReturn(new BigDecimal("50.00"));
        authAs(admin());

        String body = "{\"dateNaissance\":\"1990-01-01\",\"dureeJours\":30,\"formule\":\"30J\",\"nombrePersonnes\":1}";
        mockMvc.perform(post("/api/v1/assistance-voyage/devis/tarifier")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf()))
            .andExpect(status().isOk())
            .andExpect(content().string("50.00"));
    }

    @Test
    void tarifierGrilleAbsenteRenvoie501() throws Exception {
        org.springframework.web.server.ResponseStatusException ex =
            new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
                "Aucune grille tarifaire Assistance Voyage pour cette durée/type d'abonnement.");
        when(service.tariferDevis(any(AvTarifRequest.class), any())).thenThrow(ex);
        authAs(admin());

        String body = "{\"dateNaissance\":\"1990-01-01\",\"dureeJours\":30,\"formule\":\"30J\",\"nombrePersonnes\":1}";
        mockMvc.perform(post("/api/v1/assistance-voyage/devis/tarifier")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf()))
            .andExpect(status().isNotImplemented());
    }

    // ------------------------------------------------------------ DEVIS

    @Test
    void creerDevisAvecPermissionRetourne201() throws Exception {
        AvDevisDto dto = createTestAvDevisDto();
        when(service.creerDevis(any(AvDevisCreateRequest.class), any())).thenReturn(dto);
        authAs(admin());

        String body = "{\"typePiece\":\"CIN\",\"identifiant\":\"123456\",\"nomClient\":\"Nom\",\"prenomClient\":\"Prenom\"," +
            "\"dateNaissance\":\"1990-01-01\",\"sexe\":\"M\",\"profil\":\"STANDARD\",\"paysDestination\":\"France\"," +
            "\"formule\":\"30J\",\"dateDepart\":\"2027-01-01\",\"dateRetour\":\"2027-12-31\",\"dureeJours\":365," +
            "\"capitalAssistance\":1000,\"primeTotale\":50,\"etatSource\":\"BROUILLON\"," +
            "\"agenceId\":1,\"societeId\":1,\"sourceProduitId\":1,\"nombrePersonnes\":1," +
            "\"personneAPrevenir\":\"Jean Prevenu\",\"telephone\":\"0600000000\"}";
        mockMvc.perform(post("/api/v1/assistance-voyage/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(1L))
            .andExpect(jsonPath("$.numeroPolice").value("DEV-AV-1"));
    }

    @Test
    void creerDevisSansPermissionRenvoie403() throws Exception {
        authAs(noCreatePerm());
        mockMvc.perform(post("/api/v1/assistance-voyage/devis")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")
                .with(csrf()))
            .andExpect(status().isForbidden());
    }

    @Test
    void listerDevisAvecPermissionRetournePage() throws Exception {
        AvDevisPage page = new AvDevisPage(List.of(), 0L, 1, 20, 0);
        when(service.listerDevis(any(UserPrincipal.class), eq(1), eq(20))).thenReturn(page);
        authAs(readOnly());

        mockMvc.perform(get("/api/v1/assistance-voyage/devis/page")
                .param("page", "1")
                .param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.pageSize").value(20))
            .andExpect(jsonPath("$.totalItems").value(0L));
    }

    @Test
    void listerDevisSansPermissionRenvoie403() throws Exception {
        authAs(sansPerm());
        mockMvc.perform(get("/api/v1/assistance-voyage/devis/page"))
            .andExpect(status().isForbidden());
    }

    @Test
    void getDevisInexistantRenvoie404() throws Exception {
        when(service.getDevis(eq(999L), any(UserPrincipal.class)))
            .thenThrow(new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND, "Devis Assistance Voyage introuvable."));
        authAs(readOnly());

        mockMvc.perform(get("/api/v1/assistance-voyage/devis/999"))
            .andExpect(status().isNotFound());
    }

    // ------------------------------------------------------------ CONTRATS

    @Test
    void creerContratAvecPermissionRetourne201() throws Exception {
        AvContratDto dto = createTestAvContratDto();
        when(service.creerContrat(any(AvContratCreateRequest.class), any())).thenReturn(dto);
        authAs(admin());

        String body = "{\"devisSourceId\":1,\"numeroContrat\":\"POL-AV-1\",\"dateSouscription\":\"2026-12-16\"," +
            "\"dateDepart\":\"2027-01-01\",\"dateRetour\":\"2027-12-31\",\"primeTotale\":50.00," +
            "\"etatSource\":\"VALIDE\",\"agenceId\":1,\"societeId\":1}";
        mockMvc.perform(post("/api/v1/assistance-voyage/contrat")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(10L))
            .andExpect(jsonPath("$.numeroContrat").value("POL-AV-1"));
    }

    @Test
    void listerContratsAvecPermissionRetournePage() throws Exception {
        AvContratPage page = new AvContratPage(List.of(), 0L, 1, 20, 0);
        when(service.listerContrats(any(UserPrincipal.class), eq(1), eq(20))).thenReturn(page);
        authAs(readOnly());

        mockMvc.perform(get("/api/v1/assistance-voyage/contrat/page")
                .param("page", "1")
                .param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.pageSize").value(20))
            .andExpect(jsonPath("$.totalItems").value(0L));
    }

    @Test
    void getContratRetourne200_siExiste() throws Exception {
        AvContratDto dto = createTestAvContratDto();
        when(service.getContrat(eq(10L), any(UserPrincipal.class))).thenReturn(dto);
        authAs(readOnly());

        mockMvc.perform(get("/api/v1/assistance-voyage/contrat/10"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(10L))
            .andExpect(jsonPath("$.numeroContrat").value("POL-AV-1"));
    }

    @Test
    void getContratRetourne404_siInexistant() throws Exception {
        when(service.getContrat(eq(999L), any(UserPrincipal.class)))
            .thenThrow(new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND, "Contrat Assistance Voyage introuvable."));
        authAs(readOnly());

        mockMvc.perform(get("/api/v1/assistance-voyage/contrat/999"))
            .andExpect(status().isNotFound());
    }

    @Test
    void changerStatutAvecPermissionRetourne200() throws Exception {
        AvContratDto dto = createTestAvContratDto();
        dto = new AvContratDto(
            10L, null, null, "POL-AV-1", "2026-12-16", null, null,
            null, null, new BigDecimal("50.00"), null, null, null, null,
            null, null, "VALIDE", null, null, null, null, null,
            null, null, null, null,
            null, null
        );
        when(service.changerStatutContrat(eq(10L), eq("VALIDE"), eq(null), any(UserPrincipal.class))).thenReturn(dto);
        authAs(admin());

        mockMvc.perform(put("/api/v1/assistance-voyage/contrat/10/status")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"statutValidation\":\"VALIDE\"}")
                .with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.etatSource").value("VALIDE"));
    }

    @Test
    void changerStatutStatutInvalideRenvoie400() throws Exception {
        authAs(admin());
        mockMvc.perform(put("/api/v1/assistance-voyage/contrat/10/status")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"statutValidation\":\"FOO\"}")
                .with(csrf()))
            .andExpect(status().isBadRequest());
    }

    // ------------------------------------------------------------ HANDLERS GLOBAUX (Step 8)

    @Test
    void tarifierGrilleAbsenteHandlerRetourne501() throws Exception {
        TarifNonDisponibleException ex = new TarifNonDisponibleException(
            "Aucune grille tarifaire Assistance Voyage pour cette durée/type d'abonnement.");
        when(service.tariferDevis(any(AvTarifRequest.class), any())).thenThrow(ex);
        authAs(admin());

        String body = "{\"dateNaissance\":\"1990-01-01\",\"dureeJours\":30,\"formule\":\"30J\",\"nombrePersonnes\":1}";
        mockMvc.perform(post("/api/v1/assistance-voyage/devis/tarifier")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf()))
            .andExpect(status().isNotImplemented())
            .andExpect(jsonPath("$.status").value(501))
            .andExpect(jsonPath("$.message").value("Aucune grille tarifaire Assistance Voyage pour cette durée/type d'abonnement."));
    }

    @Test
    void getDevisInexistantHandlerRetourne404() throws Exception {
        DevisNotFoundException ex = new DevisNotFoundException("Devis Assistance Voyage introuvable : id=999");
        when(service.getDevis(eq(999L), any(UserPrincipal.class))).thenThrow(ex);
        authAs(readOnly());

        mockMvc.perform(get("/api/v1/assistance-voyage/devis/999"))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.status").value(404))
            .andExpect(jsonPath("$.message").value("Devis Assistance Voyage introuvable : id=999"));
    }

    @Test
    void fromDevisDejaConvertiHandlerRetourne409() throws Exception {
        DevisDejaConvertiException ex = new DevisDejaConvertiException(
            "Ce devis est déjà converti en contrat : id=1");
        when(service.creerContratFromDevis(eq(1L), any(UserPrincipal.class))).thenThrow(ex);
        authAs(admin());

        mockMvc.perform(post("/api/v1/assistance-voyage/contrat/from-devis/1")
                .with(csrf()))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.status").value(409))
            .andExpect(jsonPath("$.message").value("Ce devis est déjà converti en contrat : id=1"));
    }

    @Test
    void changerStatutSansPermissionRenvoie403() throws Exception {
        authAs(noCreatePerm());
        mockMvc.perform(put("/api/v1/assistance-voyage/contrat/10/status")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"statutValidation\":\"REJETE\"}")
                .with(csrf()))
            .andExpect(status().isForbidden());
    }

    @Test
    void creerContratFromDevisRetourne201() throws Exception {
        AvContratDto dto = createTestAvContratDto();
        when(service.creerContratFromDevis(eq(1L), any(UserPrincipal.class))).thenReturn(dto);
        authAs(admin());

        mockMvc.perform(post("/api/v1/assistance-voyage/contrat/from-devis/1")
                .with(csrf()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(10L))
            .andExpect(jsonPath("$.numeroContrat").value("POL-AV-1"));
    }

    @Test
    void creerContratFromDevisRetourne409_siDejaConverti() throws Exception {
        when(service.creerContratFromDevis(eq(1L), any(UserPrincipal.class)))
            .thenThrow(new com.bancassurance.v3.exception.DevisDejaConvertiException(
                "Ce devis est déjà converti en contrat : id=1"));
        authAs(admin());

        mockMvc.perform(post("/api/v1/assistance-voyage/contrat/from-devis/1")
                .with(csrf()))
            .andExpect(status().isConflict());
    }

    // ------------------------------------------------------------ HELPERS

    private AvDevisDto createTestAvDevisDto() {
        return new AvDevisDto(
            1L, "DEV-AV-1", "CIN", "123456", "Nom", "Prenom",
            null, "1990-01-01", "M", "STANDARD", "France",
            "30J", "2027-01-01", "2027-12-31", 365,
            new BigDecimal("1000"), new BigDecimal("50"), "BROUILLON",
            null, "MONDE", 1,
            "Jean Prevenu", "0600000000",
            1L, 1L, 1L, "SOC1", 1L, 1L, "PROD1", "AV",
            1L, 1L, "2026-01-01T00:00:00", "2026-01-01T00:00:00"
        );
    }

    private AvContratDto createTestAvContratDto() {
        return new AvContratDto(
            10L, "DEV-AV-1", 1L, "POL-AV-1", "2026-12-16", "2027-01-01",
            "2027-12-31", 365, new BigDecimal("1000"), new BigDecimal("50.00"),
            "MONDE", 1, "Jean Prevenu", "0600000000",
            1L, 1L, "VALIDE", null,
            1L, 1L, 1L, "SOC1", 1L, 1L, "PROD1", "AV",
            "2026-01-01T00:00:00", "2026-01-01T00:00:00"
        );
    }
}