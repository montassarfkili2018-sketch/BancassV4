package com.bancassurance.v3.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Un contrat Multirisque Habitation est déjà converti depuis ce devis
 * (anti-double conversion). HTTP 409.
 */
public class MrhDevisDejaConvertiException extends ResponseStatusException {

    public MrhDevisDejaConvertiException(String message) {
        super(HttpStatus.CONFLICT, message);
    }
}
