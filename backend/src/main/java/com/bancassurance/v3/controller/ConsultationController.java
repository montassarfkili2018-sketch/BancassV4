package com.bancassurance.v3.controller;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.EncaissementDtos.EncaissementDto;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.entity.Encaissement;
import com.bancassurance.v3.entity.HistoriqueOperation;
import com.bancassurance.v3.repository.EncaissementRepository;
import com.bancassurance.v3.repository.HistoriqueOperationRepository;
import com.bancassurance.v3.security.UserPrincipal;
import com.bancassurance.v3.service.ContratService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/consultation")
@Validated
public class ConsultationController {

    private final EncaissementRepository encaissementRepository;
    private final HistoriqueOperationRepository historiqueRepository;
    private final ContratService contratService;

    public ConsultationController(EncaissementRepository encaissementRepository, HistoriqueOperationRepository historiqueRepository, ContratService contratService) {
        this.encaissementRepository = encaissementRepository;
        this.historiqueRepository = historiqueRepository;
        this.contratService = contratService;
    }

    @GetMapping("/reglements")
    @PreAuthorize("hasAuthority('CONSULTATION_REGLEMENTS')")
    public ResponseEntity<PageResponse<EncaissementDto>> reglements(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String typeOperation,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long scoped = principal.hasAllAgenciesScope() ? agenceId : principal.agenceId();
        Page<Encaissement> res = encaissementRepository.searchScoped(scoped, typeOperation, PageRequest.of(page, size));
        return ResponseEntity.ok(new PageResponse<>(
            res.getContent().stream().map(this::toDto).toList(),
            res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        ));
    }

    @GetMapping("/historique")
    @PreAuthorize("hasAuthority('CONSULTATION_HISTORIQUE')")
    public ResponseEntity<PageResponse<HistoriqueOperation>> historique(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        Long scoped = principal.hasAllAgenciesScope() ? agenceId : principal.agenceId();
        Page<HistoriqueOperation> res = historiqueRepository.findByAgenceIdOrderByIdDesc(scoped, PageRequest.of(page, size));
        return ResponseEntity.ok(new PageResponse<>(
            res.getContent(),
            res.getNumber(), res.getSize(), res.getTotalElements(), res.getTotalPages()
        ));
    }

    private EncaissementDto toDto(Encaissement e) {
        return new EncaissementDto(
            e.getId(), e.getNumeroQuittance(), e.getContratId(),
            e.getTypeOperation(), e.getModePaiement(), e.getMontant(),
            e.getReferenceBancaire(), e.getDateValeur(), e.getStatut(),
            e.getAgenceId(), e.getOperateurId()
        );
    }

    @GetMapping("/contrats")
    @PreAuthorize("hasAuthority('CONSULTATION_CONTRATS')")
    public ResponseEntity<PageResponse<ContratResponseDto>> contrats(
        @RequestParam(required = false) @Positive Long agenceId,
        @RequestParam(required = false) String produitCode,
        @RequestParam(required = false) String statut,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(contratService.rechercher(principal, agenceId, produitCode, statut, q, page, size));
    }
}