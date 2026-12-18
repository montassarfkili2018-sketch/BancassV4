package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.DocumentController;
import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.DocumentDtos.DocumentDto;
import com.bancassurance.v3.dto.DocumentDtos.DocumentUploadRequest;
import com.bancassurance.v3.dto.StandardPage;
import com.bancassurance.v3.entity.DocumentPiece;
import com.bancassurance.v3.repository.DocumentPieceRepository;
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
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import io.jsonwebtoken.Claims;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests MockMvc pour DocumentV1Controller (/api/v1/documents).
 * Vérifie : 401/403, pagination G1 (page 1-based, param "size"), GET StandardPage,
 * POST 200 objet nu (G2), PATCH validation objet nu, mapping fichierDataUrl <-> contenuBase64.
 */
@WebMvcTest(DocumentV1Controller.class)
@Import(SecurityConfiguration.class)
@ActiveProfiles("h2")
class DocumentV1ControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DocumentController legacyDocuments;

    @MockitoBean
    private DocumentPieceRepository documentRepository;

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

    private DocumentDto sampleDocument() {
        return new DocumentDto(
            1L, "POL-10", "ATTESTATION", "attestation.pdf", "application/pdf",
            1024L, "EN_ATTENTE", "base64content", null,
            1L, 1L, LocalDateTime.now()
        );
    }

    private DocumentPiece samplePiece() {
        DocumentPiece p = new DocumentPiece();
        p.setId(1L);
        p.setContratId("POL-10");
        p.setTypePiece("ATTESTATION");
        p.setNomFichier("attestation.pdf");
        p.setMimeType("application/pdf");
        p.setTailleOctets(1024L);
        p.setStatutValidation("EN_ATTENTE");
        p.setContenuBase64("base64content");
        p.setCommentaire(null);
        p.setAgenceId(1L);
        p.setUploadParUserId(1L);
        p.setCreatedAt(LocalDateTime.now());
        return p;
    }

    @Test
    void listerSansTokenRenvoie401() throws Exception {
        mockMvc.perform(get("/api/v1/documents"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void listerSansPermissionRenvoie403() throws Exception {
        Claims claims = mockClaims(List.of("OTHER_PERMISSION"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        mockMvc.perform(get("/api/v1/documents")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isForbidden());
    }

    @Test
    void listerAvecPermissionRetourneStandardPageG1() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        DocumentPiece piece = samplePiece();
        PageImpl<DocumentPiece> page = new PageImpl<>(List.of(piece), PageRequest.of(0, 10), 1);
        when(documentRepository.searchScoped(any(), any(), any(), any(PageRequest.class)))
            .thenReturn(page);

        mockMvc.perform(get("/api/v1/documents")
                .param("page", "1")
                .param("size", "10")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(1))
            .andExpect(jsonPath("$.pageSize").value(10))
            .andExpect(jsonPath("$.totalItems").value(1))
            .andExpect(jsonPath("$.items[0].id").value(1L))
            .andExpect(jsonPath("$.items[0].fichierDataUrl").value("base64content"))
            .andExpect(jsonPath("$.items[0].contenuBase64").doesNotExist()); // G2: renamed field
    }

    @Test
    void listerPaginationPage2Size5ConvertitCorrectement() throws Exception {
        Claims claims = mockClaims(List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        PageImpl<DocumentPiece> page = new PageImpl<>(List.of(), PageRequest.of(1, 5), 0);
        when(documentRepository.searchScoped(any(), any(), any(), eq(PageRequest.of(1, 5))))
            .thenReturn(page);

        mockMvc.perform(get("/api/v1/documents")
                .param("page", "2")
                .param("size", "5")
                .header("Authorization", VALID_TOKEN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page").value(2))
            .andExpect(jsonPath("$.pageSize").value(5));

        verify(documentRepository).searchScoped(any(), any(), any(), eq(PageRequest.of(1, 5)));
    }

    @Test
    void deposerPieceRetourne200ObjetNuG2() throws Exception {
        Claims claims = mockClaims(List.of("DOCUMENTS_UPLOAD", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        DocumentPiece saved = new DocumentPiece();
        saved.setId(1L);
        saved.setContratId("POL-10");
        saved.setTypePiece("ATTESTATION");
        saved.setNomFichier("attestation.pdf");
        saved.setMimeType("application/pdf");
        saved.setTailleOctets(1024L);
        saved.setStatutValidation("RECU");
        saved.setContenuBase64("base64content");
        saved.setCommentaire("Test");
        saved.setAgenceId(1L);
        saved.setUploadParUserId(1L);
        saved.setCreatedAt(java.time.LocalDateTime.now());
        when(legacyDocuments.deposerPiece(any(DocumentPiece.class), any()))
            .thenReturn(org.springframework.http.ResponseEntity.ok(saved));

        mockMvc.perform(post("/api/v1/documents")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                        "contratId": "POL-10",
                        "typePiece": "ATTESTATION",
                        "nomFichier": "attestation.pdf",
                        "mimeType": "application/pdf",
                        "tailleOctets": 1024,
                        "fichierDataUrl": "base64content",
                        "commentaire": "Test"
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(1L))
            .andExpect(jsonPath("$.fichierDataUrl").value("base64content"))
            .andExpect(jsonPath("$.contenuBase64").doesNotExist());

        // Vérifier le renommage fichierDataUrl -> contenuBase64 à l'entrée
        var captor = org.mockito.ArgumentCaptor.forClass(DocumentPiece.class);
        verify(legacyDocuments).deposerPiece(captor.capture(), any());
        assert captor.getValue().getContenuBase64().equals("base64content");
    }

    @Test
    void validerPieceRetourne200ObjetNuG2() throws Exception {
        Claims claims = mockClaims(List.of("DOCUMENTS_VALIDATE", "SCOPE_ALL_AGENCIES"));
        when(jwtService.parseToken("valid.jwt.token")).thenReturn(claims);

        DocumentPiece saved = new DocumentPiece();
        saved.setId(1L);
        saved.setContratId("POL-10");
        saved.setTypePiece("ATTESTATION");
        saved.setNomFichier("attestation.pdf");
        saved.setMimeType("application/pdf");
        saved.setTailleOctets(1024L);
        saved.setStatutValidation("EN_ATTENTE");
        saved.setContenuBase64("base64content");
        saved.setCommentaire("OK");
        saved.setAgenceId(1L);
        saved.setUploadParUserId(1L);
        saved.setCreatedAt(java.time.LocalDateTime.now());
        when(legacyDocuments.validerPiece(eq(1L), any(DocumentController.ValidationRequest.class), any()))
            .thenReturn(org.springframework.http.ResponseEntity.ok(saved));

        mockMvc.perform(patch("/api/v1/documents/1/validation")
                .header("Authorization", VALID_TOKEN)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"statut\":\"VALIDE\",\"commentaire\":\"OK\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(1L))
            .andExpect(jsonPath("$.statutValidation").value("EN_ATTENTE")); // from sampleDocument
    }
}
