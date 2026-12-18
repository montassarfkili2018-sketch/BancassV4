package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TauxgarMrh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository de la grille de taux MRH — mappé sur la table legacy TAUXGAR_MRH.
 * PK = CODE_GAR (VARCHAR) — pas de sequence sur cette table.
 * Colonnes legacy : LIB_GAR, TYPE_GAR, PACK1..PACK5 (VARCHAR), TAUXGARPAC1..TAUXGARPAC5 (NUMBER).
 * Lecture seule depuis la base legacy (pas de chargement de production).
 */
@Repository
public interface TauxgarMrhRepository extends JpaRepository<TauxgarMrh, String> {

    /** Taux d'une garantie par son code (PK). */
    Optional<TauxgarMrh> findByCodeGar(String codeGar);
}