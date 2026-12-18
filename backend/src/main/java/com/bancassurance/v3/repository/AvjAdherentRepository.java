package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.AvjAdherent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository des adhérents Avenir Jeunesse — mappé sur la table legacy ASSURE.
 * PK par SEQUENCE ID_ADHERENT (pas de MAX+1).
 * Recherche scopée par proposition (ID_PROPOSITION) ou adhésion (ID_ADHESION).
 */
@Repository
public interface AvjAdherentRepository extends JpaRepository<AvjAdherent, Long> {

    /** Adhérents d'une proposition (devis) donné. */
    @Query("SELECT a FROM AvjAdherent a WHERE a.idProposition = :idProposition")
    List<AvjAdherent> findByIdProposition(@Param("idProposition") Long idProposition);

    /** Adhérents d'une adhésion (contrat) donnée. */
    @Query("SELECT a FROM AvjAdherent a WHERE a.idAdhesion = :idAdhesion")
    List<AvjAdherent> findByIdAdhesion(@Param("idAdhesion") Long idAdhesion);

    /** Adhérent par identifiant (ID_ADHERENT). */
    Optional<AvjAdherent> findByIdAdherent(Long idAdherent);
}