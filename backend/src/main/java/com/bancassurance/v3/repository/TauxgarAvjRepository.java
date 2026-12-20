package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TauxgarAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des taux garantie Avenir Jeunesse — mappé sur la table legacy TAUXGAR_AVJ.
 * PK par CODE_GAR (VARCHAR PRIMARY KEY).
 */
@Repository
public interface TauxgarAvjRepository extends JpaRepository<TauxgarAvj, String> {

    /** Taux par code de garantie. */
    @Query("SELECT t FROM TauxgarAvj t WHERE t.codGar = :codGar")
    Optional<TauxgarAvj> findByCodGar(@Param("codGar") String codGar);
}