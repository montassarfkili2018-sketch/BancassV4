package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TarifAssist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository Oracle/H2 des grilles tarifaires Assistance Voyage ({@code TARIF_ASSIST}).
 * Table de référence alimentée par la migration V3 (aucune écriture runtime).
 */
@Repository
public interface TarifAssistRepository extends JpaRepository<TarifAssist, Long> {

    Optional<TarifAssist> findByIdDureeAndIdTypeAbonnement(Long idDuree, Long idTypeAbonnement);
}
