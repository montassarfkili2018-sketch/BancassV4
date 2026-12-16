package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Devis Assistance Voyage introuvable. HTTP 404.
 */
public class DevisNotFoundException extends ResponseStatusException {

    public DevisNotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, message);
    }
}
