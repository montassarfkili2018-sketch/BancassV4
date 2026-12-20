package com.bancassurance.v3;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * D5 — isolation des seeds AVJ / intégrité de référence (profil H2).
 *
 * Garantit que le seed AVJ (GARANTIE_AVJ, DETAILS_EV_GARANTIE_AVJ) n'est
 * JAMAIS rattaché aux propositions/adhésions MRH du seed (aucune ligne AVJ
 * de PROPOSITION/ADHESION n'existant) et que chaque CODE_GAR AVJ résout dans
 * PARAM_GARANTIE_AVJ. Les seeds MRH (GARANTIE_MRH → PROP-MRH-00x/POL-MRH-00x)
 * restent intacts et servent de contrôle.
 *
 * CE QUI EST PRUVÉ : exécution réelle de schema-legacy-h2.sql + data.sql
 * (sql.init.mode: always, profil h2) puis vérification SQL des seeds.
 * CE QUI N'EST PAS PRUVÉ : la compatibilité Oracle (profil h2 = MODE=Oracle,
 * ddl-auto: none, aucun accès à une base Oracle).
 *
 * Base dédiée (bancassurance_avj_seed) : évite le conflit de contexte avec
 * les autres IT re-initialisant la base partagée "bancassurance" (même
 * convention que ClientJpaMappingH2IT).
 *
 * Les assertions sont scoping par motif de numéro (PROP-MRH-% / POL-MRH-%)
 * car data.sql contient aussi des lignes PROP-TEST/POL-TEST de la section 5
 * (blocs d'autres modules, non altérés par D5).
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:bancassurance_avj_seed;MODE=Oracle;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1"
})
@ActiveProfiles("h2")
class AvjSeedIsolationH2IT {

    @Autowired
    private JdbcTemplate jdbc;

    private int count(String sql) {
        Integer n = jdbc.queryForObject(sql, Integer.class);
        return n == null ? 0 : n;
    }

    /** D5 — aucune ligne GARANTIE_AVJ/DETAILS_EV_GARANTIE_AVJ ne pointe vers
     *  une proposition/adhésion (MRH ou autre) dans les tables partagées. */
    @Test
    void avjSeedsNeSontJamaisAssociesAuxPropositionsOuAdhesionsMrh() {
        int garAvjVersMrh = count(
                "SELECT COUNT(*) FROM GARANTIE_AVJ g "
                        + "LEFT JOIN PROPOSITION p ON g.ID_PROPOSITION = p.ID_PROPOSITION "
                        + "LEFT JOIN ADHESION a ON g.ID_ADHESION = a.ID_ADHESION "
                        + "WHERE (p.NPROPOSITION LIKE 'PROP-MRH%' OR a.NADHESION LIKE 'POL-MRH%') "
                        + "   OR g.ID_PROPOSITION IS NOT NULL "
                        + "   OR g.ID_ADHESION IS NOT NULL");
        int devAvjVersMrh = count(
                "SELECT COUNT(*) FROM DETAILS_EV_GARANTIE_AVJ d "
                        + "LEFT JOIN PROPOSITION p ON d.ID_PROPOSITION = p.ID_PROPOSITION "
                        + "LEFT JOIN ADHESION a ON d.ID_ADHESION = a.ID_ADHESION "
                        + "WHERE (p.NPROPOSITION LIKE 'PROP-MRH%' OR a.NADHESION LIKE 'POL-MRH%') "
                        + "   OR d.ID_PROPOSITION IS NOT NULL "
                        + "   OR d.ID_ADHESION IS NOT NULL");

        assertEquals(0, garAvjVersMrh,
                "D5 : GARANTIE_AVJ ne doit référencier ni proposition ni adhésion (MRH ou autre) dans le seed");
        assertEquals(0, devAvjVersMrh,
                "D5 : DETAILS_EV_GARANTIE_AVJ ne doit référencier ni proposition ni adhésion (MRH ou autre) dans le seed");
    }

    /** D5 — les seeds AVJ existent (2 GARANTIE_AVJ, 2 DETAILS_EV, référentiels)
     *  et leurs CODE_GAR résolvent tous dans PARAM_GARANTIE_AVJ. */
    @Test
    void avjSeedsPresentSetReferenceSaines() {
        assertEquals(2, count("SELECT COUNT(*) FROM GARANTIE_AVJ"));
        assertEquals(2, count("SELECT COUNT(*) FROM DETAILS_EV_GARANTIE_AVJ"));
        assertEquals(3, count("SELECT COUNT(*) FROM PARAM_GARANTIE_AVJ"));
        assertEquals(3, count("SELECT COUNT(*) FROM TAUXGAR_AVJ"));
        assertEquals(1, count("SELECT COUNT(*) FROM TARIF_AVJ"));
        assertEquals(2, count("SELECT COUNT(*) FROM DETAIL_AVJ"));

        int orphelins = count(
                "SELECT COUNT(*) FROM GARANTIE_AVJ g WHERE NOT EXISTS "
                        + "(SELECT 1 FROM PARAM_GARANTIE_AVJ p WHERE p.CODE_GAR = g.COD_GAR)");
        int orphelinsDev = count(
                "SELECT COUNT(*) FROM DETAILS_EV_GARANTIE_AVJ d WHERE NOT EXISTS "
                        + "(SELECT 1 FROM PARAM_GARANTIE_AVJ p WHERE p.CODE_GAR = d.CODE_GAR)");
        assertEquals(0, orphelins, "D5 : chaque GARANTIE_AVJ doit résoudre dans PARAM_GARANTIE_AVJ");
        assertEquals(0, orphelinsDev, "D5 : chaque DETAILS_EV_GARANTIE_AVJ doit résoudre dans PARAM_GARANTIE_AVJ");
    }

    /** Contrôle — le bloc MRH du seed n'est pas altéré : 3 propositions MRH,
     *  3 adhésions MRH, 7 GARANTIE_MRH MRH toutes rattachées à
     *  PROP-MRH-00x / POL-MRH-00x (scoping par motif, les lignes PROP-TEST/
     *  POL-TEST de la section 5 étant hors périmètre D5).
     *  Répartition : MRH-001 → INC + RCV ; MRH-002 → INC + DEG + RCV ;
     *  MRH-003 → VOL + BRG (data.sql L326–345). */
    @Test
    void mrhSeedsIntactsEtRattachesAuxPropositionsMrh() {
        assertEquals(3, count("SELECT COUNT(*) FROM PROPOSITION WHERE NPROPOSITION LIKE 'PROP-MRH%'"));
        assertEquals(3, count("SELECT COUNT(*) FROM ADHESION WHERE NADHESION LIKE 'POL-MRH%'"));
        assertEquals(7, count(
                "SELECT COUNT(*) FROM GARANTIE_MRH g "
                        + "JOIN PROPOSITION p ON g.ID_PROPOSITION = p.ID_PROPOSITION "
                        + "JOIN ADHESION a ON g.ID_ADHESION = a.ID_ADHESION "
                        + "WHERE p.NPROPOSITION LIKE 'PROP-MRH%' AND a.NADHESION LIKE 'POL-MRH%'"));

        int orphelins = count(
                "SELECT COUNT(*) FROM GARANTIE_MRH g "
                        + "LEFT JOIN PROPOSITION p ON g.ID_PROPOSITION = p.ID_PROPOSITION "
                        + "LEFT JOIN ADHESION a ON g.ID_ADHESION = a.ID_ADHESION "
                        + "WHERE p.NPROPOSITION LIKE 'PROP-MRH%' AND a.NADHESION LIKE 'POL-MRH%' "
                        + "  AND (g.ID_PROPOSITION IS NULL OR g.ID_ADHESION IS NULL)");
        assertEquals(0, orphelins, "D5 : les GARANTIE_MRH du bloc MRH doivent rester rattachées aux numéros MRH");
    }

    /** Contrôle — aucune ligne AVJ de PROPOSITION/ADHESION dans le seed. */
    @Test
    void aucuneLigneAvjDansLesTablesPartagees() {
        int propAvj = count(
                "SELECT COUNT(*) FROM PROPOSITION WHERE NPROPOSITION LIKE 'PROP-AVJ%' "
                        + "OR NPROPOSITION LIKE 'PROP-AVE%'");
        int adhAvj = count(
                "SELECT COUNT(*) FROM ADHESION WHERE NADHESION LIKE 'POL-AVJ%' OR NADHESION LIKE 'POL-AVE%'");
        assertEquals(0, propAvj, "Le seed ne contient pas de proposition AVJ");
        assertEquals(0, adhAvj, "Le seed ne contient pas d'adhésion AVJ");
    }
}
