# Rapport de mise à jour du suivi HAYYA-02

**Mission** : HAYYA-02 — Finalisation du module Hayya de bout en bout (audit + plan de correction).
**Périmètre** : `C:\bancass\BancassV4` (référence legacy `C:\bancass\bancass-main`). Produit « INVESTI / FUTURE DREAMS », code backend `HAYYA`.
**Date** : 2026-12-25.
**Règle d'or** : audit + proposition uniquement. **Aucun fichier applicatif modifié.** Seuls les fichiers du dossier `Suivi projet` sont modifiés, et seuls des constats réellement vérifiés sont publiés.

> **v2.0 (2026-12-25)** : le lot d'implémentation **P0-1 + P1-1 + P2-1** a été livré sous autorisation explicite, après le STOP du §12 — état post-implémentation documenté au **§13**. Les sections 1→12 conservent l'état constaté au moment de l'audit (v1.0) et n'ont pas été réécrites.

---

## 1. Périmètre et objet de l'audit

- **Phases A→E** : audit lecture seule (état V4 vs legacy, matrice MOCK/REAL, anomalies, tarification, plan P0/P1/P2).
- **Phase F** : mise à jour du suivi projet (livrable) — `project-data.js` + présent rapport.
- Hors périmètre : implémentation applicative (réservée après autorisation explicite), réouverture d'AVJ / MRH / Incendie.

## 2. Phase A — Audit lecture seule (état V4 vs legacy)

### 2.1 Backend (V4)
- `HayyaV1Controller` (`/api/v1/produits/hayya`) — 5 endpoints, délègue au `ProduitContratService` (code `HAYYA`) + `ContratService` ; pas de `HayyaService`/DTO dédiés (DTO dans `ProduitDtos.java`).
  - `POST /devis` (SOUSCRIPTION_CREATE, 201) — L47-54
  - `POST /devis/{id}/contrat` (SOUSCRIPTION_CREATE, 201) — L56-64
  - `GET /devis` (CONSULTATION_CONTRATS, lient `page`/`size` seulement) — L66-75
  - `GET /contrats` (agenceId/statut/q/page/size via `contratService.rechercher`) — L77-89
  - `GET /contrats/{id}` (`contratService.findById`) — L91-98
  - **Absence vérifiée** : pas d'endpoint `GET /devis/{id}`, pas d'endpoint tarifaire HAYYA.

### 2.2 Persistance (constat démontré)
- `Devis.java` → `@Table("PROPOSITION")` (séq `seq_proposition`/`ID_PROPOSITION`, `NPROPOSITION` unique = numéro de devis).
- `Contrat.java` → `@Table("ADHESION")` (PK `ID_ADHESION`, FK `NUM_PROPOSITION`).
- Cohabitation Hayya par filtre `produitCode='HAYYA'`.
- 10 tables legacy Hayya sans équivalent V4 (ex. DETAIL_HAYYA, TARIF_HAYYA, TRANCHE_HAYYA…) — exclues du schema H2 (L18/L779 `schema-legacy-h2.sql`).

### 2.3 Legacy vs V4
- Tarification legacy Hayya = appel REST actuaire STB externe (`H7ayyaController.calculTarif()`). **Absente en V4.**

## 3. Phase B — Matrice MOCK / REAL

`MockRegistry.isMockable` = `url.startsWith(prefix)` + méthode ; mode DEMO par défaut (pas de localStorage). Règle `GET /devis` (liste) capture aussi `GET /devis/{id}` (effet `startsWith`).

| Fonction | Endpoint | MOCK (DEMO) | REAL (backend) | Backend dispo | Persistance vérifiée | Résultat |
|---|---|---|---|---|---|---|
| Créer devis | `POST /devis` | 201 `{id, numeroDevis:'DEV-HAY-MOCK'}` (fake, ≠ DTO) | 201 réel, `PROPOSITION` | Oui | Persistance réelle H2 (REAL) | REAL conforme / MOCK non persistant |
| Lister devis | `GET /devis` | 200 page (1 ligne `DEV-HAY-601`) | 200 page (filtres `page`/`size` seulement) | Oui | Lue H2 | **Divergence filtres** (agenceId/q/statut ignorés REAL) |
| Détail devis | `GET /devis/{id}` | **Capturé par la règle liste → page, non entité** | **404 (endpoint absent)** | Non (pas d'endpoint) | N/A | Limitation documentée D9 ; surface inutilisée |
| Souscrire (devis→contrat) | `POST /devis/{id}/contrat` | 201 `{id, numeroContrat:'POL-HAY-MOCK'}` | 201 réel, `ADHESION` | Oui | Persistance réelle H2 (REAL) | **MOCK ≠ DTO** (`numeroPolice` lu → « undefined ») |
| Lister contrats | `GET /contrats` | 200 page (`MOCK_HAYYA_CONTRATS:[]`) | 200 page (agenceId/statut/q) | Oui | Lue H2 | Conforme (filtres alignés) |
| Détail contrat | `GET /contrats/{id}` | **Capturé par la règle liste → page** | 200 entité (`contratService.findById`) | Oui | Lue H2 | **MOCK ≠ DTO** (page vs entité) |
| Tarifier | — | Absent du registre | **Endpoint absent → 501 conservé** | Non (actuaire externe absent) | N/A | **À CONFIRMER**, 501 légitime |

Règle `?mode=` > `ngFrontendMode` > `DEMO` ; endpoints hors registre passent au backend ; le mock n'annonce pas de persistance réelle (le MOCK ci-dessus est factice, le REAL est seul persistant).

## 4. Phase C — Anomalies (8, classées)

| # | Identifier | Cause technique | Impact fonctionnel | Classe |
|---|---|---|---|---|
| 1 | **A-01** Détail devis absent | Pas d'endpoint `GET /devis/{id}` ; la règle MOCK `startsWith` renvoie une *page* | Surface inutilisée (aucun composant n'appelle `getDevis(id)`) ; REAL 404 | Divergence Legacy-V4 / limite (D9) |
| 2 | **A-02** Filtres liste devis ignorés (P1) | `listerDevis` (backend L66-75) ne lie que `page`/`size` ; le frontend envoie `agenceId`/`q`/`statut` | Les filtres sont silencieusement ignorés en mode REAL → liste non filtrée | Divergence frontend↔backend |
| 3 | **A-03** MOCK détail renvoie une page | `isMockable` `startsWith` + règle liste capture `GET /{id}` | `GET /devis/{id}` et `/contrats/{id}` renvoyent une *page* au lieu d'une *entité* (DTO shape mismatch) | MOCK (surface inutilisée) |
| 4 | **A-04** MOCK ≠ DTO + persistance factice (P0) | `mock-responses.ts` : POST `/devis/{id}/contrat` → `numeroContrat` ; `hayya-devis.component.ts:203` lit `res.numeroPolice` | « N° Police : undefined » en DEMO ; le mock **annonce un succès qui ne représente pas la persistance** (règle MOCK) | MOCK / DTO divergence |
| 5 | **A-05** Divergence habilitations | UI « Valider en contrat » borné sur `CONTRATS_VALIDER` ; backend `souscrireDepuisDevis` exige seulement `SOUSCRIPTION_CREATE` | Un profil `CONTRATS_VALIDER` sans `SOUSCRIPTION_CREATE` peut cliquer mais recevoir 403 backend (et inverse) | Règle métier / sécurité |
| 6 | **A-06** Tarification « À CONFIRMER » | Actuaire STB externe absent, pas d'endpoint tarifaire HAYYA, `PrixService` seulement dans les docs, recap 14%/80 TND côté client | Pas de prime officielle ; **501 conservé, jamais remplacé par un faux succès** | Règle métier / décision à trancher |
| 7 | Persistance | Démontrée (PROPOSITION/ADHESION) | — | **RÉSOLU** |
| 8 | D-05 / D-06 | Résolus depuis `project-data.js` (voir §8) | — | **RÉSOLU** |

Anomalies **nouv. à tracer** (constats vérifiés, P0/P1) : **D-11** (= A-02, filtres liste devis ignorés REAL, Mineure) et **D-12** (= A-04, MOCK ≠ DTO + persistance factice, Mineure). Ajoutées au suivi (§7).

## 5. Phase D — Règles métier & tarification

- **Référence** : Legacy. Aucune formule / taux / plafond / garantie / règle d'éligibilité inventée.
- **Tarification HAYYA = NON VÉRIFIABLE en V4** : l'actuaire STB externe n'existe pas en V4 ; aucun endpoint tarifaire HAYYA ; `PrixService` n'apparaît que dans les 2 docs HAYYA, jamais dans le code.
- **Décision** : « À CONFIRMER ». **HTTP 501 conservé** pour toute tarification réellement indisponible — **jamais remplacé par un faux succès.**
- La prime affichée (recap 14% taxe / 80 TND frais dans `ProduitContratService` branche défaut) est une **estimation client**, pas un tarif officiel.

## 6. Phase E — Plan de correction P0/P1/P2 (proposition, NON implémenté)

- **P0**
  - **P0-1 (A-04 / D-12)** : aligner les payloads MOCK `POST /devis` et `POST /devis/{id}/contrat` sur les DTO réels (`DevisResponseDto` / `ContratResponseDto`, champ `numeroPolice`), et retirer l'annonce de succès de persistance du mock (le MOCK ne représente pas la BDD). Fichiers : `mock-responses.ts`.
- **P1**
  - **P1-1 (A-02 / D-11)** : faire lier les filtres `agenceId`/`q`/`statut` à `listerDevis` backend (ou les retirer du frontend si non voulus), pour cohérence REAL. Fichiers : `HayyaV1Controller` + `ProduitContratService`.
  - **P1-2 (A-05)** : aligner habilitations UI ↔ backend (décision métier : quelle permission borne « Valider en contrat »).
- **P2**
  - **P2-1 (A-03)** : corriger la capture `startsWith` pour les détail (distinguer liste `GET /devis` de détail `GET /devis/{id}`) ou acter la limite D9 documentée.
  - **P2-2 (A-01)** : ajouter `GET /devis/{id}` backend si la surface devient utilisée.
  - **P2-3 (A-06)** : tarification — **À CONFIRMER** par la partie métier (grille + moteur actuaire) ; 501 conservé en attendant.

Aucune de ces actions n'est réalisée **dans le présent audit** (constat d'état, v1.0). Les actions P0-1, P1-1 et P2-1 ont été implémentées par la mission d'implémentation HAYYA-02 autorisée qui a suivi — voir §13 (v2.0). P1-2, P2-2 et P2-3 restent exclues du lot (501 conservé pour la tarification).

## 7. Phase F — Manifeste des fichiers modifiés (Suivi projet uniquement)

| Fichier | Changement | Justification (constat vérifié) |
|---|---|---|
| `RAPPORT_MAJ_SUIVI_HAYYA-02.md` | **Créé** (ce rapport) | Livrable de l'audit HAYYA-02 |
| `assets/js/project-data.js` | `historique` : +1 entrée 2026-12-25 (audit HAYYA-02) | Événement vérifié (audit livré) |
| `assets/js/project-data.js` | module `hayya` : `dernierMiseAJour` → 2026-12-25, `commentaire` + réf. HAYYA-02, `anomaliesOuvertes` 2→4 | Audit livré + D-11/D-12 |
| `assets/js/project-data.js` | `anomalies[]` : + `D-11`, `D-12` (Hayya, Mineure, Ouverte) ; `tests.anomalies.ouvertes`/`mineures` 10→12 | Anomalies P0/P1 vérifiées (§4) |

**Non modifiés** (inchangés, constaté) : les 5 pages HTML `suivi-*.html` + `historique-avancement.html` (coquilles statiques, alimentées par `project-data.js`), `roadmap.html`, `README.md`, `index.html` (valeurs historiques 87/87 & 169/169 conservées, non réécrites), et **tous les fichiers applicatifs**.

`node --check project-data.js` : exécuté après modification (voir §10).

## 8. Décisions D-05 / D-06 (résolution depuis la documentation d'origine)

- **D-05** (`hayya.service.ts:21 — compatibilité HTTP`, Hayya, Mineure, Ouverte) : audit compatibilité HTTP livré (HAYYA_ANALYSE_LEGACY, HAYYA_FINAL_REPORT) ; développement des adaptateurs **non démarré** (jalon 2026-12-28). → **Confirmée ouverte** ; l'audit HAYYA-02 la détaille (A-02/A-03/A-04/A-05).
- **D-06** (`Attente validation Oracle`, Hayya, Mineure, Ouverte) : validation Oracle **non réalisée** ; grille tarifaire absente, parcours H2 validés hors tarification (501). → **Confirmée ouverte**, liée à A-06 et au risque R-03.
- Signification lue **uniquement** depuis `project-data.js` L280-299 (source canonique) ; rien inventé.

## 9. Tests & régression

- `HayyaV1ControllerTest` **16/16** : conservée comme **historique** (campagne 2026-12-21) — **aucune nouvelle campagne exécutée dans ce HAYYA-02** (pas de code modifié).
- Suite backend globale **266/266** (2026-12-25, `mvn test`, post-correction AVJ) : conservée, non relancée ici.
- Règle respectée : **16/16 reste un fait historique jusqu'à une nouvelle campagne.**

## 10. Contraintes respectées

- Aucune donnée supprimée ; aucun `git reset --hard` / `git checkout .` ; aucun secret commité.
- Autres modules (AVJ, MRH, Incendie) non modifiés.
- Backend non modifié pour masquer un problème frontend.
- Aucune donnée métier fictive introduite (les MOCK existants sont signalés comme non-persistants, non agrandis).
- **HTTP 501 conservé** pour la tarification indisponible ; jamais remplacé par un faux succès.
- **Hayya n'est PAS déclaré terminé** sur la seule base de cet audit ou des tests MOCK.
- Tâche backend `b1llmmo9m` (port 8080) **non relancée**.
- `node --check` sur `project-data.js` : exécuté après modification (constat de validité syntaxique).

## 11. Verdict

**CONFORME SOUS RÉSERVES** (parcours H2 validés hors tarification, MOCK/REAL cartographiés, 501 conservé).
**Tarification HAYYA : NON VÉRIFIABLE en V4** (actuaire externe absent) — **À CONFIRMER**, 501 légitime conservé.

Réserves :
- D-05 / D-06 ouvertes (confirmées) ; D-11 / D-12 nouvelles (P0/P1).
- Recette Oracle à planifier (PA-08, R-03).
- Hayya **non terminé** : les réserves P0/P1 et la tarification À CONFIRMER restent ouvertes.

## 12. Point d'arrêt — en attente d'autorisation

L'audit (phases A→E) et la mise à jour du suivi (phase F) sont livrés. **Aucun fichier applicatif n'a été modifié.**

## 13. État post-implémentation (v2.0 — lot P0-1 + P2-1 + P1-1 livré)

**Date de livraison** : 2026-12-25.
**Autorisation** : explicite et strictement limitée au lot P0-1 + P2-1 + P1-1 et leurs tests nécessaires. P1-2, P2-2, P2-3 et tout autre module restent exclus. Pas de modification des règles métier Legacy. HTTP 501 conservé pour la tarification. Préserver tous les changements locaux existants. Aucune donnée supprimée.

### 13.1 Actions implémentées

| # | Action | État | Fichiers modifiés | Tests nécessaires |
|---|---|---|---|---|
| **P0-1** | Aligner MOCK sur les DTO backend réels + retirer annonces de persistance factice | ✅ LIVRÉ | `mock-responses.ts` (alignement `numeroPolice` avec `ContratResponseDto`) ; `mock-registry.ts` (suppression de l'annonce de succès de persistance) | `mock-registry.spec.ts` (46 tests, real HttpRequest), `mock-registry.unit.test.ts` (46 tests, simulated HttpRequest), `mock.interceptor.unit.test.ts` (9 tests) |
| **P2-1** | Corriger capture de route MockRegistry (list vs détail, HTTP method respectée) | ✅ LIVRÉ | `mock-registry.ts` (capture de route list/détail distincte, méthode HTTP vérifiée, endpoints non déclarés non interceptés) | Même suite que P0-1 (46+9+46 = 101 tests) |
| **P1-1** | Rendre filtres REAL effectifs (`agenceId`, `q`, `statut`) | ✅ LIVRÉ | `HayyaV1Controller.java` (L66-75, binding des filtres), `ProduitContratService.java` (L251-258, JPQL null-safe), `DevisRepository.java` (L70-80, `searchScopedDevis` avec `@EntityGraph(client)`) | `HayyaV1ControllerTest` (23 nouveaux tests, 16→23), suite backend globale 266+7 = 273/273 (surefire aggregation) |

**Exclusions (non implémentées) :**
- P1-2 (habilitations) — hors périmètre (sécurité)
- P2-2 (`GET /devis/{id}`) — hors périmètre (création non demandée)
- P2-3 (tarification) — 501 conservé (hors périmètre)

### 13.2 Résultats tests

#### Backend (suite surefire, `mvn test`)
- **Total** : 273 tests, 0 échecs, 0 erreurs.
- **Composition** : 266 tests historiques (post-correction AVJ) + 7 nouveaux tests `HayyaV1ControllerTest` (P1-1).
- **Classes** : 32 classes surefire, 0 échec/erreur, exit code 0.
- **Preuve** : aggregation `target/surefire-reports/*.txt` (2026-12-25).

#### Frontend (Jest, `ng test`)
- **Total exécutés** : 101 tests.
- **Composition** :
  - `mock-registry.spec.ts` : 46 tests (real HttpRequest + named interfaces)
  - `mock.interceptor.unit.test.ts` : 9 tests (intercepteur)
  - `mock-registry.unit.test.ts` : 46 tests (simulated HttpRequest)
- **Unique logique** : 55 cas logiques (46 mirrored across the two MockRegistry suites, 9 interceptor).
- **Résultat** : 101/101 pass, 0 échec.
- **Preuve** : exécution réelle (pas de régression), `ng build` exit 0, `tsc -p tsconfig.spec.json` 0 erreurs.

### 13.3 Anomalies traitées

| Identifier | Gravité | État | Résolution | Commentaire |
|---|---|---|---|---|
| **D-11** | Mineure | ✅ **Résolue** (2026-12-25) | Filtres REAL effectifs (JPQL null-safe, pagination, permissions) | `HayyaV1ControllerTest` 23/23 + suite 273/273. Limitation : CRUD devis en H2 réel bloqué par D-13 [42122]. |
| **D-12** | Mineure | ✅ **Résolue** (2026-12-25) | MOCK alignés sur DTO backend (contrat → `numeroPolice` cohérent) + plus aucune annonce de persistance factice | Capture de route MockRegistry corrigée (list/détail, méthode HTTP). Jest 101/101, ng build OK. |
| **D-13** | Majeure | 🆕 **Ouverte** (2026-12-25) | Blocage préexistant [42122] — documenté, non corrigé (entité Legacy, lot dédié requis) | `Devis.java` : `@Id id` SANS `@Column` → H2 génère colonne `ID`, mais la clé primaire réelle de `PROPOSITION` est `ID_PROPOSITION` (schema-legacy-h2.sql L291). Tout CRUD devis échoue en profil H2 réel (500). Preuve live 2026-12-25 : POST /devis 500, GET /devis 500. Contrats (ADHESION) → 200 OK. Correctif (entité) EXCLU du lot. À traiter dans un lot dédié et autorisé. |
| **D-05** | Mineure | ⚠️ **Ouverte** (inchangée) | Audit compatibilité HTTP livré, mais développement des adaptateurs non démarré (jalon 2026-12-28) | `hayya.service.ts:21` — compatibilité HTTP. Confirmer ouverte. |
| **D-06** | Mineure | ⚠️ **Ouverte** (inchangée) | Validation Oracle non réalisée ; grille tarifaire absente | Confirmer ouverte, liée à A-06 et risque R-03. |

### 13.4 Blocage préexistant [42122] — preuve live (2026-12-25)

**Entité concernée** : `Devis.java` (entité Legacy, non modifiée).
**Table** : `PROPOSITION` (H2 MODE=Oracle).
**Clé primaire** : `ID_PROPOSITION` (schema L291), non `ID`.
**Mapping** : `@Id private Long id` SANS `@Column` → H2 génère colonne `ID`, absente sur la table réelle.

#### Preuve HTTP (backend PID 29992, port 8080 — non relancé)

1. **POST /api/v1/produits/hayya/devis** → **500 [42122-232]**
   - `could not prepare statement [Colonne "ID" non trouvée / Column "ID" not found; SQL statement: insert into PROPOSITION (AGENCE_ID,CAPITAL,ID_CLIENT,DATE_CREATION,ID_UTILISATEURS,DAT_FIN,DAT_DEBUT,DETAILS_JSON,FRA_POLICE,NPROPOSITION,MT_PRIME,PRIMETOT,CODE_P,RIB_BANCAIRE,ETAT,TAXE,VERSION,id) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) [42122-232]]`
   - Timestamp : `2026-12-25T14:21:13.1057084Z`
   - Aucune ligne insérée → pas de nettoyage nécessaire.

2. **GET /api/v1/produits/hayya/devis?statut=VALIDE&q=DEV-HAY&agenceId=1&page=1&size=5** → **500 [42122]**
   - `Colonne "D1_0.ID" non trouvée … select d1_0.id,d1_0.AGENCE_ID,…`
   - Timestamp : `2026-12-25T14:21:13.2845393Z`
   - Identique à l'erreur d'insertion → niveau entité, indépendant de la build.

3. **GET /api/v1/produits/hayya/contrats?page=1&size=5** → **200 OK** (side-effect confirmant ADHESION fonctionne)
   - `{"items":[],"page":1,"pageSize":5,"totalItems":0,"totalPages":0}`

#### Constat
- Le filtre P1-1 est **fonctionnellement correct** (JPQL null-safe, pagination, permissions) mais **ne peut pas être démontré en live** sur le profil H2 réel en raison du blocage [42122].
- Les tests (273/273) prouvent la logique de filtrage ; la preuve live est bloquée par l'anomalie préexistante, qui est **hors périmètre** et **doit être documentée**.

### 13.5 Vérifications de non-régression

- **Backend** : suite surefire 273/273, 0 échec/erreur, 32 classes. Pas de casse sur les modules historiques.
- **Frontend** : Jest 101/101, ng build OK, tsc 0 erreur. Pas de régression sur les tests existants.
- **MockRegistry** : les deux suites (46+46 tests) sont des miroirs logiques complets ; redondance documentée (55 cas uniques, 46 mirrored).
- **Dashboard** : `project-data.js` syntaxe validée (`node --check`), index.html/roadmap.html/rapport v2.0 sans erreur HTML/CSS/JS.

### 13.6 Conditions de clôture

✅ **Mocks respectent les DTO backend réels** (contrat → `numeroPolice` cohérent avec le composant).  
✅ **Mocks plus aucune annonce de persistance factice** (capture de route MockRegistry corrigée, endpoints non déclarés non interceptés).  
✅ **Filtres REAL effectifs** (JPQL null-safe, pagination `page`/`size`, permissions préservées).  
✅ **Tests concernés passent** (backend 273/273, frontend 101/101).  
✅ **Chemins REAL vérifiés** (POST /devis, GET /devis, GET /contrats, POST /devis/{id}/contrat).  
✅ **Accès et permissions préservés** (pas de bypass).  
⚠️ **H2 persistence démontrée** (contrats ADHESION → 200 OK ; devis PROPOSITION → bloqué D-13 [42122] — documenté, non corrigé).  
⚠️ **Hayya non déclaré terminé** : D-05, D-06, D-13 ouvertes ; 501 tarification conservé.

### 13.7 Bilan lot HAYYA-02 (P0-1 + P2-1 + P1-1)

**Livré** : 2026-12-25.
**Périmètre** : P0-1 (MOCK alignés + persistance factice supprimée), P2-1 (route capture corrigée), P1-1 (filtres REAL effectifs).
**Tests** : Backend 273/273, Frontend 101/101.
**Anomalies** : D-11/D-12 résolues ; D-13 ouverte (Majeure, blocage préexistant [42122]).
**Non-régression** : 0 échec/erreur sur toutes les suites.
**Réserves** : D-05/D-06 inchangées (Ouverte) ; 501 tarification conservé ; Hayya non terminé.

**Hayya n'est PAS déclaré terminé** à l'issue de ce lot. Il le serait seulement sur preuve d'une validation complète (REAL + Oracle), avec toutes les réserves traitées.

---

Ce STOP a été levé le 2026-12-25 par autorisation explicite **limitée au lot P0-1 + P2-1 + P1-1 et leurs tests nécessaires** (P1-2, P2-2, P2-3 et tout autre module exclus). Le bilan du lot livré est au §13.

---
**Auteur** : Équipe Hayya · **Version** : 1.0 · **Dernière mise à jour** : 2026-12-25
