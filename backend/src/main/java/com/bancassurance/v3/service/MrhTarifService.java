package com.bancassurance.v3.service;

import com.bancassurance.v3.dto.MrhDtos.MrhDevisCreateRequest;
import com.bancassurance.v3.entity.TarifMrh;
import com.bancassurance.v3.entity.TauxgarMrh;
import com.bancassurance.v3.exception.MrhTarifNonDisponibleException;
import com.bancassurance.v3.repository.TarifMrhRepository;
import com.bancassurance.v3.repository.TauxgarMrhRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Service de tarification Multirisque Habitation (MRH).
 *
 * <p>S'inspire du pattern {@link AvTarifService} : la grille {@code TARIF_MRH}
 * est interrogée par {@code pack_code}. Si aucune ligne ne correspond, une HTTP
 * 501 est renvoyée (règle R-02 : grille TARIF_MRH non chargée en production).
 *
 * <p>Les taux {@code TAUXGAR_MRH} sont lus par {@code pack_code} pour appliquer
 * les majorations de garantie. Aucun coefficient n'est inventé : toutes les
 * valeurs proviennent des grilles legacy (TARIF_MRH + TAUXGAR_MRH).
 *
 * <p><b>Point de vigilance :</b> sans les 2 requêtes SQL Oracle recette
 * (<code>SELECT DISTINCT pack1..pack5 FROM TAUXGAR_MRH</code> et
 * <code>SELECT pack_code, COUNT(*) FROM TAUXGAR_MRH GROUP BY pack_code</code>),
 * le format exact des colonnes {@code pack1..pack5} et la contradiction
 * {@code PAC} vs {@code SER} (D-06) n'ont pas pu être vérifiés. Le service
 * accepte les 6 valeurs V015 (ETU, PNO, PAC, SEC, SEP, SER) et traite PAC et
 * SER comme des packs distincts, conformément à V015.
 */
@Service
@Transactional(readOnly = true)
public class MrhTarifService {

    private static final BigDecimal ZERO = BigDecimal.ZERO;
    private static final BigDecimal CENT = BigDecimal.valueOf(100);

    private final TarifMrhRepository tarifMrhRepository;
    private final TauxgarMrhRepository tauxgarMrhRepository;

    public MrhTarifService(TarifMrhRepository tarifMrhRepository,
                           TauxgarMrhRepository tauxgarMrhRepository) {
        this.tarifMrhRepository = tarifMrhRepository;
        this.tauxgarMrhRepository = tauxgarMrhRepository;
    }

    /**
     * Calcule la prime TTC d'un devis MRH.
     *
     * @param packCode code du pack (ETU, PNO, PAC, SEC, SEP, SER), jamais null ni vide
     * @param request  requête de création de devis (jamais null)
     * @return prime TTC arrondie au millième (Règle Round3)
     * @throws MrhTarifNonDisponibleException HTTP 501 si aucune grille active pour le pack
     */
    public BigDecimal calculerPrime(String packCode, MrhDevisCreateRequest request) {
        if (packCode == null || packCode.isBlank()) {
            throw new IllegalArgumentException("packCode obligatoire.");
        }
        if (request == null) {
            throw new IllegalArgumentException("Requête de tarification obligatoire.");
        }

        // 1. Grille tarifaire par pack (règle R-02 : 501 si absente ou inactif)
        TarifMrh grille = tarifMrhRepository.findByPackCode(packCode)
            .filter(TarifMrh::getActif)
            .orElseThrow(() -> new MrhTarifNonDisponibleException(
                "Aucune grille tarifaire MRH active pour le pack " + packCode));

        // 2. Taux actifs pour ce pack, ordonnés par ordre d'affichage
        List<TauxgarMrh> taux = tauxgarMrhRepository.findByPackCodeAndActifTrueOrderByOrdreAffichage(packCode);

        // 3. Prime de base = prix_piece de la grille
        BigDecimal prime = grille.getPrixPiece() != null ? grille.getPrixPiece() : ZERO;

        // 4. Application des taux de garantie sélectionnées.
        //    Chaque taux est appliqué sur la valeur bâtie (taux en pourcentage).
        //    La formule exacte dépend des grilles legacy Oracle (en attente des 2 SQL).
        BigDecimal valeurBatie = request.valeurBatie() != null ? request.valeurBatie() : ZERO;

        for (TauxgarMrh t : taux) {
            BigDecimal tauxVal = t.getTaux() != null ? t.getTaux() : ZERO;
            if (tauxVal.compareTo(ZERO) > 0) {
                prime = prime.add(
                    valeurBatie.multiply(tauxVal).divide(CENT, 6, RoundingMode.HALF_UP)
                );
            }
        }

        // 5. Arrondi Round3 (millième, HALF_UP)
        return round3(prime);
    }

    /** Arrondi au millième (3 décimales, HALF_UP) — Règle Round3. */
    private static BigDecimal round3(BigDecimal value) {
        return value.setScale(3, RoundingMode.HALF_UP);
    }
}
