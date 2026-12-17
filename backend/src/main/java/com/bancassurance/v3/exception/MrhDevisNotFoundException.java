package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Devis Multirisque Habitation introuvable. HTTP 404.
 */
public class MrhDevisNotFoundException extends ResponseStatusException {

    public MrhDevisNotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, message);
    }
}
