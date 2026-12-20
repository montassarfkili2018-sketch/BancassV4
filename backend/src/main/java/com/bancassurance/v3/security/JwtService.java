package com.bancassurance.v3.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;

/**
 * PHASE D — Service de signature JWT.
 *
 * La clé de signature est OBLIGATOIRE : il n'existe plus de repli sur une clé
 * éphémère (ancienne version : {@code Jwts.SIG.HS256.key().build()} quand
 * JWT_SECRET était absente — clé aléatoire à chaque redémarrage, donc tous les
 * tokens invalidés au restart, et démarrage silencieux possible en production
 * sans secret).
 *
 * Sources de la clé par environnement :
 * - tests automatisés (Surefire) : propriété système test-only fournie par
 *   {@code systemPropertyVariables} dans pom.xml ;
 * - exécution H2 manuelle et production Oracle : variable d'environnement
 *   {@code JWT_SECRET} (32 à 64 octets), stable dans le temps.
 *
 * Le secret n'est jamais journalisé : les messages d'erreur n'exposent que sa
 * longueur.
 */
@Service
public class JwtService {

    /** Longueur minimale d'une clé HS256 (256 bits). */
    public static final int MIN_KEY_BYTES = 32;
    /** Longueur maximale d'une clé HS256 (512 bits). */
    public static final int MAX_KEY_BYTES = 64;

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
        @Value("${bancassurance.jwt.secret:}") String secret,
        @Value("${bancassurance.jwt.expiration-ms}") long expirationMs
    ) {
        this.signingKey = Keys.hmacShaKeyFor(resolveKeyBytes(secret));
        this.expirationMs = expirationMs;
    }

    /**
     * Fail-fast : un secret absent, vide ou de longueur invalide interrompt
     * le démarrage du contexte avec un message explicite (le secret n'est
     * jamais affiché). Pas de repli aléatoire : une clé différente à chaque
     * démarrage invaliderait l'ensemble des tokens émis.
     */
    private static byte[] resolveKeyBytes(String secret) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                "bancassurance.jwt.secret n'est pas définie. "
                + "Fixez la variable d'environnement JWT_SECRET (32 à 64 octets, stable dans le temps) "
                + "pour toute exécution applicative (H2 local, Oracle). "
                + "Pour les tests automatisés, la propriété test-only est fournie par Surefire (pom.xml).");
        }
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < MIN_KEY_BYTES || keyBytes.length > MAX_KEY_BYTES) {
            throw new IllegalStateException(
                "bancassurance.jwt.secret mesure " + keyBytes.length + " octets ; HS256 exige entre "
                + MIN_KEY_BYTES + " et " + MAX_KEY_BYTES + " octets (256 à 512 bits). "
                + "Générez par exemple : openssl rand -hex 32. Le secret n'est pas journalisé.");
        }
        return keyBytes;
    }

    public String generateToken(Long userId, String username, String profilCode, Long agenceId, List<String> permissions) {
        Date now = new Date();
        return Jwts.builder()
            .subject(username)
            .claim("uid", userId)
            .claim("profil", profilCode)
            .claim("agenceId", agenceId)
            .claim("permissions", permissions)
            .issuedAt(now)
            .expiration(new Date(now.getTime() + expirationMs))
            .signWith(signingKey)
            .compact();
    }

    public Claims parseToken(String token) {
        return Jwts.parser()
            .verifyWith(signingKey)
            .build()
            .parseSignedClaims(token)
            .getPayload();
    }
}
