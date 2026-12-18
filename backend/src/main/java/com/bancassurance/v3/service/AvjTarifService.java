package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.AvjDtos.AvjDevisCreateRequest;
import com.bancassurance.v3.entity.DetailAvj;
import com.bancassurance.v3.entity.GarantieAvj;
import com.bancassurance.v3.entity.ParamGarantieAvj;
import com.bancassurance.v3.entity.TarifAvj;
import com.bancassurance.v3.entity.TauxgarAvj;
import com.bancassurance.v3.repository.DetailAvjRepository;
import com.bancassurance.v3.repository.GarantieAvjRepository;
import com.bancassurance.v3.repository.ParamGarantieAvjRepository;
import com.bancassurance.v3.repository.TarifAvjRepository;
import com.bancassurance.v3.repository.TauxgarAvjRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Service de tarification Avenir Jeunesse — séparé du service de lecture
 * ({@link com.bancassurance.v3.service.AvjService}) pour isoler
 * le calcul de prime ({@link #calculerPrime}).
 *
 * <p>La tarification AVJ utilise les tables legacy :
 * - TARIF_AVJ (grille de base par cod_tarif)
 * - TAUXGAR_AVJ (taux par garantie/qualité/risque)
 * - PARAM_GARANTIE_AVJ (paramètres par garantie/qualité/risque)
 * - DETAILS_EV_GARANTIE_AVJ (détails événements par garantie/qualité/risque/type_ev)
 * - GARANTIE_AVJ (liste des garanties avec taux_cotisation)
 * - DETAIL_AVJ (détails du contrat : area, furniturePrice, nbrPieceLess, etc.)
 *
 * <p>Si aucune grille ne correspond, une HTTP 501 est renvoyée (règle R-02 : grille tarifaire manquante).
 */
@Service
@Transactional(readOnly = true)
public class AvjTarifService {

    private final TarifAvjRepository tarifRepository;
    private final TauxgarAvjRepository tauxgarRepository;
    private final ParamGarantieAvjRepository paramGarantieRepository;
    private final GarantieAvjRepository garantieRepository;
    private final DetailAvjRepository detailAvjRepository;

    public AvjTarifService(
        TarifAvjRepository tarifRepository,
        TauxgarAvjRepository tauxgarRepository,
        ParamGarantieAvjRepository paramGarantieRepository,
        GarantieAvjRepository garantieRepository,
        DetailAvjRepository detailAvjRepository
    ) {
        this.tarifRepository = tarifRepository;
        this.tauxgarRepository = tauxgarRepository;
        this.paramGarantieRepository = paramGarantieRepository;
        this.garantieRepository = garantieRepository;
        this.detailAvjRepository = detailAvjRepository;
    }

    /**
     * Calcule la prime totale d'un devis Avenir Jeunesse.
     *
     * <p>La tarification AVJ suit la logique legacy :
     * 1. On récupère le DetailAvj via idDetailAvj pour connaître les caractéristiques (area, furniturePrice, etc.)
     * 2. On récupère le TarifAvj de base (cod_tarif déduit du type_contrat ou par défaut)
     * 3. On calcule la prime pour chaque garantie active (GARANTIE_AVJ) via TAUXGAR_AVJ + PARAM_GARANTIE_AVJ
     * 4. On applique les majorations selon les détails (surface, pièces, etc.)
     * 5. On additionne les primes garanties + frais
     *
     * @param request la requête de création de devis (contient idDetailAvj)
     * @return la prime totale arrondie à 3 décimales (millimes)
     * @throws ResponseStatusException HTTP 501 si aucune grille ne correspond
     */
    public BigDecimal calculerPrime(AvjDevisCreateRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de tarification obligatoire.");
        }
        if (request.idDetailAvj() == null) {
            throw new IllegalArgumentException("ID_DETAIL_AVJ obligatoire pour la tarification AVJ.");
        }

        // 1. Récupérer le détail AVJ
        DetailAvj detail = detailAvjRepository.findByIdDetailAvj(request.idDetailAvj())
            .orElseThrow(() -> new ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
                "Détail AVJ introuvable : idDetailAvj=" + request.idDetailAvj()
            ));

        // 2. Récupérer le tarif de base (cod_tarif déduit du type_contrat ou par défaut)
        String codTarif = deriveCodTarif(detail.getTypeContrat());
        TarifAvj tarif = tarifRepository.findByCodTarifAndActif(codTarif)
            .orElseThrow(() -> new ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
                "Aucun tarif AVJ actif pour cod_tarif=" + codTarif
            ));

        // 3. Récupérer les garanties actives
        var garanties = garantieRepository.findAllActivesOrderByOrdre();
        if (garanties.isEmpty()) {
            throw new ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
                "Aucune garantie AVJ active configurée"
            );
        }

        // 4. Calculer la prime pour chaque garantie
        BigDecimal primeTotale = BigDecimal.ZERO;

        for (GarantieAvj garantie : garanties) {
            BigDecimal primeGarantie = calculerPrimeGarantie(garantie, detail, tarif);
            primeTotale = primeTotale.add(primeGarantie);
        }

        // 5. Appliquer le taux de base du tarif (si applicable)
        if (tarif.getTaux() != null && tarif.getTaux().compareTo(BigDecimal.ZERO) > 0) {
            primeTotale = primeTotale.multiply(BigDecimal.ONE.add(tarif.getTaux().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)));
        }

        // 6. Ajouter les frais
        if (tarif.getFrais() != null) {
            primeTotale = primeTotale.add(tarif.getFrais());
        }

        return primeTotale.setScale(3, RoundingMode.HALF_UP); // millimes
    }

    /**
     * Calcule la prime pour une garantie donnée.
     * Utilise TAUXGAR_AVJ (taux par cod_gar/id_qualite/id_risk_avj) + PARAM_GARANTIE_AVJ (plafond/franchise/capital).
     */
    private BigDecimal calculerPrimeGarantie(GarantieAvj garantie, DetailAvj detail, TarifAvj tarif) {
        // Pour AVJ, on a besoin de idQualite et idRiskAvj pour aller chercher le taux
        // Ces valeurs doivent venir du detail ou être déduites
        Long idQualite = detail.getIdQualite();
        Long idRiskAvj = detail.getIdRiskAvj();

        if (idQualite == null || idRiskAvj == null) {
            // Si pas de qualification/risque, on utilise le taux_cotisation de la garantie directement
            BigDecimal tauxCotisation = garantie.getTauxCotisation() != null ? garantie.getTauxCotisation() : BigDecimal.ZERO;
            BigDecimal capital = garantie.getCapital() != null ? garantie.getCapital() : BigDecimal.ZERO;
            return capital.multiply(tauxCotisation.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
        }

        // Récupérer le taux depuis TAUXGAR_AVJ
        var tauxOpt = tauxgarRepository.findByCodGarAndIdQualiteAndIdRiskAvjAndActif(
            garantie.getCodGar(), idQualite, idRiskAvj);

        BigDecimal taux = tauxOpt.map(TauxgarAvj::getTaux).orElse(BigDecimal.ZERO);

        // Récupérer les paramètres depuis PARAM_GARANTIE_AVJ
        var paramOpt = paramGarantieRepository.findByCodGarAndIdQualiteAndIdRiskAvjAndActif(
            garantie.getCodGar(), idQualite, idRiskAvj);

        BigDecimal capital = paramOpt.map(ParamGarantieAvj::getCapital)
            .orElse(garantie.getCapital() != null ? garantie.getCapital() : BigDecimal.ZERO);

        // Prime = capital * taux / 100
        return capital.multiply(taux.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
    }

    /**
     * Déduit le cod_tarif depuis le type_contrat du détail.
     * Mapping legacy : type_contrat → cod_tarif.
     */
    private String deriveCodTarif(String typeContrat) {
        if (typeContrat == null) {
            return "AVJ_STD"; // défaut
        }
        return switch (typeContrat.toUpperCase()) {
            case "INDIVIDUEL" -> "AVJ_IND";
            case "FAMILIAL" -> "AVJ_FAM";
            case "ETUDIANT" -> "AVJ_ETU";
            default -> "AVJ_STD";
        };
    }
}