package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.DetailsEvGarantieAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository des détails événements garantie Avenir Jeunesse — mappé sur la table legacy DETAILS_EV_GARANTIE_AVJ.
 * PK par SEQUENCE ID_DETAIL_EV_GAR (pas de MAX+1).
 */
@Repository
public interface DetailsEvGarantieAvjRepository extends JpaRepository<DetailsEvGarantieAvj, Long> {

    /** Détails par code de garantie. */
    List<DetailsEvGarantieAvj> findByCodGar(@Param("codGar") String codGar);
}