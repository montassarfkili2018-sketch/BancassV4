package com.bancassurance.v3.util;

import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

/**
 * Calcul de l'âge pour la tarification Assistance Voyage (règle D-06).
 *
 * <p>La date de naissance est fournie au format texte {@code YYYY-MM-DD} (fidélité
 * au backend Node qui stocke les dates en TEXT). L'âge s'exprime en années entières,
 * arrondi à 2 décimales : si le mois de différence est ≥ 1, on ajoute mois/100
 * (ex. 25 ans et 4 mois → 25,04). Retourne {@code null} si la date est invalide.
 */
public final class AgeCalculator {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private AgeCalculator() {}

    /**
     * Calcule l'âge à partir d'une date de naissance au format {@code YYYY-MM-DD}.
     *
     * @param dateNaissance la date de naissance (jamais null en appel normal)
     * @return l'âge en années (2 décimales max), ou {@code null} si invalide
     */
    public static Double calculerAge(String dateNaissance) {
        if (dateNaissance == null || dateNaissance.isBlank()) {
            return null;
        }
        LocalDate naissance;
        try {
            naissance = LocalDate.parse(dateNaissance.trim(), FMT);
        } catch (DateTimeParseException e) {
            return null;
        }
        LocalDate aujourdHui = LocalDate.now();
        Period periode = Period.between(naissance, aujourdHui);
        int annees = periode.getYears();
        int mois = periode.getMonths();
        double age = annees + (mois >= 1 ? mois / 100.0 : 0.0);
        return Math.round(age * 100.0) / 100.0;
    }
}
