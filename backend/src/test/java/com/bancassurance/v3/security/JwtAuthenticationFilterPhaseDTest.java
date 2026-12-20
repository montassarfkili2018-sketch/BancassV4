package com.bancassurance.v3.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.security.SignatureException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.mockito.MockedConstruction;

/**
 * PHASE D — Tests du filtre JWT (comportement exact Phase 4).
 *
 * Le JwtService est MOCKÉ ici : le filtre est testé isolément, sans dépendre
 * d'un secret, de façon déterministe. Les scénarios couverts :
 * - token valide → SecurityContext peuplé (principal + permissions) ;
 * - token absent → filtre transparent, aucun contexte, chaîne continue ;
 * - token invalide/falsifié/expiré → contexte purgé, la chaîne continue
 *   (401 ensuite par la configuration de sécurité, jamais une 500 du filtre) ;
 * - header non-Bearer → ignoré, pas de tentative de parse.
 */
class JwtAuthenticationFilterPhaseDTest {

    private final JwtService jwtService = mock(JwtService.class);
    private final JwtAuthenticationFilter filter = new JwtAuthenticationFilter(jwtService);

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private Claims validClaims() {
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("admin");
        when(claims.get("uid", Long.class)).thenReturn(7L);
        when(claims.get("profil", String.class)).thenReturn("ADMS");
        when(claims.get("agenceId", Long.class)).thenReturn(1L);
        when(claims.get("permissions", List.class)).thenReturn(List.of("CONSULTATION_CONTRATS"));
        return claims;
    }

    @Test
    void tokenValidePeupleLeSecurityContext() throws Exception {
        Claims claims = validClaims();
        when(jwtService.parseToken("token-valide")).thenReturn(claims);

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer token-valide");
        FilterChain chain = mock(FilterChain.class);

        filter.doFilter(request, new MockHttpServletResponse(), chain);

        UserPrincipal principal = (UserPrincipal) SecurityContextHolder.getContext()
            .getAuthentication().getPrincipal();
        assertEquals("admin", principal.username());
        assertEquals(7L, principal.userId());
        assertEquals("ADMS", principal.profilCode());
        assertEquals(1L, principal.agenceId());
        assertEquals(List.of("CONSULTATION_CONTRATS"), principal.permissions());
        verify(chain).doFilter(ArgumentMatchers.any(HttpServletRequest.class),
            ArgumentMatchers.any(HttpServletResponse.class));
    }

    @Test
    void tokenAbsentLaisseLaChaineTransparente() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        FilterChain chain = mock(FilterChain.class);

        filter.doFilter(request, new MockHttpServletResponse(), chain);

        verifyNoInteractions(jwtService);
        verify(chain).doFilter(ArgumentMatchers.any(HttpServletRequest.class),
            ArgumentMatchers.any(HttpServletResponse.class));
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void tokenFalsifiePurgeLeContexteEtContinueLaChaine() throws Exception {
        when(jwtService.parseToken("falsifie")).thenThrow(SignatureException.class);

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer falsifie");
        FilterChain chain = mock(FilterChain.class);

        filter.doFilter(request, new MockHttpServletResponse(), chain);

        verify(chain).doFilter(ArgumentMatchers.any(HttpServletRequest.class),
            ArgumentMatchers.any(HttpServletResponse.class));
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void tokenExpirerEstTraiteCommeInvalide() throws Exception {
        when(jwtService.parseToken("expire")).thenThrow(ExpiredJwtException.class);

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer expire");
        FilterChain chain = mock(FilterChain.class);

        filter.doFilter(request, new MockHttpServletResponse(), chain);

        verify(chain).doFilter(ArgumentMatchers.any(HttpServletRequest.class),
            ArgumentMatchers.any(HttpServletResponse.class));
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void headerNonBearerEstIgnore() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Basic YWRtaW46cGFzcw==");
        FilterChain chain = mock(FilterChain.class);

        filter.doFilter(request, new MockHttpServletResponse(), chain);

        verifyNoInteractions(jwtService);
        verify(chain).doFilter(ArgumentMatchers.any(HttpServletRequest.class),
            ArgumentMatchers.any(HttpServletResponse.class));
    }

    @Test
    void contexteContaminedEstPurgeQuandBearerEstInvalide() throws Exception {
        // Mémoire de thread contaminée : un contexte pré-existant doit être purgé
        // quand le Bearer est invalide, jamais conservé.
        SecurityContextHolder.getContext().setAuthentication(
            org.springframework.security.authentication.UsernamePasswordAuthenticationToken
                .authenticated("old", null, List.of()));
        when(jwtService.parseToken("invalide")).thenThrow(SignatureException.class);

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer invalide");

        FilterChain chain = mock(FilterChain.class);
        filter.doFilter(request, new MockHttpServletResponse(), chain);

        assertNull(SecurityContextHolder.getContext().getAuthentication(),
            "Le contexte pré-existant doit être purgé sur Bearer invalide");
    }
}
