# AVJ — RAPPORT DE CLÔTURE DE LA LIVRAISON D5 (isolation des seeds)

**Lot :** PROMPT MAÎTRE — module 1 (AVJ), action §11 : « Vérifier que la correction D5 a bien
été appliquée et testée… Produire le rapport de clôture AVJ D5. »
**Date :** 2026-12-20
**Périmètre :** correction et isolation des seeds AVJ dans `data.sql` (H2-local uniquement) +
tests d'intégrité de référence. Aucune opération Git (aucun commit/tag/push — §8 du prompt maître).

**STATUT : VALIDÉ H2 LOCAL — PARCOURS PARTIEL / HORS TARIFICATION.**
Le module AVJ n'est **pas** déclaré terminé : grille tarifaire officielle absente (HTTP 501
conservé dans `AvjTarifService`), parcours métier complet non démontré, Oracle NON VALIDÉ.

---

## 1. Ce que D5 corrigeait

Anomalie détectée lors de l'audit Phase 1–2 (`AVJ_ANALYSE_LEGACY.md` §4, `AVJ_SCHEMA_MAPPING.md` §4,
en lecture seule) : les seeds AVJ de `data.sql` — 2 lignes `GARANTIE_AVJ` et 2 lignes
`DETAILS_EV_GARANTIE_AVJ` — rattachaient des garanties AVJ aux propositions/adhésions **MRH**
(`PROP-MRH-001/002`, `POL-MRH-001/002`) via des sous-sélections sur les tables partagées
`PROPOSITION`/`ADHESION`. Aucune ligne AVJ de `PROPOSITION`/`ADHESION` n'existant dans le seed,
c'étaient des associations croisées de modules incorrectes, contraires à la règle d'isolation
« Ne jamais associer artificiellement une garantie AVJ à une proposition MRH ».

Preuve schéma retenue : `GARANTIE_AVJ.ID_ADHESION/ID_PROPOSITION` et
`DETAILS_EV_GARANTIE_AVJ.ID_PROPOSITION/ID_ADHESION` sont des FK **nullable** vers les tables
partagées `PROPOSITION`/`ADHESION` (`schema-legacy-h2.sql` L696–709 & L724–736). La correction
minimale démontrée par le schéma H2 était donc : NULLer ces 4 références.

## 2. Corrections appliquées (fichiers touchés)

### 2.1 `backend/src/main/resources/data.sql` (seul bloc AVJ altéré)

- 2 × `INSERT INTO GARANTIE_AVJ` (L507–521) : sous-sélections MRH remplacées par `NULL, NULL`
  (colonnes `ID_ADHESION`, `ID_PROPOSITION`).
- 2 × `INSERT INTO DETAILS_EV_GARANTIE_AVJ` (L525–529) : même isolation — `ID_PROPOSITION` et
  `ID_ADHESION` passés à `NULL`.
- Commentaires `-- D5 :` ajoutés sur les 4 inserts, documentant l'isolation AVJ↔MRH.
- **Rien d'autre n'a été modifié** : le bloc MRH (L325–345, 7 lignes `GARANTIE_MRH`) et la
  section 5 « DONNÉES DE TEST SUPPLÉMENTAIRES » (L531–726, dont 6 lignes `GARANTIE_MRH` TEST)
  sont intacts — vérifié par `git diff`. Le commentaire d'en-tête de comptes de démo H2
  (Phase D) est également présent dans le diff mais est un changement pré-existant, hors D5.

Aucune clé primaire, séquence, relation ou donnée métier inventée (§3.1 du prompt maître).
Aucun prix, taux, franchise ou plafond modifié : seuls les 4 FK NULL changent.

### 2.2 `backend/src/test/java/com/bancassurance/v3/AvjSeedIsolationH2IT.java` (nouveau, 4 tests)

Convention IT H2 du projet (cf. `ClientJpaMappingH2IT`) : base in-mémoire dédiée
`jdbc:h2:mem:bancassurance_avj_seed;MODE=Oracle;…` + `@ActiveProfiles("h2")`, exécution réelle
de `schema-legacy-h2.sql` + `data.sql` (`sql.init.mode: always`), assertions SQL brutes.

| Test | Vérifie |
|---|---|
| `avjSeedsNeSontJamaisAssociesAuxPropositionsOuAdhesionsMrh` | 0 ligne `GARANTIE_AVJ` / 0 ligne `DETAILS_EV_GARANTIE_AVJ` avec FK non-NULL (tout motif PROP-*/POL-*) |
| `avjSeedsPresentSetReferenceSaines` | Comptages exacts des seeds AVJ : 2 `GARANTIE_AVJ`, 2 `DETAILS_EV_GARANTIE_AVJ`, 3 `PARAM_GARANTIE_AVJ`, 3 `TAUXGAR_AVJ`, 1 `TARIF_AVJ`, 2 `DETAIL_AVJ` ; chaque `CODE_GAR` AVJ résout dans `PARAM_GARANTIE_AVJ` (0 orphelin) |
| `mrhSeedsIntactsEtRattachesAuxPropositionsMrh` | Contrôle de non-régression MRH : 3 `PROPOSITION` `PROP-MRH%`, 3 `ADHESION` `POL-MRH%`, **7** `GARANTIE_MRH` MRH toutes rattachées aux numéros MRH (répartition : MRH-001 → INC + RCV ; MRH-002 → INC + DEG + RCV ; MRH-003 → VOL + BRG, `data.sql` L326–345) ; 0 orphelin MRH |
| `aucuneLigneAvjDansLesTablesPartagees` | 0 ligne `PROPOSITION`/`ADHESION` de motif `PROP-AVJ%`/`PROP-AVE%`/`POL-AVJ%`/`POL-AVE%` dans le seed |

Le scoping par motif (`LIKE 'PROP-MRH%'` / `LIKE 'POL-MRH%'`) est volontaire : la section 5 de
`data.sql` contient des lignes `PROP-TEST-00x`/`POL-TEST-00x`/`GARANTIE_MRH` (blocs d'autres
modules, pré-existants) hors périmètre D5.

**Correction d'assertion appliquée pendant cette lot :** la première exécution a révélé
`expected: <6> but was: <7>` sur le test MRH — le comptage de référence initial (6 lignes
`GARANTIE_MRH` MRH) était erroné ; le bloc L326–345 en contient **7**. Seule l'assertion de
l'IT a été corrigée (`assertEquals(7, …)`) ; `data.sql` n'a pas été modifié pour faire passer
le test (§3.1).

## 3. Résultats de tests

- `mvn -B test` (backend) : **Tests run: 162, Failures: 0, Errors: 0, Skipped: 0 — BUILD
  SUCCESS** (31,6 s). Total = 158 pré-D5 + 4 nouveaux tests D5.
- Première exécution (avant correction de l'assertion) : 162 tests, **1 échec** — le test D5
  MRH cité ci-dessus (`expected: <6> but was: <7>`) ; corrigé assertion-only, re-exécution verte.
- Non-régression AV : `AssistanceVoyageServiceTest` 6/6, `AssistanceVoyageV1ControllerIntegrationTest`
  vert. Non-régression MRH : `MrhServiceTest` 3/3, `MrhV1ControllerTest`, `MrhPropositionsSecurityTest`
  verts. AVJ : `AvjServiceTest` 26/26, `AvjV1ControllerTest` vert. Sécurité Phase D :
  `SecurityConfigurationPhaseDTest` 6/6.
- Preuve de non-altération au niveau du diff : `git diff data.sql` ne montre que le bloc D5
  (4 FK NULL + commentaires) et le commentaire d'en-tête Phase D ; bloc MRH et section 5 intacts.

## 4. D1–D4 : NON VALIDÉS (justifications conservées)

| # | Décision | Statut | Justification |
|---|---|---|---|
| D1 | Statut Oracle des 6 tables candidates AVJ | **NON VALIDÉ** | DDL DBA (recette Oracle §10) non délivré ; le profil H2 (MODE=Oracle, ddl-auto none) ne fait preuve de rien côté Oracle |
| D2 | Grille tarifaire officielle AVJ | **NON VALIDÉ** | Absente → `AvjTarifService` heuristique (taux 0.05 / frais 80, valeurs de démonstration de la migration 027) avec garde **HTTP 501 conservée** ; les seeds `TARIF_AVJ`/`TAUXGAR_AVJ`/`PARAM_GARANTIE_AVJ` sont des **fixtures H2, pas des tarifs officiels** |
| D3 | Rôle de `DETAILS_EV_GARANTIE_AVJ` vs `GARANTIE_AVJ` | **NON VALIDÉ** | Aucune preuve legacy du sens de la table par-événement (lecture seule) ; l'écriture de garanties reste bloquée |
| D4 | Cible exacte de `ID_RISK_AVJ` | **NON VALIDÉ** | Non démontrée sans base de production ; le seed reste en lecture seule |

**Compatibilité Oracle : NON VALIDÉE.** Une validation H2 ne constitue jamais une preuve de
compatibilité Oracle (§3.2 du prompt maître).

## 5. Limites restantes du module AVJ

- Tarification : 501 tant que D2 (grille officielle) n'est pas levée.
- Parcours métier complet devis→contrat AVJ non démontré (écriture bloquée par D3).
- Les 6 tables candidates AVJ n'existent que dans le schéma H2 de démonstration ; leur statut
  Oracle relève du DBA (D1).
- `AvenirJeunesseController` (déprécié) + `AvenirJeunesseV1Controller` : les deux conservés,
  aucun retrait.

## 6. État Git au terme de la lot (pré-§8)

Aucune opération Git exécutée. État de référence :

- Branche `master`, HEAD `c42cd184` (tag `v4.2.0-h2-stable`), modifié par le travail local :
  - `M backend/pom.xml` (+10) — Phase D (fail-fast JWT, secret de test surefire)
  - `M backend/src/main/java/com/bancassurance/v3/security/JwtService.java` (+51) — Phase D
  - `M backend/src/main/resources/data.sql` (+24/−) — commentaire d'en-tête Phase D + **bloc D5 (4 FK NULL)**
  - `?? backend/documentation/technical/avj/` (3 docs AVJ dont ce rapport)
  - `?? backend/src/test/java/com/bancassurance/v3/AvjSeedIsolationH2IT.java` (nouveau, D5)
  - autres fichiers non suivis pré-existants (docs Phase D, `backend/report/`, tests sécurité Phase D)
- Conflits pré-existants : aucun ; les changements Phase D (pom.xml, JwtService.java, en-tête
  data.sql) côtoient D5 sur le même worktree mais concernent d'autres modules — à trancher par
  l'utilisateur si un futur commit AVJ-scoped est demandé (R5 de `AVJ_ANALYSE_LEGACY.md` §7).
- Réserves Phase D documentaires (R-DOC/R-WORDING/R-FOOTER/R-GAP/R-STALE) : hors périmètre de
  cette lot.

## 7. Conclusion

D5 est **livrée en H2-local** : seeds AVJ isolés (4 FK NULL), contrôle d'intégrité par
`AvjSeedIsolationH2IT` (4 tests), non-régression AV/MRH confirmée (162/162), docs Phase 1–2
mis à jour (statements « non corrigée » corrigés). Statut module AVJ : **VALIDÉ H2 LOCAL —
PARCOURS PARTIEL / HORS TARIFICATION**, Oracle **NON VALIDÉ**, D1–D4 **NON VALIDÉS** avec
justifications. Prochaine étape du prompt maître (§11) : **PHASE 1 de l'audit MRH
(`MRH_ANALYSE_LEGACY.md`)**.
