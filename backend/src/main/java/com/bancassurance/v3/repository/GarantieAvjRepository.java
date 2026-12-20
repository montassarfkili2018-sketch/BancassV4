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
 * PK par SEQUENCE ID_GAR_AVJ (pas de MAX+1).
 */
@Repository
public interface GarantieAvjRepository extends JpaRepository<GarantieAvj, Long> {

    /** Garanties par code. */
    @Query("SELECT g FROM GarantieAvj g WHERE g.codGar = :codGar")
    Optional<GarantieAvj> findByCodGar(@Param("codGar") String codGar);

    /** Liste des garanties. */
    List<GarantieAvj> findAll();
}