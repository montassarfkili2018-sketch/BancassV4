package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TarifAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository des tarifs Avenir Jeunesse — mappé sur la table legacy TARIF_AVJ.
 * PK par SEQUENCE ID_TARIF_AVJ (pas de MAX+1).
 */
@Repository
public interface TarifAvjRepository extends JpaRepository<TarifAvj, Long> {

    /** Tarif par code. */
    @Query("SELECT t FROM TarifAvj t WHERE t.codTarif = :codTarif AND t.actif = 'O'")
    Optional<TarifAvj> findByCodTarifAndActif(@Param("codTarif") String codTarif);

    /** Liste des tarifs actifs. */
    @Query("SELECT t FROM TarifAvj t WHERE t.actif = 'O'")
    List<TarifAvj> findAllActifs();
}