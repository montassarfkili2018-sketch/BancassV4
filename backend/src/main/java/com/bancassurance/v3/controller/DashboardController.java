package com.bancassurance.v3.controller;

import com.bancassurance.v3.dto.ApiDtos.PageResponse;
import com.bancassurance.v3.dto.ProduitDtos.ContratResponseDto;
import com.bancassurance.v3.entity.Contrat;
import com.bancassurance.v3.entity.DocumentPiece;
import com.bancassurance.v3.entity.Encaissement;
import com.bancassurance.v3.entity.HistoriqueOperation;
import com.bancassurance.v3.repository.ContratRepository;
import com.bancassurance.v3.repository.DocumentPieceRepository;
import com.bancassurance.v3.repository.EncaissementRepository;
import com.bancassurance.v3.repository.HistoriqueOperationRepository;
import com.bancassurance.v3.security.UserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

/**
 * DashboardController — Lot 5 — Exposes aggregated metrics for the frontend dashboard.
 * Returns data matching the frontend DashboardData interface.
 */
@RestController
@RequestMapping("/api")
public class DashboardController {

    private final ContratRepository contratRepository;
    private final EncaissementRepository encaissementRepository;
    private final DocumentPieceRepository documentRepository;
    private final HistoriqueOperationRepository historiqueRepository;

    public DashboardController(
            ContratRepository contratRepository,
            EncaissementRepository encaissementRepository,
            DocumentPieceRepository documentRepository,
            HistoriqueOperationRepository historiqueRepository
    ) {
        this.contratRepository = contratRepository;
        this.encaissementRepository = encaissementRepository;
        this.documentRepository = documentRepository;
        this.historiqueRepository = historiqueRepository;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasAuthority('DASHBOARD_VIEW')")
    public ResponseEntity<DashboardMetrics> getDashboard(@AuthenticationPrincipal UserPrincipal principal) {
        Long scopedAgence = principal.hasAllAgenciesScope() ? null : principal.agenceId();

        // Total contrats
        long totalContrats = contratRepository.countScoped(scopedAgence);
        long contratsActifs = contratRepository.countByStatut(scopedAgence, "ACTIF");
        long contratsAttente = contratRepository.countByStatut(scopedAgence, "EN_ATTENTE_PAIEMENT");
        long contratsAnnules = contratRepository.countByStatut(scopedAgence, "ANNULE");

        // Prime totale TTC et total encaissé
        BigDecimal primeTotaleTtc = contratRepository.sumPrimeTtc(scopedAgence);
        BigDecimal totalEncaisse = encaissementRepository.sumMontant(scopedAgence);
        BigDecimal resteAEncaisser = primeTotaleTtc.subtract(totalEncaisse != null ? totalEncaisse : BigDecimal.ZERO);

        // Pièces en attente
        long piecesEnAttente = documentRepository.countByStatut(scopedAgence, "RECU");

        // Répartition par produit
        List<ProduitRepartition> repartitionProduits = contratRepository.repartitionByProduit(scopedAgence)
                .stream().map(p -> new ProduitRepartition(
                        p.getProduitCode(), p.getProduitCode(), p.getCount(), p.getMontantTtc()
                )).toList();

        // Derniers contrats (5)
        List<ContratResponseDto> derniersContrats = contratRepository.findLatest(scopedAgence, PageRequest.of(0, 5))
                .stream().map(this::toDto).toList();

        // Dernières opérations (10)
        List<HistoriqueOperationDto> dernieresOperations = historiqueRepository.findLatest(scopedAgence, PageRequest.of(0, 10))
                .stream().map(this::toDto).toList();

        DashboardMetrics metrics = new DashboardMetrics(
                totalContrats, contratsActifs, contratsAttente, contratsAnnules,
                primeTotaleTtc, totalEncaisse != null ? totalEncaisse : BigDecimal.ZERO,
                resteAEncaisser, piecesEnAttente,
                repartitionProduits, derniersContrats, dernieresOperations
        );

        return ResponseEntity.ok(metrics);
    }

    private ContratResponseDto toDto(Contrat c) {
        return new ContratResponseDto(
                c.getId(), c.getNPolice(), c.getNumeroPolice(), c.getProduitCode(), c.getDevisId(), c.getClientId(),
                c.getSouscripteurNom(), c.getSouscripteurCin(), c.getRibBancaire(),
                c.getDateEffet(), c.getDateEcheance(), c.getCapitalAssure(),
                c.getPrimeTtc(), c.getMontantEncaisse(), c.getStatut(), c.getAgenceId()
        );
    }

    private HistoriqueOperationDto toDto(HistoriqueOperation h) {
        return new HistoriqueOperationDto(
                h.getId(), h.getHorodatage(), h.getUtilisateurId(), h.getUtilisateurNom(),
                h.getProfilCode(), h.getAgenceId(), h.getAgenceLibelle(),
                h.getModule(), h.getAction(), h.getEntiteType(), h.getEntiteRef(), h.getDetails()
        );
    }

    // Response DTOs matching frontend DashboardData interface
    public record DashboardMetrics(
            long totalContrats,
            long contratsActifs,
            long contratsAttente,
            long contratsAnnules,
            BigDecimal primeTotaleTtc,
            BigDecimal totalEncaisse,
            BigDecimal resteAEncaisser,
            long piecesEnAttente,
            List<ProduitRepartition> repartitionProduits,
            List<ContratResponseDto> derniersContrats,
            List<HistoriqueOperationDto> dernieresOperations
    ) {}

    public record ProduitRepartition(
            String produitCode,
            String libelle,
            long count,
            BigDecimal montantTtc
    ) {}

    public record HistoriqueOperationDto(
            Long id,
            java.time.LocalDateTime horodatage,
            Long utilisateurId,
            String utilisateurNom,
            String profilCode,
            Long agenceId,
            String agenceLibelle,
            String module,
            String action,
            String entiteType,
            String entiteRef,
            String details
    ) {}
}