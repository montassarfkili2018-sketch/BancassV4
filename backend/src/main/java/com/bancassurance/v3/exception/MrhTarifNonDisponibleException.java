package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Aucune grille tarifaire Multirisque Habitation ne correspond aux critères
 * du pack/devis demandé. HTTP 501 — règle R-02 (grille TARIF_MRH non chargée).
 */
public class MrhTarifNonDisponibleException extends ResponseStatusException {

    public MrhTarifNonDisponibleException(String message) {
        super(HttpStatus.NOT_IMPLEMENTED, message);
    }
}
