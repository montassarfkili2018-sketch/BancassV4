# AVJ — PHASE 2 : Mapping du modèle de données (Legacy-First)

**Mode :** PHASES 1 & 2 en **lecture seule**. Ce document est une analyse, pas une modification.
**Date :** 2026-12-20 · **Base :** `BancassV4\backend\src\main\resources\schema-legacy-h2.sql` (section AVJ, lignes 670–781).
**Rappel stratégie :** les entités V4 pointent sur des tables legacy ; Oracle = cible finale,
H2 = base de développement uniquement (§2 de la mission). Statut Oracle = **NON VALIDÉ**.

---

## 1. Mappings entités → tables legacy

| Entité V4 | Table legacy | PK / Séquence | FK | Constance |
|---|---|---|---|---|
| `AvjDevis` | `PROPOSITION` | `ID_PROPOSITION` / séq `ID_PROPOSITION` | `ID_CLIENT`, `ID_PACK`, `ID_UTILISATEURS`, `ID_DETAIL_AVJ`, `TYPE_ABONNEMENT` | ✅ partagée MRH/AV |
| `AvjContrat` | `ADHESION` | `ID_ADHESION` / séq `ID_ADHESION` | `ID_CLIENT`, `ID_PACK`, `ID_UTILISATEURS`, `ID_DETAIL_AVJ`, `N_POLICE`, `NUM_PROPOSITION` | ✅ partagée |
| `AvjAdherent` | `ASSURE` | `ID_ADHERENT` / séq `ID_ADHERENT` | `ID_ADHESION`, `ID_PROPOSITION`, `ID_CLIENT` | ✅ partagée |
| `DetailAvj` | `DETAIL_AVJ` | `ID_DETAIL_AVJ` / séq `ID_DETAIL_AVJ` | `ID_RISK_AVJ`→`NATURE_RISQ` (**incertain §1.1**), `ID_QUALITE`→`QUALITE` | ⚠️ candidate |
| `GarantieAvj` | `GARANTIE_AVJ` | `ID_GAR_AVJ` / séq `GARANTIE_AVJ` | `ID_ADHESION`, `ID_PROPOSITION` | ⚠️ candidate |
| `ParamGarantieAvj` | `PARAM_GARANTIE_AVJ` | `CODE_GAR` (VARCHAR, pas de séq) | — | ⚠️ candidate |
| `TauxgarAvj` | `TAUXGAR_AVJ` | `CODE_GAR` (séqu. backing orpheline) | — | ⚠️ candidate |
| `TarifAvj` | `TARIF_AVJ` | `ID_TARIF_AVJ` / séq `TARIF_AVJ` | — | ⚠️ candidate |
| `DetailsEvGarantieAvj` | `DETAILS_EV_GARANTIE_AVJ` | `ID_DETAIL_EV_GAR` / séq homonyme | `CODE_GAR`→`PARAM_GARANTIE_AVJ`, `ID_PROPOSITION`, `ID_ADHESION` | ⚠️ candidate |

### 1.1 Relations incertaines (détail)
- **`DETAIL_AVJ.ID_RISK_AVJ`** : FK H2 vers `NATURE_RISQ(ID_RISK_MRH)` (colonne MRH !),
  commentaire du DDL « ou table AVJ spécifique » → à trancher avec le DDL DBA.
- **`GARANTIE_AVJ` vs `DETAILS_EV_GARANTIE_AVJ`** : deux tables de garanties ; rôles
  incertains (l'une par adhésion, l'autre par événement ?) → à confirmer prod.
- **`TAUXGAR_AVJ`** : séquence `TAUXGAR_AVJ` créée mais non utilisée (PK VARCHAR) →
  probable vestige du DDL reconstruit ; sans impact si la table Oracle existe déjà.

## 2. Règle de partage (ne pas toucher AV/MRH)

`PROPOSITION`, `ADHESION`, `ASSURE` sont **partagées entre modules**. Toute modification AVJ se
limite à : lecture de ses lignes (produit AVJ / `ID_DETAIL_AVJ` non nul / `TYPE_ABONNEMENT` AVJ)
+ écriture de ses lignes AVJ. Aucune altération de colonne ou de seed MRH/AV.

## 3. Mappings de champs tarifaires (état actuel, heuristiques)

| Champ | Source | Observations |
|---|---|---|
| Taux de base global | `TARIF_AVJ.TAUX_BASE` (1ʳᵉ ligne) | choix arbitraire ; P2/P4 en attente |
| Frais de gestion | `TARIF_AVJ.FRAIS_GESTION` | additif |
| Majoration jeune / réduction famille | `TARIF_AVJ.MAJORATION_JEUNE`, `REDUCTION_FAMILLE` | **non utilisées** par `AvjTarifService` actuel |
| Taux par garantie | `TAUXGAR_AVJ.TAUXGARPAC1` (colonne fixée) + override `PARAM_GARANTIE_AVJ.TAUX_BASE` | le pack actif n'est pas résolu (P4) |
| Capital / plafond | `GARANTIE_AVJ.PLAFOND` (override `PARAM_GARANTIE_AVJ.PLAFOND_BASE`) | — |
| Franchise | `GARANTIE_AVJ.FRANCHISE` | **non utilisée** dans la formule actuelle |
| Arrondi | 3 décimales (millimes) | conforme pattern MRH/AV |

**Garde 501 (conforme §6) :** `TARIF_AVJ` vide → 501 ; `GARANTIE_AVJ` vide → 501 ;
`DETAIL_AVJ` introuvable → 404 ; jamais de prime fictive.

## 4. Seeds H2 (démo uniquement, H2-only)

Lignes `data.sql` §4 (~470–525) : produit `AVJ01` (19.4, 80.0) ; 3× `PARAM_GARANTIE_AVJ` ;
3× `TAUXGAR_AVJ` ; 1× `TARIF_AVJ` (0.05/80/0.02/0.05) ; 2× `DETAIL_AVJ` ; 2× `GARANTIE_AVJ`
+ 2× `DETAILS_EV_GARANTIE_AVJ`. **Anomalie initiale : les seeds AVJ pointaient vers des
lignes MRH (`PROP-MRH-00x`, `POL-MRH-00x`)** — corrigée par la livraison D5 (FK NULL,
seeds isolés AVJ-only, bloc MRH intact) ; voir `AVJ_D5_CLOSURE_REPORT.md`.

## 5. Vérification de cohérence H2

Schéma H2 : sections AVJ (670–781) créent 5 tables + référentiels `NATURE_RISQ`/`QUALITE` ;
FK forward `PROPOSITION/ADHESION → DETAIL_AVJ` ajoutées en `ALTER` (773–776). Les 9 entités
V4 ci-dessus s'y alignent 1:1 (tables, PKs, colonnes). Suite V4 après D5 :
**162/162 tests verts** (`mvn test`, dont 4 tests `AvjSeedIsolationH2IT` ajoutés par D5).
**Preuve H2 seule — ne constitue pas une preuve Oracle (§14).**

## 6. Décisions à prendre avant phase 3+

| # | Décision | Blocant ? |
|---|---|---|
| D1 | Statut Oracle des 6 tables candidate (DDL DBA §10) | oui pour prod, non pour H2 — **NON VALIDÉ** |
| D2 | Grille tarifaire officielle + pack actif (colonne `TAUXGARPACn`) | oui pour tarifier (>501) — **NON VALIDÉ** (501 conservé) |
| D3 | Rôle de `DETAILS_EV_GARANTIE_AVJ` vs `GARANTIE_AVJ` | oui pour écriture garanties — **NON VALIDÉ** |
| D4 | Cible exacte de `ID_RISK_AVJ` | non (lecture seule pour l'instant) — **NON VALIDÉ** |
| D5 | Reprise des seeds AVJ (démarcation MRH) | non (qualité) — **RÉSOLUE (H2-local)** par la livraison D5 : 4 FK NULL dans `data.sql`, bloc MRH intact, contrôle par `AvjSeedIsolationH2IT` (4 tests) ; Oracle NON VALIDÉ |

