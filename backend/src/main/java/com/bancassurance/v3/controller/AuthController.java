package com.bancassurance.v3.controller;

import com.bancassurance.v3.dto.AuthDtos.AuthResponse;
import com.bancassurance.v3.dto.AuthDtos.LoginRequest;
import com.bancassurance.v3.dto.AuthDtos.UserSessionDto;
import com.bancassurance.v3.entity.Societe;
import com.bancassurance.v3.entity.Utilisateur;
import com.bancassurance.v3.repository.UserRepository;
import com.bancassurance.v3.security.JwtService;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.AuditService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

/**
 * Lot 1 — AuthController sécurisé :
 * - Validation stricte des identifiants (@Valid)
 * - Vérification BCrypt et statut actif/bloqué du compte
 * - Exposition exclusive de DTO (aucune entité JPA exposée)
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public AuthController(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        AuditService auditService,
        ObjectMapper objectMapper
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        Utilisateur user = userRepository.findByLoginIgnoreCase(request.username().trim())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiant ou mot de passe incorrect."));

        if (user.getSituation() != 1 || user.getSituationBlocage() == 1) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Compte utilisateur désactivé ou verrouillé.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiant ou mot de passe incorrect.");
        }

        List<String> permissions = parsePermissions(user.getProfil().getPermissionsJson());
        String token = jwtService.generateToken(
            user.getIdUtilisateurs().longValue(),
            user.getLogin(),
            user.getProfil().getCode(),
            user.getAgence().getId(),
            permissions
        );

        auditService.enregistrer(
            user.getIdUtilisateurs().longValue(), user.getNom() + " " + user.getPrenom(), user.getProfil().getCode(),
            user.getAgence().getId(), user.getAgence().getLibelle(),
            "Authentification", "CONNEXION_PORTAIL", "SESSION", user.getLogin(),
            "Connexion authentifiée sur l'agence " + user.getAgence().getCodeAgence()
        );

        return ResponseEntity.ok(new AuthResponse(token, "Bearer", toDto(user, permissions)));
    }

    @GetMapping("/me")
    public ResponseEntity<UserSessionDto> currentUser(@AuthenticationPrincipal UserPrincipal principal) {
        Utilisateur user = userRepository.findByIdWithAssociations(principal.userId().intValue())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide."));
        List<String> permissions = parsePermissions(user.getProfil().getPermissionsJson());
        return ResponseEntity.ok(toDto(user, permissions));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refreshToken(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        Utilisateur user = userRepository.findByIdWithAssociations(principal.userId().intValue())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
        List<String> permissions = parsePermissions(user.getProfil().getPermissionsJson());
        String newToken = jwtService.generateToken(
            user.getIdUtilisateurs().longValue(),
            user.getLogin(),
            user.getProfil().getCode(),
            user.getAgence().getId(),
            permissions
        );
        auditService.enregistrer(
            user.getIdUtilisateurs().longValue(), user.getNom() + " " + user.getPrenom(), user.getProfil().getCode(),
            user.getAgence().getId(), user.getAgence().getLibelle(), "Authentification", "REFRESH_TOKEN", "SESSION_REFRESH",
            user.getLogin(), "Rafraîchissement de token JWT"
        );
        return ResponseEntity.ok(new AuthResponse(newToken, "Bearer", toDto(user, permissions)));
    }

    @GetMapping("/bootstrap-status")
    public ResponseEntity<Map<String, Object>> bootstrapStatus() {
        return ResponseEntity.ok(Map.of(
            "needsAdminSetup", userRepository.count() == 0
        ));
    }

    private List<String> parsePermissions(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    private UserSessionDto toDto(Utilisateur u, List<String> permissions) {
        Societe societe = u.getAgence().getSociete();
        return new UserSessionDto(
            u.getIdUtilisateurs().longValue(),
            u.getLogin(),
            u.getNom() + " " + u.getPrenom(),
            u.getMail(),
            u.getLogin(),
            u.getProfil().getCode(),
            u.getProfil().getLibelle(),
            societe.getId(),
            societe.getRaisonSociale(),
            u.getAgence().getId(),
            u.getAgence().getCodeAgence(),
            u.getAgence().getLibelle(),
            permissions
        );
    }
}
