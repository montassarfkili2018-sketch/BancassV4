package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.MrhDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository des détails Multirisque Habitation — mappé sur la table legacy DETAIL_MRH.
 * PK par SEQUENCE DETAILMRH.
 * Colonnes legacy : AREA, FURNITUREPRICE, NBRPIECELESS, NBRPIECEMORE,
 * TYPE_CONTRAT, DUREE, ID_RISK_MRH, ID_QUALITE.
 */
@Repository
public interface MrhDetailRepository extends JpaRepository<MrhDetail, Long> {

    /** Détail MRH par identifiant (ID_DETAIL_MRH). */
    Optional<MrhDetail> findByIdDetailMrh(Long idDetailMrh);
}