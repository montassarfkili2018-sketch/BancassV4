package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Aucune grille tarifaire Assistance Voyage ne correspond aux critères
 * (durée + type d'abonnement). HTTP 501 — règle R-06.
 */
public class TarifNonDisponibleException extends ResponseStatusException {

    public TarifNonDisponibleException(String message) {
        super(HttpStatus.NOT_IMPLEMENTED, message);
    }
}
