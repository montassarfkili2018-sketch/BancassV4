package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.MrhGarantie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository des garanties Multirisque Habitation — mappé sur la table legacy GARANTIE_MRH.
 * PK par SEQUENCE GARANTIEMRH.
 * Colonnes legacy : COD_GAR (VARCHAR), PRM_GAR, ID_ADHESION, ID_PROPOSITION.
 */
@Repository
public interface MrhGarantieRepository extends JpaRepository<MrhGarantie, Long> {

    /** Toutes les garanties d'une proposition (devis), ordonnées par code de garantie. */
    List<MrhGarantie> findByIdPropositionOrderByCodGar(Long idProposition);

    /** Toutes les garanties d'une adhésion (contrat), ordonnées par code de garantie. */
    List<MrhGarantie> findByIdAdhesionOrderByCodGar(Long idAdhesion);

    /** Garantie d'une proposition par code (récupération unitaire). */
    Optional<MrhGarantie> findByIdPropositionAndCodGar(@Param("idProposition") Long idProposition, @Param("codGar") String codGar);

    /** Garantie d'une adhésion par code (récupération unitaire). */
    Optional<MrhGarantie> findByIdAdhesionAndCodGar(@Param("idAdhesion") Long idAdhesion, @Param("codGar") String codGar);

    /** Suppression des garanties d'une proposition (pour annulation/conversion). */
    @Query("DELETE FROM MrhGarantie g WHERE g.idProposition = :idProposition")
    void deleteByIdProposition(@Param("idProposition") Long idProposition);
}