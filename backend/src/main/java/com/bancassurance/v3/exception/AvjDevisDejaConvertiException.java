package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Un contrat Avenir Jeunesse est déjà converti depuis ce devis
 * (anti-double conversion). HTTP 409.
 */
public class AvjDevisDejaConvertiException extends ResponseStatusException {

    public AvjDevisDejaConvertiException(String message) {
        super(HttpStatus.CONFLICT, message);
    }
}