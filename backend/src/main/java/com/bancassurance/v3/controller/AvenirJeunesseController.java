package com.bancassurance.v3.controller;

import com.bancassurance.v3.dto.AvjDtos.*;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.AvjService;
import com.bancassurance.v3.service.AvjTarifService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * Contrôleur Avenir Jeunesse (AVJ) — Legacy-First.
 * Expose les endpoints de devis, contrats, adhérents et tarification sur /api/avj.
 */
@RestController
@RequestMapping("/api/avj")
@Validated
public class AvenirJeunesseController {

    private final AvjService avjService;
    private final AvjTarifService avjTarifService;

    public AvenirJeunesseController(AvjService avjService, AvjTarifService avjTarifService) {
        this.avjService = avjService;
        this.avjTarifService = avjTarifService;
    }

    // ------------------------------------------------------------ DEVIS

    @PostMapping("/devis")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<AvjDevisDto> creerDevis(
        @Valid @RequestBody AvjDevisCreateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        AvjDevisDto devis = avjService.creerDevis(request, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(devis);
    }

    @GetMapping("/devis")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvjDevisPage> listerDevis(
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(avjService.listerDevis(principal, page, size));
    }

    @GetMapping("/devis/{idProposition}")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvjDevisDto> getDevis(
        @PathVariable @Positive Long idProposition,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(avjService.getDevis(idProposition, principal));
    }

    @PostMapping("/devis/tarifier")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<BigDecimal> tariferDevis(
        @Valid @RequestBody AvjDevisCreateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        BigDecimal prime = avjTarifService.calculerPrime(request);
        return ResponseEntity.ok(prime);
    }

    @PostMapping("/devis/{idProposition}/contrat")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<AvjContratDto> convertirDevisEnContrat(
        @PathVariable @Positive Long idProposition,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        AvjContratDto contrat = avjService.creerContratFromDevis(idProposition, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(contrat);
    }

    // ------------------------------------------------------------ CONTRATS

    @PostMapping("/contrats")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<AvjContratDto> creerContrat(
        @Valid @RequestBody AvjContratCreateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        AvjContratDto contrat = avjService.creerContrat(request, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(contrat);
    }

    @GetMapping("/contrats")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvjContratPage> listerContrats(
        @RequestParam(defaultValue = "1") @Min(1) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(avjService.listerContrats(principal, page, size));
    }

    @GetMapping("/contrats/{idAdhesion}")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<AvjContratDto> getContrat(
        @PathVariable @Positive Long idAdhesion,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(avjService.getContrat(idAdhesion, principal));
    }

    // ------------------------------------------------------------ ADHERENTS

    @PostMapping("/adherents")
    @PreAuthorize("hasAuthority('SOUSCRIPTION_CREATE')")
    public ResponseEntity<AvjAdherentDto> creerAdherent(
        @Valid @RequestBody AvjAdherentCreateRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        AvjAdherentDto adherent = avjService.creerAdherent(request, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(adherent);
    }

    @GetMapping("/devis/{idProposition}/adherents")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<List<AvjAdherentDto>> listerAdherentsDevis(
        @PathVariable @Positive Long idProposition
    ) {
        return ResponseEntity.ok(avjService.listerAdherentsDevis(idProposition));
    }

    @GetMapping("/contrats/{idAdhesion}/adherents")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<List<AvjAdherentDto>> listerAdherentsContrat(
        @PathVariable @Positive Long idAdhesion
    ) {
        return ResponseEntity.ok(avjService.listerAdherentsContrat(idAdhesion));
    }
}