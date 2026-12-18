package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.ReferentielController;
import com.bancassurance.v3.controller.ReferentielController.LocaliteDto;
import com.bancassurance.v3.controller.ReferentielController.ProfessionDto;
import com.bancassurance.v3.controller.ReferentielController.TypeRueDto;
import com.bancassurance.v3.entity.Police;
import com.bancassurance.v3.repository.PoliceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

/**
 * LOT 02 — /api/v1/referentiels (Type 1 + Type 2).
 *
 * - GET "" : agrégat harmonisé {professions, typesRue, localites} construit par
 *   délégation 1:1 aux méthodes publiques du legacy ReferentielController —
 *   aucune règle dupliquée, objets nus (G2). Le legacy n'exposait que les trois
 *   listes individuelles ; l'agrégat répond au besoin d'un appel unique du
 *   frontend sans inventer de donnée.
 * - GET /professions, /types-rue, /localites : republication des listes
 *   individuelles (délégation au legacy).
 * Comme le legacy, aucune habilitation @PreAuthorize (authentification seule,
 * référentiels de consultation générale).
 * - GET /polices : liste des police référencées (EntityManager native query,
 *   délégué via PoliceRepository pour affichage sélectif).
 */
@RestController
@RequestMapping("/api/v1/referentiels")
public class ReferentielV1Controller {

    private final ReferentielController legacyReferentiels;
    private final PoliceRepository policeRepository;

    public ReferentielV1Controller(ReferentielController legacyReferentiels, PoliceRepository policeRepository) {
        this.legacyReferentiels = legacyReferentiels;
        this.policeRepository = policeRepository;
    }

    public record ReferentielsAggregated(
        List<ProfessionDto> professions,
        List<TypeRueDto> typesRue,
        List<LocaliteDto> localites
    ) {}

    @GetMapping
    public ResponseEntity<ReferentielsAggregated> referentiels() {
        return ResponseEntity.ok(new ReferentielsAggregated(
            legacyReferentiels.professions().getBody(),
            legacyReferentiels.typesRue().getBody(),
            legacyReferentiels.localites(null).getBody()
        ));
    }

    @GetMapping("/professions")
    public ResponseEntity<List<ProfessionDto>> professions() {
        return legacyReferentiels.professions();
    }

    @GetMapping("/types-rue")
    public ResponseEntity<List<TypeRueDto>> typesRue() {
        return legacyReferentiels.typesRue();
    }

    @GetMapping("/localites")
    public ResponseEntity<List<LocaliteDto>> localites(@RequestParam(required = false) String codePostal) {
        return legacyReferentiels.localites(codePostal);
    }

    /** GET /api/v1/referentiels/polices — liste des police avec filtres optionnels. */
    @GetMapping("/polices")
    public ResponseEntity<List<PoliceDto>> polices(@RequestParam(required = false) String q) {
        List<Police> list;
        if (q != null && !q.isBlank()) {
            list = policeRepository.findByNPoliceContainingIgnoreCase(q);
        } else {
            list = policeRepository.findAll();
        }
        return ResponseEntity.ok(list.stream()
                .map(p -> new PoliceDto(
                    p.getNPolice(),
                    p.getAgelimit(),
                    p.getAppTx(),
                    p.getCodProduit(),
                    p.getDatDeb(),
                    p.getDatFin(),
                    p.getDatMaj(),
                    p.getEchPolice(),
                    p.getEtaPolice(),
                    p.getModePaye(),
                    p.getMtAcc(),
                    p.getFga(),
                    p.getTauxPrime(),
                    p.getTaxePol(),
                    p.getTxCom(),
                    p.getTypAmort(),
                    p.getTypPolice(),
                    p.getTypeTx(),
                    p.getIdConvention(),
                    p.getTaxe(),
                    p.getLibelle()
                ))
                .toList());
    }

    public record PoliceDto(
        String nPolice,
        Long agelimit,
        Long appTx,
        String codProduit,
        LocalDate datDeb,
        LocalDate datFin,
        LocalDate datMaj,
        String echPolice,
        String etaPolice,
        String modePaye,
        Long mtAcc,
        String fga,
        Long tauxPrime,
        Long taxePol,
        Long txCom,
        String typAmort,
        String typPolice,
        String typeTx,
        Long idConvention,
        Long taxe,
        String libelle
    ) {}
}