package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.AuthController;
import com.bancassurance.v3.dto.AuthDtos.AuthResponse;
import com.bancassurance.v3.dto.AuthDtos.LoginRequest;
import com.bancassurance.v3.dto.AuthDtos.UserSessionDto;
import com.bancassurance.v3.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * LOT 02 — /api/v1/auth (Type 1 : republication 1:1 des endpoints legacy /api/auth,
 * même logique déléguée au bean AuthController, mêmes codes HTTP et mêmes corps de
 * réponse ; pas de @PreAuthorize en legacy, donc aucun ici).
 *
 * GET /me renvoie l'objet nu UserSessionDto (G2, plus d'enveloppe {user}).
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthV1Controller {

    private final AuthController legacyAuth;

    public AuthV1Controller(AuthController legacyAuth) {
        this.legacyAuth = legacyAuth;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return legacyAuth.login(request);
    }

    @GetMapping("/me")
    public ResponseEntity<UserSessionDto> me(@AuthenticationPrincipal UserPrincipal principal) {
        return legacyAuth.currentUser(principal);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@AuthenticationPrincipal UserPrincipal principal) {
        return legacyAuth.refreshToken(principal);
    }

    @GetMapping("/bootstrap-status")
    public ResponseEntity<Map<String, Object>> bootstrapStatus() {
        return legacyAuth.bootstrapStatus();
    }
}
