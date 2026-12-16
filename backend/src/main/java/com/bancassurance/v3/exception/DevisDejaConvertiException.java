package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Un contrat Assistance Voyage est déjà converti depuis ce devis
 * (anti-double conversion). HTTP 409.
 */
public class DevisDejaConvertiException extends ResponseStatusException {

    public DevisDejaConvertiException(String message) {
        super(HttpStatus.CONFLICT, message);
    }
}
