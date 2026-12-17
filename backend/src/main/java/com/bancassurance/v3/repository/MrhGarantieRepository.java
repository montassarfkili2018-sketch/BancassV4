package com.bancassurance.v3.repository;

import com.bancassurance.v3.entity.MrhGarantie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository des garanties Multirisque Habitation ({@code mrh_garanties}).
 *
 * <p>Table de garanties rattachées à un devis (devis_id) et/ou un contrat
 * (contrat_id). Clé primaire {@code id} en AUTOINCREMENT.
 */
@Repository
public interface MrhGarantieRepository extends JpaRepository<MrhGarantie, Long> {

    /** Toutes les garanties d'un devis, ordonnées par code de garantie. */
    List<MrhGarantie> findByDevisIdOrderByCodeGarantie(Long devisId);

    /** Toutes les garanties d'un contrat, ordonnées par code de garantie. */
    List<MrhGarantie> findByContratIdOrderByCodeGarantie(Long contratId);

    /** Garantie d'un devis par code (récupération unitaire). */
    Optional<MrhGarantie> findByDevisIdAndCodeGarantie(Long devisId, String codeGarantie);
}
