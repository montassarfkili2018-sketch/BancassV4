package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TarifMrh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository Oracle/H2 des grilles tarifaires MRH ({@code TARIF_MRH}).
 * Table de référence créée vide par la migration (R-02) : aucune écriture runtime
 * par le développeur, les données proviennent de l'actuariat (grille officielle legacy).
 */
@Repository
public interface TarifMrhRepository extends JpaRepository<TarifMrh, Long> {

    /** Tarif d'un pack donné (unique sur pack_code). */
    Optional<TarifMrh> findByPackCode(String packCode);

    /** Tous les packs actifs. */
    List<TarifMrh> findByActifTrue();
}
