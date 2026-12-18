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
import java.util.Optional;

/**
 * Service de tarification Multirisque Habitation (MRH) — Legacy-First.
 * Mappé sur les tables legacy TARIF_MRH (PK ID_TARIF_MRH par SEQUENCE) et
 * TAUXGAR_MRH (PK CODE_GAR VARCHAR, colonnes PACK1..PACK5, TAUXGARPAC1..TAUXGARPAC5).
 *
 * <p>S'inspire du pattern {@link AvTarifService} : la grille {@code TARIF_MRH}
 * est interrogée. Si aucune ligne ne correspond, une HTTP 501 est renvoyée (règle R-02).
 *
 * <p>Les taux {@code TAUXGAR_MRH} sont lus par CODE_GAR pour appliquer
 * les majorations selon le pack (PACK1..PACK5 ↔ TAUXGARPAC1..TAUXGARPAC5).
 *
 * <p><b>Points de vigilance (D-06, D-07) :</b> sans les 2 requêtes SQL Oracle recette
 * (<code>SELECT DISTINCT pack1..pack5 FROM TAUXGAR_MRH</code> et
 * <code>SELECT code_gar, pack1..pack5 FROM TAUXGAR_MRH</code>),
 * le format exact des colonnes {@code pack1..pack5} et la contradiction
 * {@code PAC} vs {@code SER} (D-06) n'ont pas pu être vérifiés.
 * Le service accepte les 6 valeurs V015 (ETU, PNO, PAC, SEC, SEP, SER) et traite
 * PAC et SER comme des packs distincts, conformément à V015.
 *
 * <p>TODO D-06 : Valider le mapping exact PACK1..PACK5 → codes packs legacy.
 * <p>TODO D-07 : Valider la formule de calcul exacte (prime_base + Σ(valeur_batie × taux/100) + frais).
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
     * Calcule la prime TTC d'un devis MRH (table PROPOSITION).
     *
     * @param packCode code du pack (ETU, PNO, PAC, SEC, SEP, SER), jamais null ni vide
     * @param request  requête de création de devis (jamais null)
     * @return prime TTC arrondie au millième (Règle Round3)
     * @throws MrhTarifNonDisponibleException HTTP 501 si aucune grille active
     */
    public BigDecimal calculerPrime(String packCode, MrhDevisCreateRequest request) {
        if (packCode == null || packCode.isBlank()) {
            throw new IllegalArgumentException("packCode obligatoire.");
        }
        if (request == null) {
            throw new IllegalArgumentException("Requête de tarification obligatoire.");
        }

        // 1. Grille tarifaire (table TARIF_MRH — lecture seule, une seule ligne legacy)
        // En legacy, TARIF_MRH n'a pas de pack_code — une seule grille paramétrique.
        // On prend la première (et unique) ligne.
        TarifMrh grille = tarifMrhRepository.findFirstByOrderByIdTarifMrhAsc()
            .orElseThrow(() -> new MrhTarifNonDisponibleException(
                "Aucune grille tarifaire MRH (TARIF_MRH) trouvée en base legacy."));

        // 2. Taux de garanties pour ce pack (table TAUXGAR_MRH — PK CODE_GAR)
        // Chaque garantie a 5 colonnes PACK1..PACK5 (codes packs) et 5 colonnes TAUXGARPAC1..5.
        // On trouve les garanties où packCode correspond à l'une des PACK1..PACK5.
        Iterable<TauxgarMrh> allTaux = tauxgarMrhRepository.findAll();

        // 3. Prime de base = prix_piece de la grille (legacy: PRIX_PIECE)
        BigDecimal prime = grille.getPrixPiece() != null ? grille.getPrixPiece() : ZERO;

        // 4. Majorations garanties selon le pack
        // Pour chaque ligne TAUXGAR_MRH, vérifier si packCode correspond à PACK1..PACK5
        // et appliquer le TAUXGARPAC correspondant.
        BigDecimal valeurBatie = request.capital() != null ? request.capital() : ZERO; // CAPITAL = valeur bâtie

        for (TauxgarMrh t : allTaux) {
            int packIndex = findPackIndex(t, packCode);
            if (packIndex >= 0) {
                BigDecimal tauxVal = getTauxForPack(t, packIndex);
                if (tauxVal != null && tauxVal.compareTo(ZERO) > 0) {
                    // Formule legacy: prime += valeur_batie * taux / 100
                    prime = prime.add(
                        valeurBatie.multiply(tauxVal).divide(CENT, 6, RoundingMode.HALF_UP)
                    );
                }
            }
        }

        // 5. Ajout PRM_ASSH (prime assistance) si applicable
        // TODO D-07: valider si PRM_ASSH s'ajoute systématiquement ou selon garantie ASS_H (code 10)
        if (grille.getPrmAssh() != null && grille.getPrmAssh().compareTo(ZERO) > 0) {
            prime = prime.add(grille.getPrmAssh());
        }

        // 6. Ajout PRM_SCOLAIRE si applicable (garantie code 15 = AS)
        if (grille.getPrmScolaire() != null && grille.getPrmScolaire().compareTo(ZERO) > 0) {
            prime = prime.add(grille.getPrmScolaire());
        }

        // 7. Réduction appartement (RED_APPARTEMENT en %)
        if (grille.getRedAppartement() != null && grille.getRedAppartement().compareTo(ZERO) > 0) {
            BigDecimal reduction = prime.multiply(grille.getRedAppartement()).divide(CENT, 6, RoundingMode.HALF_UP);
            prime = prime.subtract(reduction);
        }

        // 8. Arrondi Round3 (millième, HALF_UP) — Règle Round3
        return round3(prime);
    }

    /**
     * Trouve l'index (0..4) du pack dans PACK1..PACK5.
     * Retourne -1 si le packCode n'est pas trouvé.
     */
    private int findPackIndex(TauxgarMrh t, String packCode) {
        if (packCode.equals(t.getPack1())) return 0;
        if (packCode.equals(t.getPack2())) return 1;
        if (packCode.equals(t.getPack3())) return 2;
        if (packCode.equals(t.getPack4())) return 3;
        if (packCode.equals(t.getPack5())) return 4;
        return -1;
    }

    /**
     * Récupère le taux pour l'index de pack donné (0..4 → TAUXGARPAC1..5).
     */
    private BigDecimal getTauxForPack(TauxgarMrh t, int packIndex) {
        return switch (packIndex) {
            case 0 -> t.getTauxGarPac1();
            case 1 -> t.getTauxGarPac2();
            case 2 -> t.getTauxGarPac3();
            case 3 -> t.getTauxGarPac4();
            case 4 -> t.getTauxGarPac5();
            default -> null;
        };
    }

    /** Arrondi au millième (3 décimales, HALF_UP) — Règle Round3. */
    private static BigDecimal round3(BigDecimal value) {
        return value.setScale(3, RoundingMode.HALF_UP);
    }
}