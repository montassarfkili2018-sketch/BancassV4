package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.ParamGarantieAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository des paramètres garantie Avenir Jeunesse — mappé sur la table legacy PARAM_GARANTIE_AVJ.
 * PK par SEQUENCE ID_PARAM_GARANTIE_AVJ (pas de MAX+1).
 */
@Repository
public interface ParamGarantieAvjRepository extends JpaRepository<ParamGarantieAvj, Long> {

    /** Paramètres par garantie, qualité, risque. */
    @Query("SELECT p FROM ParamGarantieAvj p WHERE p.codGar = :codGar AND p.idQualite = :idQualite AND p.idRiskAvj = :idRiskAvj AND p.actif = 'O'")
    Optional<ParamGarantieAvj> findByCodGarAndIdQualiteAndIdRiskAvjAndActif(
            @Param("codGar") String codGar,
            @Param("idQualite") Long idQualite,
            @Param("idRiskAvj") Long idRiskAvj);

    /** Liste des paramètres actifs pour une garantie. */
    @Query("SELECT p FROM ParamGarantieAvj p WHERE p.codGar = :codGar AND p.actif = 'O'")
    List<ParamGarantieAvj> findByCodGarAndActif(@Param("codGar") String codGar);
}