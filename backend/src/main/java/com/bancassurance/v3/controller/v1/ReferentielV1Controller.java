package com.bancassurance.v3.controller.v1;

import com.bancassurance.v3.controller.ReferentielController;
import com.bancassurance.v3.controller.ReferentielController.LocaliteDto;
import com.bancassurance.v3.controller.ReferentielController.ProfessionDto;
import com.bancassurance.v3.controller.ReferentielController.TypeRueDto;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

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
 */
@RestController
@RequestMapping("/api/v1/referentiels")
public class ReferentielV1Controller {

    private final ReferentielController legacyReferentiels;

    public ReferentielV1Controller(ReferentielController legacyReferentiels) {
        this.legacyReferentiels = legacyReferentiels;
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
}
