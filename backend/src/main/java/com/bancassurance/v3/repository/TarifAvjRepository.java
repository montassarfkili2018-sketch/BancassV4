package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TarifAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository des tarifs Avenir Jeunesse — mappé sur la table legacy TARIF_AVJ.
 * PK par SEQUENCE ID_TARIF_AVJ (pas de MAX+1).
 */
@Repository
public interface TarifAvjRepository extends JpaRepository<TarifAvj, Long> {

    /** Liste des tarifs. */
    List<TarifAvj> findAll();
}
