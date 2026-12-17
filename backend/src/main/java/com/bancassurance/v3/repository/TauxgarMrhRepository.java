package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.TauxgarMrh;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository de la grille de taux MRH ({@code TAUXGAR_MRH}).
 *
 * <p>Table de référence créée vide par la migration (R-02) : une ligne par
 * garantie × pack (jusqu'à 17 garanties × 6 packs = 102 lignes). Aucune écriture
 * runtime par le développeur, les données proviennent de l'actuariat.
 */
@Repository
public interface TauxgarMrhRepository extends JpaRepository<TauxgarMrh, Long> {

    /** Tous les taux d'un pack donné, ordonnés par ordre d'affichage. */
    List<TauxgarMrh> findByPackCodeOrderByOrdreAffichage(String packCode);

    /** Tous les taux actifs d'un pack donné. */
    List<TauxgarMrh> findByPackCodeAndActifTrueOrderByOrdreAffichage(String packCode);

    /** Tous les taux d'une garantie donnée (tous packs confondus). */
    List<TauxgarMrh> findByCodeGarantieOrderByPackCode(Long codeGarantie);
}
