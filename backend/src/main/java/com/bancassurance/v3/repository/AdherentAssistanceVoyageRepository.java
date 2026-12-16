package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.AdherentAssistanceVoyage;
import org.springframework.context.annotation.Profile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository SQLite des adhérents Assistance Voyage (profil {@code sqlite} uniquement).
 * Clé {@code id} AUTOINCREMENT côté base (exception du module AVJ).
 */
@Repository
@Profile("sqlite")
public interface AdherentAssistanceVoyageRepository extends JpaRepository<AdherentAssistanceVoyage, Long> {

    List<AdherentAssistanceVoyage> findByDevisSourceIdOrderByIdAsc(Long devisSourceId);

    List<AdherentAssistanceVoyage> findByContratIdOrderByIdAsc(Long contratId);
}
