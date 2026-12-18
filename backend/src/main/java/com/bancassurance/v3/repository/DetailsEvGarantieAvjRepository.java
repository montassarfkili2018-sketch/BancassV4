package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.DetailsEvGarantieAvj;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository des détails événements garantie Avenir Jeunesse — mappé sur la table legacy DETAILS_EV_GARANTIE_AVJ.
 * PK par SEQUENCE ID_DETAILS_EV_GARANTIE_AVJ (pas de MAX+1).
 */
@Repository
public interface DetailsEvGarantieAvjRepository extends JpaRepository<DetailsEvGarantieAvj, Long> {

    /** Détails par garantie, qualité, risque, type événement. */
    @Query("SELECT d FROM DetailsEvGarantieAvj d WHERE d.codGar = :codGar AND d.idQualite = :idQualite AND d.idRiskAvj = :idRiskAvj AND d.typeEv = :typeEv AND d.actif = 'O'")
    List<DetailsEvGarantieAvj> findByCodGarAndIdQualiteAndIdRiskAvjAndTypeEvAndActif(
            @Param("codGar") String codGar,
            @Param("idQualite") Long idQualite,
            @Param("idRiskAvj") Long idRiskAvj,
            @Param("typeEv") String typeEv);
}