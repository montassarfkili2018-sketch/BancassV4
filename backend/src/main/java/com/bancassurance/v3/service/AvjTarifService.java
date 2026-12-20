package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.AvjDtos.AvjDevisCreateRequest;
import com.bancassurance.v3.entity.DetailAvj;
import com.bancassurance.v3.entity.GarantieAvj;
import com.bancassurance.v3.entity.ParamGarantieAvj;
import com.bancassurance.v3.entity.TarifAvj;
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
import java.util.List;

/**
 * Service de tarification Avenir Jeunesse — séparé du service de lecture
 * ({@link com.bancassurance.v3.service.AvjService}) pour isoler
 * le calcul de prime ({@link #calculerPrime}).
 *
 * <p>La tarification AVJ utilise les tables legacy :
 * - TARIF_AVJ (taux de base, frais de gestion)
 * - TAUXGAR_AVJ (taux par code de garantie)
 * - PARAM_GARANTIE_AVJ (plafond/taux/franchise de base par code de garantie)
 * - GARANTIE_AVJ (liste des garanties avec plafond)
 * - DETAIL_AVJ (détails du contrat : idQualite, idRiskAvj, etc.)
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
                org.springframework.http.HttpStatus.NOT_FOUND,
                "Détail AVJ introuvable : idDetailAvj=" + request.idDetailAvj()
            ));

        // 2. Récupérer le tarif de base (premier tarif disponible dans TARIF_AVJ)
        List<TarifAvj> tarifs = tarifRepository.findAll();
        if (tarifs.isEmpty()) {
            throw new ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
                "Aucun tarif AVJ configuré dans TARIF_AVJ"
            );
        }
        TarifAvj tarif = tarifs.get(0);

        // 3. Récupérer les garanties
        List<GarantieAvj> garanties = garantieRepository.findAll();
        if (garanties.isEmpty()) {
            throw new ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
                "Aucune garantie AVJ configurée dans GARANTIE_AVJ"
            );
        }

        // 4. Calculer la prime pour chaque garantie
        BigDecimal primeTotale = BigDecimal.ZERO;
        for (GarantieAvj garantie : garanties) {
            BigDecimal primeGarantie = calculerPrimeGarantie(garantie, detail);
            primeTotale = primeTotale.add(primeGarantie);
        }

        // 5. Appliquer le taux de base du tarif (si applicable)
        if (tarif.getTauxBase() != null && tarif.getTauxBase().compareTo(BigDecimal.ZERO) > 0) {
            primeTotale = primeTotale.multiply(
                BigDecimal.ONE.add(tarif.getTauxBase().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)));
        }

        // 6. Ajouter les frais de gestion
        if (tarif.getFraisGestion() != null) {
            primeTotale = primeTotale.add(tarif.getFraisGestion());
        }

        return primeTotale.setScale(3, RoundingMode.HALF_UP); // millimes
    }

    /**
     * Calcule la prime pour une garantie donnée.
     * Utilise TAUXGAR_AVJ (taux par cod_gar) + PARAM_GARANTIE_AVJ (plafond/taux de base par cod_gar).
     */
    private BigDecimal calculerPrimeGarantie(GarantieAvj garantie, DetailAvj detail) {
        // Taux depuis TAUXGAR_AVJ (par codGar)
        BigDecimal taux = BigDecimal.ZERO;
        var tauxOpt = tauxgarRepository.findByCodGar(garantie.getCodGar());
        if (tauxOpt.isPresent() && tauxOpt.get().getTauxgarPac1_5() != null) {
            taux = tauxOpt.get().getTauxgarPac1_5();
        }

        // Paramètres depuis PARAM_GARANTIE_AVJ (par codGar)
        BigDecimal capital = garantie.getPlafond() != null ? garantie.getPlafond() : BigDecimal.ZERO;
        var paramOpt = paramGarantieRepository.findByCodGar(garantie.getCodGar());
        if (paramOpt.isPresent()) {
            ParamGarantieAvj param = paramOpt.get();
            if (param.getPlafondBase() != null) {
                capital = param.getPlafondBase();
            }
            if (param.getTauxBase() != null) {
                taux = param.getTauxBase();
            }
        }

        // Prime = capital * taux / 100
        return capital.multiply(taux.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
    }
}
