# MAPPING Legacy-First — `MrhGarantie` (V4 `mrh_garanties`) → `GARANTIE_MRH` (legacy Oracle)

> **Statut : SPÉCIFICATION PRÉ-REFactoring — NON VALIDÉ.**
> **Document le plus risqué des 3 mappings MRH** : le modèle legacy `GARANTIE_MRH`
> est **mince** (5 colonnes) et la plupart des champs V4 **n'ont pas de cible**
> (gap structurel, §4).
> **Bloqué par `BLOCKED_UNTIL_DBA_SCRIPT.md`** (recette DBA §10 + SQL 1/SQL 2).
> **Ne coder d'après ce document qu'après dégel.**

- **Décision** : Legacy-First (2026-12-17) — V4 pointe sur les tables legacy.
- **Source V4** : `com.bancassurance.v3.entity.MrhGarantie` (table `mrh_garanties`,
  `@GeneratedValue(IDENTITY)` — **à migrer en SEQUENCE**).
- **Source legacy** : `bancass-main` → `Ba-ejb\...\com\star\Ba\model\GarantieMrh.java`
  (table `GARANTIE_MRH`, SEQUENCE `GARANTIEMRH`) + `schema-legacy-h2.sql`.

---

## 1. Niveaux de confiance

| Badge | Sens |
|:-----:|------|
| 🟢 DIRECT | Correspondance sémantique claire, type compatible. |
| 🟠 INCERTAIN | Correspondance à **confirmer DBA** (type, référentiel tarifaire). |
| 🔴 SANS ÉQUIVALENT | Champ V4 **absent** de `GARANTIE_MRH` → voir options §4. |
| ⚪ NON UTILISÉ | Colonne legacy **non portée** par `MrhGarantie`. |

## 2. Modèle legacy `GarantieMrh` (référence exacte)

`GARANTIE_MRH` ne porte que **5 colonnes** :

| # | Colonne `GARANTIE_MRH` | Type JPA (legacy) | Champ JPA | Note |
|:-:|---|---|---|---|
| 1 | `ID_GARMRH` | NUMBER (PK) | `idGarmrh` | **SEQUENCE `GARANTIEMRH`** (allocationSize 1) — pas de MAX+1/IDENTITY. |
| 2 | `COD_GAR` | VARCHAR2 | `codGar` (String) | code de la garantie ; s'articule sur `TAUXGAR_MRH.CODE_GAR` (référentiel tarifaire). |
| 3 | `PRM_GAR` | BigDecimal | `prmGar` | **prime de la garantie** — le seul montant de la table. |
| 4 | `ID_ADHESION` | FK → `ADHESION` | | le contrat = adhésion en legacy. |
| 5 | `ID_PROPOSITION` | FK → `PROPOSITION` | | le devis = proposition en legacy. |

C'est **tout**. `GARANTIE_MRH` ne porte **ni** libellé, **ni** plafond, **ni**
franchise, **ni** date de création.

## 3. Mapping champ par champ (`MrhGarantie` → `GARANTIE_MRH`)

| # | V4 `MrhGarantie` (`mrh_garanties`) | Legacy `GARANTIE_MRH` | Confiance | Note |
|:-:|---|---|:---:|---|
| 1 | `id` (`@GeneratedValue(IDENTITY)`) | `ID_GARMRH` (SEQ `GARANTIEMRH`) | 🟢 | 🔧 migrer `@GeneratedValue(IDENTITY)` → **SEQUENCE** `GARANTIEMRH`. |
| 2 | `codeGarantie` (`CODE_GARANTIE`, NOT NULL) | `COD_GAR` | 🟠 | code de garantie ; s'articule sur `TAUXGAR_MRH.CODE_GAR` (VARCHAR2(4000), PK du référentiel tarifaire). |
| 3 | `libelle` (`LIBELLE`, NOT NULL) | — | 🔴 | **pas de cible** sur `GARANTIE_MRH` → options §4. |
| 4 | `plafondMillimes` (`PLAFOND_MILLIMES`, NOT NULL, Long) | — | 🔴 | **pas de cible** → options §4. |
| 5 | `franchiseMillimes` (`FRANCHISE_MILLIMES`, NOT NULL, Long) | — | 🔴 | **pas de cible** → options §4. |
| 6 | *(absent dans V4)* | `PRM_GAR` (BigDecimal) | 🟠 | `MrhGarantie` n'a **pas** de champ de prime ; la ligne legacy porte le montant. **Décision §4(e)** : ajouter `PRM_GAR` à l'entité cible ou le laisser au service tarifaire. |
| 7 | `devisId` (`DEVIS_ID`) | `ID_PROPOSITION` (FK) | 🟢 | le devis = proposition en legacy. |
| 8 | `contratId` (`CONTRAT_ID`) | `ID_ADHESION` (FK) | 🟢 | le contrat = adhésion en legacy. |
| 9 | `createdAt` (`CREATED_AT`) | — | 🔴 | `GARANTIE_MRH` n'a pas d'horodatage propre (cf. `ADHESION.DATE_CREATION`). **À supprimer / repousser.** |

### Colonnes legacy **non** portées par `MrhGarantie` (⚪)

Aucune au-delà des 5 ci-dessus : `GARANTIE_MRH` est une table mince.

## 4. 🔴 Gap structurel — options à trancher

Les 3 champs NOT NULL de `MrhGarantie` — `libelle`, `plafond_millimes`,
`franchise_millimes` — **n'ont pas d'équivalent sur `GARANTIE_MRH`** (qui ne porte
que `COD_GAR` + `PRM_GAR`). Les plafonds/franchises vivent dans le **référentiel
tarifaire** `TAUXGAR_MRH` (PK `CODE_GAR`, colonnes `PACK1..PACK5`,
`TAUXGARPAC1..5`, `LIB_GAR`, `TYPE_GAR`), et en AVJ dans `PARAM` /
`DETAILS_EV_GARANTIE_AVJ`. Chaîne legacy :

```
GARANTIE_MRH.COD_GAR  ──(JOIN)──>  TAUXGAR_MRH.CODE_GAR
        puis PRM_GAR (montant) + millimes du référentiel
```

Options (à trancher au refactoring, dépend de la recette DBA) :

- **(a)** lire libellé/plafond/franchise depuis le référentiel (`TAUXGAR_MRH`/`PARAM`)
  via `COD_GAR` et **ne pas** les persister sur `GARANTIE_MRH` → alignement strict
  legacy, perte de dénormalisation ;
- **(b)** les laisser en application (DTO) et ne mapper que `COD_GAR`/`PRM_GAR` + FKs ;
- **(c)** demander au DBA si une **autre table legacy** porte libellé/millimes pour
  MRH (`GARANTIE_AVJ` et ses `PARAM_GARANTIE_AVJ`/`DETAILS_EV_GARANTIE_AVJ` sont plus
  riches ; MRH l'est moins) ;
- **(e)** champ de **prime** : `MrhGarantie` n'en a pas, mais `GARANTIE_MRH` porte
  `PRM_GAR` — soit l'ajouter à l'entité cible, soit le laisser au service tarifaire
  (règle « tous les taux/montants viennent du legacy »).

> Ce gap est déjà signalé dans l'en-tête de
> [`schema-legacy-h2.sql`](../../src/main/resources/schema-legacy-h2.sql)
> (section « GAPS STRUCTURELS DOCUMENTÉS »).

## 5. Points ouverts **bloqués** (dépendent DBA / SQL 1-2)

- 🔴 **Décision §4 (a/b/c/e)** — dépend de la recette DBA (liste des tables + contenu
  `TAUXGAR_MRH`).
- **D-07** — format des flags `PACK1..PACK5` de `TAUXGAR_MRH` (**SQL 1**) : ne PAS hardcoder.
- **D-06** — inférence PAC vs SER (**SQL 2**) : ne PAS inventer.
- ⚠️ Type de `PRM_GAR` (BigDecimal legacy) vs absence de champ de prime dans `MrhGarantie`.
- ⚠️ `TAUXGAR_MRH.CODE_GAR` est VARCHAR2(4000) : **confirmer l'encodage réel des
  codes** (lié à D-06/D-07, SQL 1 & SQL 2).
- **Recette DBA Oracle (§10)** : DDL réel de `GARANTIE_MRH` + contenu `TAUXGAR_MRH`.

## 6. Références

- `backend/src/main/resources/schema-legacy-h2.sql` — DDL H2 legacy (`GARANTIE_MRH`, `TAUXGAR_MRH`).
- `backend/src/main/java/com/bancassurance/v3/entity/MrhGarantie.java` — entité V4 source.
- `bancass-main\Ba-ejb\...\model\GarantieMrh.java` — source legacy autoritative.
- `MAPPING_MRH_CONTRAT_ADHESION.md` / `MAPPING_MRH_DETAIL_DETAIL_MRH.md` — cibles parentes.
- `MAPPING_MRH_DEVIS_PROPOSITION.md` — §6 (incompatibilité `TAUXGAR_MRH` V4 vs legacy).
- `BLOCKED_UNTIL_DBA_SCRIPT.md` — feu rouge + 3 prérequis.

*Document pré-refactoring. À marquer **VALIDÉ** + commit + tag
`v4.2.0-mrh-legacy-first` **après** dégel DBA + SQL 1/2.*
