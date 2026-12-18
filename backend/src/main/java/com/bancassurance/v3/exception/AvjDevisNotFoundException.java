package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Devis Avenir Jeunesse introuvable. HTTP 404.
 */
public class AvjDevisNotFoundException extends ResponseStatusException {

    public AvjDevisNotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, message);
    }
}