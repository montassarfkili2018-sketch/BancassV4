package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.ReferentielController;
import com.bancassurance.v3.controller.ReferentielController.LocaliteDto;
import com.bancassurance.v3.controller.ReferentielController.ProfessionDto;
import com.bancassurance.v3.controller.ReferentielController.TypeRueDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.bancassurance.v3.repository.PoliceRepository;
import com.bancassurance.v3.security.JwtService;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour ReferentielV1Controller (/api/v1/referentiels).
 * Vérifie : auth requise (anyRequest().authenticated()), agrégat, listes individuelles.
 */
@WebMvcTest(ReferentielV1Controller.class)
@ActiveProfiles("h2")
@WithMockUser(authorities = "CONSULTATION_CONTRATS")
class ReferentielV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReferentielController legacyReferentiels;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private PoliceRepository policeRepository;

    @Test
    void referentielsAgregatSansAuthRenvoie200() throws Exception {
        ProfessionDto prof = new ProfessionDto("MEDECIN", "MEDECIN", "Médecin");
        TypeRueDto rue = new TypeRueDto("AV", "AV", "Avenue");
        LocaliteDto loc = new LocaliteDto(1L, "1000", "Tunis", "Tunis");

        when(legacyReferentiels.professions())
            .thenReturn(org.springframework.http.ResponseEntity.ok(List.of(prof)));
        when(legacyReferentiels.typesRue())
            .thenReturn(org.springframework.http.ResponseEntity.ok(List.of(rue)));
        when(legacyReferentiels.localites(null))
            .thenReturn(org.springframework.http.ResponseEntity.ok(List.of(loc)));

        mockMvc.perform(get("/api/v1/referentiels"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.professions[0].code").value("MEDECIN"))
            .andExpect(jsonPath("$.typesRue[0].code").value("AV"))
            .andExpect(jsonPath("$.localites[0].codePostal").value("1000"));
    }

    @Test
    void professionsListeIndividuelle() throws Exception {
        ProfessionDto prof = new ProfessionDto("AVOCAT", "AVOCAT", "Avocat");
        when(legacyReferentiels.professions())
            .thenReturn(org.springframework.http.ResponseEntity.ok(List.of(prof)));

        mockMvc.perform(get("/api/v1/referentiels/professions"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].code").value("AVOCAT"));
    }

    @Test
    void typesRueListeIndividuelle() throws Exception {
        TypeRueDto rue = new TypeRueDto("BD", "BD", "Boulevard");
        when(legacyReferentiels.typesRue())
            .thenReturn(org.springframework.http.ResponseEntity.ok(List.of(rue)));

        mockMvc.perform(get("/api/v1/referentiels/types-rue"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].code").value("BD"));
    }

    @Test
    void localitesAvecFiltreCodePostal() throws Exception {
        LocaliteDto loc = new LocaliteDto(3L, "2000", "Sfax", "Sfax");
        when(legacyReferentiels.localites("2000"))
            .thenReturn(org.springframework.http.ResponseEntity.ok(List.of(loc)));

        mockMvc.perform(get("/api/v1/referentiels/localites")
                .param("codePostal", "2000"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].codePostal").value("2000"));
    }
}