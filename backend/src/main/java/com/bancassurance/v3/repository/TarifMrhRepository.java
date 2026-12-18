package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TarifMrh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des grilles tarifaires MRH — mappé sur la table legacy TARIF_MRH.
 * PK par SEQUENCE ID_TARIF_MRH.
 * Colonnes legacy uniquement : MAJOR_INHAB, PRIX_PIECE, PRM_ASSH, PRM_SCOLAIRE, RED_APPARTEMENT.
 * Lecture seule depuis la base legacy (pas de chargement de production).
 */
@Repository
public interface TarifMrhRepository extends JpaRepository<TarifMrh, Long> {

    /** Tarif d'un pack donné (unique — une ligne par pack). */
    Optional<TarifMrh> findFirstByOrderByIdTarifMrhAsc();
}