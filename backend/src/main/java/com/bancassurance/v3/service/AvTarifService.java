package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.AvDtos.AvTarifRequest;
import com.bancassurance.v3.entity.TarifAssist;
import com.bancassurance.v3.repository.TarifAssistRepository;
import com.bancassurance.v3.util.AgeCalculator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Service de tarification Assistance Voyage — séparé du service de lecture
 * ({@link com.bancassurance.v3.service.AssistanceVoyageV1Service}) pour isoler
 * le calcul de prime ({@link #calculerPrime}).
 *
 * <p>La grille {@code TARIF_ASSIST} est interrogée par {@code id_duree} +
 * {@code id_type_abonnement}. Si aucune ligne ne correspond, une HTTP 501 est
 * renvoyée (règle R-06 : grille tarifaire manquante).
 */
@Service
@Transactional(readOnly = true)
public class AvTarifService {

    private final TarifAssistRepository tarifRepository;

    public AvTarifService(TarifAssistRepository tarifRepository) {
        this.tarifRepository = tarifRepository;
    }

    /**
     * Calcule la prime totale d'un devis Assistance Voyage.
     *
     * <p>La prime unitaire est lue dans la grille {@code TARIF_ASSIST}
     * ({@code id_duree} + {@code id_type_abonnement}). Elle est majorée selon
     * l'âge de l'adhérent (règle D-06) puis multipliée par le nombre de personnes
     * (défaut 1).
     *
     * @param request la requête de tarification (jamais null)
     * @return la prime totale arrondie à 2 décimales
     * @throws ResponseStatusException HTTP 501 si aucune grille ne correspond
     */
    public BigDecimal calculerPrime(AvTarifRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Requête de tarification obligatoire.");
        }

        Long idDuree = extraireIdDuree(request.formule());
        Long idTypeAbonnement = extraireIdTypeAbonnement(request.formule());

        TarifAssist grille = tarifRepository.findByIdDureeAndIdTypeAbonnement(idDuree, idTypeAbonnement)
            .orElseThrow(() -> new ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_IMPLEMENTED,
                "Aucune grille tarifaire Assistance Voyage pour durée=" + idDuree
                    + " et type d'abonnement=" + idTypeAbonnement
            ));

        BigDecimal primeUnitaire = grille.getPrime() != null ? grille.getPrime() : BigDecimal.ZERO;

        // Majoration éventuelle selon l'âge (règle D-06 : années + mois/100 si mois>=1)
        BigDecimal facteurMajoration = BigDecimal.ONE;
        if (request.dateNaissance() != null && !request.dateNaissance().isBlank()) {
            Double age = AgeCalculator.calculerAge(request.dateNaissance());
            if (age != null && grille.getAgemax() != null && grille.getAgemin() != null) {
                int ageInt = age.intValue();
                if (ageInt >= grille.getAgemin() && ageInt <= grille.getAgemax() && grille.getMajoration() != null) {
                    facteurMajoration = facteurMajoration.add(grille.getMajoration().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
                }
            }
        }

        int nombrePersonnes = (request.nombrePersonnes() != null && request.nombrePersonnes() > 0)
            ? request.nombrePersonnes() : 1;

        return primeUnitaire
            .multiply(facteurMajoration)
            .multiply(BigDecimal.valueOf(nombrePersonnes))
            .setScale(2, RoundingMode.HALF_UP);
    }

    /** Déduit id_duree depuis le libellé de formule (ex. "30J" → 30). */
    private Long extraireIdDuree(String formule) {
        if (formule == null) {
            return null;
        }
        String digits = formule.replaceAll("\\D+", "");
        return digits.isBlank() ? null : Long.valueOf(digits);
    }

    /** Déduit id_type_abonnement depuis le libellé de formule (ex. "TYPE_A" → 1). */
    private Long extraireIdTypeAbonnement(String formule) {
        if (formule == null) {
            return null;
        }
        String letters = formule.replaceAll("[^A-Za-z]", "").toUpperCase();
        return switch (letters) {
            case "A" -> 1L;
            case "B" -> 2L;
            case "C" -> 3L;
            default -> null;
        };
    }
}
