# MAPPING Legacy-First — `detailsJson` (V4 `MrhDevis`/`MrhContrat`) → `DETAIL_MRH` (legacy Oracle)

> **Statut : SPÉCIFICATION PRÉ-REFactoring — NON VALIDÉ.**
> Ce document est le guide de champ du refactoring MRH Legacy-First (détail côté).
> Il est **bloqué par `BLOCKED_UNTIL_DBA_SCRIPT.md`** (recette DBA Oracle + SQL 1/SQL 2).
> **Ne coder d'après ce document qu'après dégel.**

- **Décision** : Legacy-First (2026-12-17) — V4 pointe sur les tables legacy.
- **Source V4** : `com.bancassurance.v3.entity.MrhDevis` / `MrhContrat`, champ `detailsJson`
  (CLOB `DETAILS_JSON` pré-pivot, défaut `'{}'`).
- **Source legacy** : `bancass-main` → `Ba-ejb\...\com\star\Ba\model\DetailMrh.java`
  (table `DETAIL_MRH`) + `schema-legacy-h2.sql`.
- **Principe** : **pas de JSON en legacy.** 1 ligne `DETAIL_MRH` par proposition/adhésion
  (FK `ID_DETAIL_MRH` sur `PROPOSITION` et `ADHESION`, 1↔1 des deux côtés). Le refactoring
  **dé-sérialise** le JSON et écrit les colonnes legacy — le blob n'est pas conservé.

---

## 1. Niveaux de confiance

| Badge | Sens |
|:-----:|------|
| 🟢 DIRECT | Correspondance sémantique claire, type compatible. |
| 🟠 INCERTAIN | Mapping logique métier plausible mais **à valider** (clé JSON exacte, DBA, actuaire). |
| 🔴 SANS ÉQUIVALENT | Champ V4 **absent** du legacy → ne pas inventer de colonne. |
| ⚪ NON UTILISÉ | Colonne legacy **non portée** par le JSON V4 (à alimenter ou laisser NULL). |

## 2. Modèle legacy `DetailMrh` (référence exacte)

| # | Colonne `DETAIL_MRH` | Type JPA (legacy) | Champ JPA | Note |
|:-:|---|---|---|---|
| 1 | `ID_DETAIL_MRH` | NUMBER (PK) | `idDetailMrh` | **SEQUENCE `DETAILMRH`** (allocationSize 1) — pas de MAX+1. |
| 2 | `AREA` | BigDecimal | `area` | pas de `@Column` → nom de colonne implicite `AREA`. |
| 3 | `FURNITUREPRICE` | BigDecimal | `furnitureprice` | idem. |
| 4 | `NBRPIECELESS` | BigDecimal | `nbrpieceless` | idem. |
| 5 | `NBRPIECEMORE` | BigDecimal | `nbrpiecemore` | idem. |
| 6 | `TYPE_CONTRAT` | VARCHAR2 | `typecontrat` (String) | |
| 7 | `DUREE` | VARCHAR2 | `duree` (String) | ⚠️ `DETAIL_MRH.DUREE` est du **texte** ; à distinguer d'`ADHESION.DUREE` (double). |
| 8 | `VALEUR_SOLAIRE` | BigDecimal | `valsolaire` | |
| 9 | `VALEUR_MULTIMEDIA` | BigDecimal | `valmultimedia` | |
| 10 | `RACH_IN` | VARCHAR2 | `rachIn` (String) | |
| 11 | `RESIDENCE` | VARCHAR2 | `residence` (String) | |
| 12 | `ID_RISK_MRH` | FK | `natureRisq` (→ `NATURE_RISQ`) | porte le **code FK**, pas le libellé. |
| 13 | `ID_QUALITE` | FK | `qualite` (→ `QUALITE`) | idem. |
| 14 | `ADR_RISQUE` | — | champ **commenté** dans le JPA | 🔴 existence en prod **à confirmer DBA** (colonne peut exister sans être mappée). |

---

## 3. Mapping logique (clé JSON pré-pivot) → colonnes `DETAIL_MRH`

⚠️ Le JSON V4 est **inventé pré-pivot** : les clés exactes doivent être lues dans le
frontend MRH / service MRH **au refactoring**. Le tableau ci-dessous est une
**hypothèse métier** de sémantique, pas un fait de schéma.

| # | Logique (clé JSON pré-pivot) | Colonne `DETAIL_MRH` | Confiance | Note |
|:-:|---|---|:---:|---|
| 1 | surface bâtie | `AREA` | 🟠 | |
| 2 | valeur meubles/biens | `FURNITUREPRICE` | 🟠 | |
| 3 | nb de pièces (≤ seuil) | `NBRPIECELESS` | 🟠 | |
| 4 | nb de pièces (> seuil) | `NBRPIECEMORE` | 🟠 | |
| 5 | type de contrat | `TYPE_CONTRAT` | 🟢 | |
| 6 | durée | `DUREE` | 🟢 | texte legacy (§2 #7). |
| 7 | valeur panneaux solaires | `VALEUR_SOLAIRE` | 🟢 | |
| 8 | valeur équipements multimédia | `VALEUR_MULTIMEDIA` | 🟢 | |
| 9 | rachat en cours ? | `RACH_IN` | 🟢 | |
| 10 | résidence / lieu du bien | `RESIDENCE` | 🟠 | cf. aussi `LOCALITE`/`GOUV`/`ADRESSE` sur `ADHESION`. |
| 11 | nature du risque | `ID_RISK_MRH` (FK) | 🟢 | écrire le **code FK**, pas le libellé. |
| 12 | qualité occupant | `ID_QUALITE` (FK) | 🟢 | idem. |

---

## 4. Champs V4 **à supprimer** au refactoring

- `detailsJson` (CLOB) — **supprimé** : remplacé par la ligne `DETAIL_MRH` mappée
  (FK `ID_DETAIL_MRH` sur `PROPOSITION`/`ADHESION`).
- `valeurBatie` / `valeurBiens` sur `MrhContrat` (cf.
  [MAPPING_MRH_CONTRAT_ADHESION.md](./MAPPING_MRH_CONTRAT_ADHESION.md)) — **aucune
  colonne sur `ADHESION`** : elles vont ici, dans `DETAIL_MRH` (`AREA`,
  `FURNITUREPRICE`) + `CAPITAL` sur `ADHESION`/`PROPOSITION`. 🔴 **hypothèse métier
  à valider avec l'actuaire + DBA**, pas un fait de schéma.

## 5. Divergences structurelles (à traiter au refactoring)

1. **JSON CLOB → table relationnelle** : 1:1 `DETAIL_MRH`, séquence `DETAILMRH`.
2. **FK 1↔1 des deux côtés** : `PROPOSITION.ID_DETAIL_MRH` et
   `ADHESION.ID_DETAIL_MRH` pointent la même ligne (conversion proposition→adhésion
   en code legacy). Le JSON de devis et celui de contrat doivent rester cohérents
   à la conversion.
3. **Types** : `DUREE` en `VARCHAR2` (texte) — ne pas confondre avec
   `ADHESION.DUREE` (double) ni avec `MrhContrat.duree_contrat_mois` (Integer).

## 6. Points ouverts **bloqués** (dépendent DBA / SQL 1-2)

- ⚠️ **Clés exactes du JSON `details_json`** : à lister avec le frontend MRH au
  refactoring — **pas de hardcoding avant**.
- 🔴 **`ADR_RISQUE`** : désactivée côté JPA — existence en prod à confirmer DBA.
- ⚠️ **Types legacy** (NUMBER vs BigDecimal V4) : précision OK, mais DDL Oracle
  (longueurs/décimal exacts) à confirmer au **§10 recette DBA**.
- **D-06 / D-07** restent bloquées sur SQL 2 / SQL 1 (cf. mapping garanties).

## 7. Références

- `backend/src/main/resources/schema-legacy-h2.sql` — DDL H2 legacy (`DETAIL_MRH`).
- `backend/src/main/java/com/bancassurance/v3/entity/MrhDevis.java` / `MrhContrat.java` — sources V4.
- `bancass-main\Ba-ejb\...\model\DetailMrh.java` — source legacy autoritative.
- `MAPPING_MRH_CONTRAT_ADHESION.md` — cible parente (`ADHESION`).
- `BLOCKED_UNTIL_DBA_SCRIPT.md` — feu rouge + 3 prérequis.

*Document pré-refactoring. À marquer **VALIDÉ** + commit + tag
`v4.2.0-mrh-legacy-first` **après** dégel DBA + SQL 1/2.*
