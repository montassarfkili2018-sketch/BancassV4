package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.GarantieAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository des garanties Avenir Jeunesse — mappé sur la table legacy GARANTIE_AVJ.
 * PK par SEQUENCE ID_GARANTIE_AVJ (pas de MAX+1).
 */
@Repository
public interface GarantieAvjRepository extends JpaRepository<GarantieAvj, Long> {

    /** Garanties actives par code. */
    @Query("SELECT g FROM GarantieAvj g WHERE g.codGar = :codGar AND g.actif = 'O'")
    Optional<GarantieAvj> findByCodGarAndActif(@Param("codGar") String codGar);

    /** Liste des garanties actives ordonnées. */
    @Query("SELECT g FROM GarantieAvj g WHERE g.actif = 'O' ORDER BY g.ordre ASC")
    List<GarantieAvj> findAllActivesOrderByOrdre();
}