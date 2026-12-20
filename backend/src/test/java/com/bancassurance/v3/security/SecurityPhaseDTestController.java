package com.bancassurance.v3.security;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Contrôleur dédié au test {@link SecurityConfigurationPhaseDTest}
 * (source test uniquement — aucune ressource de production n'est touchée).
 *
 * - {@code /api/v1/auth/login} : l'un des matchers permitAll de
 *   {@link SecurityConfiguration} → accessible anonymement.
 * - {@code /api/v1/secphase/private} : protégé par
 *   {@code anyRequest().authenticated()} (pas de @PreAuthorize).
 * - {@code /api/v1/secphase/restricted} : protégé par
 *   {@code @PreAuthorize("hasAuthority('SEC_TEST_RESTRICTEE')")}
 *   (méthode-sécurité, @EnableMethodSecurity).
 */
@RestController
public class SecurityPhaseDTestController {

    @GetMapping("/api/v1/auth/login")
    public String login() {
        return "public-ok";
    }

    @GetMapping("/api/v1/secphase/private")
    public String prive() {
        return "private-ok";
    }

    @GetMapping("/api/v1/secphase/restricted")
    @PreAuthorize("hasAuthority('SEC_TEST_RESTRICTEE')")
    public String restreint() {
        return "restricted-ok";
    }
}
