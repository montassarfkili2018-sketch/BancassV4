package com.bancassurance.v3.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * PHASE D — Tests ciblés de la configuration de sécurité (exigence Phase 5).
 *
 * Le JwtService est MOCKÉ (pas de secret, pas de signature réelle) ; seul le
 * comportement de la chaîne de sécurité produite par
 * {@link SecurityConfiguration} est vérifié :
 * - accès à une ressource privée SANS token → 401 (entry point
 *   {@code HttpStatusEntryPoint(UNAUTHORIZED)}, jamais une 500 ni un 403) ;
 * - token invalide (parseToken lève) → le filtre capture et nettoie le
 *   contexte → 401 ;
 * - token valide sur ressource privée sans @PreAuthorize → 200
 *   (matcher anyRequest().authenticated()) ;
 * - token valide mais permission insuffisante → 403 (@PreAuthorize) ;
 * - token valide avec la permission → 200 ;
 * - chemin public (/api/v1/auth/login, dans la liste permitAll)
 *   ANONYME → 200.
 *
 * Mêmes mécanismes que {@code MrhPropositionsSecurityTest} (déjà vert) :
 * @Import(SecurityConfiguration.class) charge la vraie chaîne ; aucun mock de
 * SecurityFilterChain nécessaire. Le contrôleur de test est
 * {@link SecurityPhaseDTestController} (classe dédiée dans le source test) ;
 * @WebMvcTest limité à lui seul → aucune collision de chemin avec les
 * contrôleurs de production.
 */
@WebMvcTest(SecurityPhaseDTestController.class)
@Import(SecurityConfiguration.class)
@ActiveProfiles("h2")
class SecurityConfigurationPhaseDTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JwtService jwtService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    /**
     * Fabrique un mock de Claims stubbé complètement (tous les get appelés
     * par {@link JwtAuthenticationFilter}) AVANT d'être retourné par
     * when(jwtService.parseToken(...)) — sinon Mockito lève
     * UnfinishedStubbingException.
     */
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
    void ressourcePriveeSansTokenRenvoie401() throws Exception {
        // Entrée dans the chaîne sans Authorization : exceptionHandling →
        // HttpStatusEntryPoint(401), jamais 500.
        mockMvc.perform(get("/api/v1/secphase/private"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenInvalideRenvoie401() throws Exception {
        // parseToken lève (jeton malformé) : le filtre catch + clearContext,
        // la requête repart anonyme → 401 (pas 500, pas 403).
        when(jwtService.parseToken(anyString()))
            .thenThrow(new RuntimeException("signature invalide"));

        mockMvc.perform(get("/api/v1/secphase/private")
                .header("Authorization", "Bearer jeton.malformé.x"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void ressourcePriveeAvecTokenValideRenvoie200() throws Exception {
        // Le filtre a peuplé le SecurityContext : anyRequest().authenticated()
        // est satisfait sur une ressource sans @PreAuthorize.
        // NB : le mock de Claims est fabriqué AVANT when(jwtService...) —
        // sinon UnfinishedStubbingException (stub imbriqué).
        Claims claims = mockClaims(List.of());
        when(jwtService.parseToken(anyString())).thenReturn(claims);

        mockMvc.perform(get("/api/v1/secphase/private")
                .header("Authorization", "Bearer valid.jwt.token"))
            .andExpect(status().isOk());
    }

    @Test
    void permissionInsuffisanteRenvoie403() throws Exception {
        // Méthode protégée @PreAuthorize('SEC_TEST_RESTRICTEE') :
        // permission absente des claims → AccessDeniedException → 403.
        Claims claims = mockClaims(List.of("AUTRE_PERMISSION"));
        when(jwtService.parseToken(anyString())).thenReturn(claims);

        mockMvc.perform(get("/api/v1/secphase/restricted")
                .header("Authorization", "Bearer valid.jwt.token"))
            .andExpect(status().isForbidden());
    }

    @Test
    void permissionPresenteRenvoie200() throws Exception {
        Claims claims = mockClaims(List.of("SEC_TEST_RESTRICTEE"));
        when(jwtService.parseToken(anyString())).thenReturn(claims);

        mockMvc.perform(get("/api/v1/secphase/restricted")
                .header("Authorization", "Bearer valid.jwt.token"))
            .andExpect(status().isOk());
    }

    @Test
    void cheminPublicAccessibleAnonymement() throws Exception {
        // /api/v1/auth/login est dans la liste permitAll de
        // SecurityConfiguration : accessible SANS token. Si la chaîne
        // renvoyait 401, le matcher permitAll serait cassé.
        mockMvc.perform(get("/api/v1/auth/login"))
            .andExpect(status().isOk());
    }
}
