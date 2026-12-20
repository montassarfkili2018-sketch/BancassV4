package com.bancassurance.v3.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * PHASE D — Tests unitaires ciblés du JwtService (correction du repli clé éphémère).
 *
 * Couverture des exigences Phase D :
 * - secret absent/vide → IllegalStateException explicite (fail-fast), PAS de repli aléatoire ;
 * - secret trop court → IllegalStateException mentionnant la longueur, SANS exposer le secret ;
 * - token valide → round-trip des claims ;
 * - token expiré → ExpiredJwtException ;
 * - token falsifié (signature invalide) → rejet ;
 * - chaîne invalide → rejet ;
 * - redémarrage du backend : deux instanciations avec le même secret partagent la
 *   même clé (stable) — un token émis avant « redémarrage » reste valide après.
 *
 * Tous les secrets sont des littéraux TEST-only (NOT-FOR-PRODUCTION) ; aucun
 * secret de test n'est réutilisable en production.
 */
class JwtServicePhaseDTest {

    /** Secret de test dédié (48 octets ≥ 32 requis par HS256). Littéral test-only. */
    private static final String TEST_SECRET = "BANCASSV4-TEST-JWT-SECRET-NOT-FOR-PRODUCTION-000";

    private static final long EXPIRATION_MS = 60_000L;

    private JwtService service(String secret, long expirationMs) {
        return new JwtService(secret, expirationMs);
    }

    @Test
    void secretVideRefuseDemarrageAvecMessageExplicite() {
        for (String secret : new String[] {null, "", "   "}) {
            IllegalStateException e = assertThrows(IllegalStateException.class,
                () -> service(secret, EXPIRATION_MS),
                "Le secret " + (secret == null ? "null" : "«" + secret + "»") + " doit être rejeté");
            assertTrue(e.getMessage().contains("bancassurance.jwt.secret"),
                "Le message doit mentionner la propriété concernée");
            assertTrue(e.getMessage().contains("JWT_SECRET"),
                "Le message doit indiquer la variable d'environnement à fixer");
        }
    }

    @Test
    void secretTropCourtRefuseSansExposerLeSecret() {
        String secret31 = "S".repeat(31); // 31 octets : juste sous le minimum HS256
        IllegalStateException e = assertThrows(IllegalStateException.class,
            () -> service(secret31, EXPIRATION_MS));
        assertTrue(e.getMessage().contains("octets"),
            "Le message doit mentionner la longueur en octets requise");
        assertFalse(e.getMessage().contains(secret31),
            "Le secret ne doit JAMAIS apparaître dans le message d'erreur");
    }

    @Test
    void secretValidePermetRoundTripDesClaims() {
        JwtService service = service(TEST_SECRET, EXPIRATION_MS);
        List<String> permissions = List.of("CONSULTATION_CONTRATS", "SCOPE_ALL_AGENCIES");
        String token = service.generateToken(1L, "admin", "ADMS", 1L, permissions);

        Claims claims = service.parseToken(token);
        assertEquals("admin", claims.getSubject());
        assertEquals(1L, claims.get("uid", Long.class));
        assertEquals("ADMS", claims.get("profil", String.class));
        assertEquals(1L, claims.get("agenceId", Long.class));
        assertEquals(permissions, claims.get("permissions", List.class));
    }

    @Test
    void tokenExpirerEstRejete() {
        // Expiration négative : le token est DÉJÀ expiré à la génération (déterministe,
        // aucune course avec l'horloge système).
        JwtService service = service(TEST_SECRET, -60_000L);
        String token = service.generateToken(1L, "admin", "ADMS", 1L, List.of("CONSULTATION_CONTRATS"));

        assertThrows(ExpiredJwtException.class, () -> service.parseToken(token));
    }

    @Test
    void tokenFalsifieEstRejete() {
        JwtService service = service(TEST_SECRET, EXPIRATION_MS);
        String token = service.generateToken(1L, "admin", "ADMS", 1L, List.of("CONSULTATION_CONTRATS"));

        // Falsification du payload (signature inchangée) → SignatureException
        String[] parts = token.split("\\.");
        String falsified = parts[0] + "." + parts[1].substring(0, parts[1].length() - 2) + "xx." + parts[2];
        assertThrows(SignatureException.class, () -> service.parseToken(falsified));
    }

    @Test
    void chaineInvalideEstRejetee() {
        JwtService service = service(TEST_SECRET, EXPIRATION_MS);
        assertThrows(MalformedJwtException.class, () -> service.parseToken("pas-un-jwt"));
    }

    @Test
    void redemarrageAvecMemeSecretConserveLaCle() {
        // Scénario Phase D : redémarrage du backend. La clé, dérivée du même secret,
        // est identique → les tokens émis avant le redémarrage restent valides après.
        // L'ancienne implémentation (repli aléatoire) produisait une clé différente à
        // chaque démarrage : ce test aurait échoué.
        JwtService avantRedemarrage = service(TEST_SECRET, EXPIRATION_MS);
        String tokenEmisAvant = avantRedemarrage.generateToken(1L, "admin", "ADMS", 1L, List.of("CONSULTATION_CONTRATS"));

        JwtService apresRedemarrage = service(TEST_SECRET, EXPIRATION_MS);
        Claims claims = apresRedemarrage.parseToken(tokenEmisAvant);
        assertEquals("admin", claims.getSubject());
    }

    @Test
    void secretDe64OctetsEstAccepte() {
        // Limite haute HS256 (512 bits) : démarrage OK
        String secret64 = "B".repeat(64);
        JwtService service = service(secret64, EXPIRATION_MS);
        assertTrue(service.generateToken(1L, "u", "ADMS", 1L, List.of()).startsWith("eyJ"));
    }
}
