package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TauxgarAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des taux garantie Avenir Jeunesse — mappé sur la table legacy TAUXGAR_AVJ.
 * PK par SEQUENCE ID_TAUXGAR_AVJ (pas de MAX+1).
 */
@Repository
public interface TauxgarAvjRepository extends JpaRepository<TauxgarAvj, Long> {

    /** Taux par garantie, qualité, risque. */
    @Query("SELECT t FROM TauxgarAvj t WHERE t.codGar = :codGar AND t.idQualite = :idQualite AND t.idRiskAvj = :idRiskAvj AND t.actif = 'O'")
    Optional<TauxgarAvj> findByCodGarAndIdQualiteAndIdRiskAvjAndActif(
            @Param("codGar") String codGar,
            @Param("idQualite") Long idQualite,
            @Param("idRiskAvj") Long idRiskAvj);
}