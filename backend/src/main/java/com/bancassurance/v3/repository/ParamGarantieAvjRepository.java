package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.ParamGarantieAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des paramètres garantie Avenir Jeunesse — mappé sur la table legacy PARAM_GARANTIE_AVJ.
 * PK par CODE_GAR (VARCHAR PRIMARY KEY).
 */
@Repository
public interface ParamGarantieAvjRepository extends JpaRepository<ParamGarantieAvj, String> {

    /** Paramètres par code de garantie. */
    @Query("SELECT p FROM ParamGarantieAvj p WHERE p.codGar = :codGar")
    Optional<ParamGarantieAvj> findByCodGar(@Param("codGar") String codGar);
}