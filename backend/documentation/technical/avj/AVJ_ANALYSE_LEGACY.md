# AVJ — PHASE 1 : Analyse du module Avenir Jeunesse (Legacy)

**Mission :** LOT AVJ-01 — Audit et préparation du module complet Avenir Jeunesse (V4).
**Mode :** PHASES 1 & 2 en **lecture seule** (conformément §12 de la mission). Aucun code modifié.
**Date :** 2026-12-20 · **Référence V4 :** commit `c42cd184` (tag `v4.2.0-h2-stable`) + travaux Phase D non commités (sécurité JWT).
**Statut Oracle :** **NON VALIDÉ** — tant que la correspondance avec le schéma physique historique n'est pas démontrée (§14).

---

## 1. Périmètre et hypothèse de travail

Le module AVJ (Avenir Jeunesse) est un produit d'épargne/études. Hypothèse Legacy-First :
le module V4 doit pointer sur les **tables legacy existantes** et utiliser les **séquences Oracle** —
pas de nouvelles tables, pas de MAX+1, pas de `legacy_numero`, pas de tarifs inventés.

## 2. Preuves legacy AVJ (état des lieux)

### 2.1 Sources legacy (BancassV3 / JSF Oracle)

| Preuve | Emplacement | Nature |
|---|---|---|
| Écran devis | `bancassv3\webapp\sec\devisAvenirJeunesse.xhtml` (action `#{avenirJeunesseController.generateDevisAvenirJeunesse()}`, bean `gestionProfil.souscriptionAvenirJeunesse`) | UI JSF |
| Écran client | `bancassv3\webapp\sec\clientAvenirJeunesse.xhtml` | UI JSF |
| Écran proposition générique | `bancassv3\webapp\sec\proposition.xhtml`, `proposition_ancienne_v.xhtml` | UI JSF |
| Rapports Jasper | `webapp\report\avenir_jeunesse{,_v2,_v3,_v4,_v5,_v5_c,_v6,_v6_c}.jrxml` + `devisAVJ.jrxml` + `Bordereau_avj{,_ET,_VL}.jrxml` | 11 rapports |
| Prototype Spring (NON legacy-first) | `bancassv3\spring-boot-oracle-h2\...\controller\AvenirJeunesseController.java` + `AssistanceVoyageV1Controller.java` | prototype AVJ-01 précédent (tables AV non conformes, rollback mémoire) |
| Schéma de dev V3 | `bancassv3\database\migrations\027_avenir_jeunesse_schema.sql` (produit `AVENIR_JEUNESSE`, taux **0.05**, frais **80**) | **dev SQLite uniquement — valeur de référence Spring, PAS la grille officielle** |
| Module Node V3 | `bancassv3\backend\modules\avenir-jeunesse\` (routes/service/repository/prime/dto) | impl. Node dépréciée |

**Constat clé :** aucun DDL Oracle legacy AVJ (ni dump, ni script DBA) n'est présent dans les
répertoires. Les beans JSF sources ne sont pas disponibles (webapp compilée / beans non
retrouvés). Les seules preuves de colonnes legacy AVJ proviennent du DDL reconstruit dans
`BancassV4\backend\src\main\resources\schema-legacy-h2.sql` (section 5, lignes 670–781), dont
l'en-tête déclare explicitement : *« DDL attendu de la recette DBA Oracle §10 — complété ici
pour le profil H2 »*.

### 2.2 Surface V4 existante (audité, non modifiée)

| Couche | Fichier(s) | Pointage table | Constance Legacy-First |
|---|---|---|---|
| Entité | `entity/AvjDevis.java` | `@Table("PROPOSITION")`, PK `ID_PROPOSITION` | ✅ (table shared) |
| Entité | `entity/AvjContrat.java` | `@Table("ADHESION")`, PK `ID_ADHESION` | ✅ |
| Entité | `entity/AvjAdherent.java` | `@Table("ASSURE")`, PK `ID_ADHERENT` | ✅ |
| Entité | `entity/DetailAvj.java` | `@Table("DETAIL_AVJ")`, PK `ID_DETAIL_AVJ` | ⚠️ table candidate (DDL « attendu DBA ») |
| Entité | `entity/GarantieAvj.java` | `@Table("GARANTIE_AVJ")`, PK `ID_GAR_AVJ` | ⚠️ idem |
| Entité | `entity/ParamGarantieAvj.java` | `@Table("PARAM_GARANTIE_AVJ")`, PK `CODE_GAR` | ⚠️ idem |
| Entité | `entity/TarifAvj.java` | `@Table("TARIF_AVJ")`, PK `ID_TARIF_AVJ` | ⚠️ idem |
| Entité | `entity/TauxgarAvj.java` | `@Table("TAUXGAR_AVJ")`, PK `CODE_GAR` | ⚠️ idem |
| Entité | `entity/DetailsEvGarantieAvj.java` | `@Table("DETAILS_EV_GARANTIE_AVJ")`, PK `ID_DETAIL_EV_GAR` | ⚠️ idem |
| Repos | `repository/Avj{Devis,Contrat,Adherent}Repository`, `DetailAvjRepository`, `GarantieAvjRepository`, `ParamGarantieAvjRepository`, `TarifAvjRepository`, `TauxgarAvjRepository`, `DetailsEvGarantieAvjRepository` | — | ✅ |
| Service | `service/AvjService.java` (lecture/statuts), `service/AvjTarifService.java` (prime, 501 si grille absente) | — | ✅ (mécanisme 501 conforme §6) |
| Contrôleurs | `controller/AvenirJeunesseController.java` (déprécié), `controller/v1/AvenirJeunesseV1Controller.java` | — | conservés (pas de suppression) |
| DTO / exc | `dto/AvjDtos.java`, `exception/AvjDevisNotFoundException`, `AvjDevisDejaConvertiException` | — | ✅ |
| Tests | `test/.../service/AvjServiceTest.java`, `test/.../controller/v1/AvjV1ControllerTest.java` | — | ✅ |

**Aucune table non-legacy inventée côté V4** (contrairement à l'ère du rollback AVJ de la
mémoire : `DEVIS_AVJ`/`CONTRATS_AVJ` n'existent plus ; les entités pointent désormais sur
`PROPOSITION`/`ADHESION`/`ASSURE`). Les 6 tables « candidate legacy » (DETAIL_AVJ, GARANTIE_AVJ,
PARAM_GARANTIE_AVJ, DETAILS_EV_GARANTIE_AVJ, TAUXGAR_AVJ, TARIF_AVJ) sont présentes dans le
schéma H2 local avec leurs séquences (`ID_DETAIL_AVJ`, `GARANTIE_AVJ`, `DETAILS_EV_GARANTIE_AVJ`,
`TAUXGAR_AVJ`, `TARIF_AVJ`).

## 3. Règles métier disponibles

- **Tarification (§6, formule actuelle `AvjTarifService`) :** prime par garantie =
  `capital × taux / 100` (taux depuis `TAUXGAR_AVJ.TAUXGARPAC1`, override par
  `PARAM_GARANTIE_AVJ.TAUX_BASE`, capital par `GARANTIE_AVJ.PLAFOND` ou `PLAFOND_BASE`) ;
  ensuite application du `TAUX_BASE` de `TARIF_AVJ` (première ligne, `/100` multiplicatif) +
  `FRAIS_GESTION`. Arrondi 3 décimales (millimes). **Aucun taux/coefficient officiel n'est
  attesté → cette formule est heuristique et doit rester protégée par le 501 tant que la
  grille officielle n'est pas fournie.**
- **Indisponibilité tarifaire :** si `TARIF_AVJ` vide ou `GARANTIE_AVJ` vide → `501` (jamais de
  prime fictive) — conforme §6.
- **Cycle de vie devis → contrat :** `AvjDevisDejaConvertiException` (409),
  `AvjDevisNotFoundException` (404) — mécanismes hérités du pattern MRH/AV.
- **Partage inter-modules :** `PROPOSITION.ID_DETAIL_AVJ` et `ADHESION.ID_DETAIL_AVJ`
  (FK forward ajoutées en `ALTER` au schéma H2, lignes 773–776) ; `N_POLICE`, `TYPE_ABONNEMENT`,
  `ID_PACK`, `ID_UTILISATEURS` partagés avec MRH/AV.
- **Garanties par événement :** `DETAILS_EV_GARANTIE_AVJ` (liaison `CODE_GAR` →
  `PARAM_GARANTIE_AVJ`, `ID_PROPOSITION`, `ID_ADHESION`, `PRM_GAR/PLAFOND/FRANCHISE`) —
  coexiste avec `GARANTIE_AVJ` (rôle incertain, voir §5).

## 4. Seeds H2 (H2 uniquement — jamais chargés dans Oracle)

`data.sql` section 4 (lignes ~470–525) : produit `AVJ01` (« Avenir Jeunesse », 19.4, 80.0),
3 lignes `PARAM_GARANTIE_AVJ`, 3 lignes `TAUXGAR_AVJ` (grille PACK1–PACK5), 1 ligne
`TARIF_AVJ` (0.05 / 80 / 0.02 / 0.05 — **valeurs de démonstration**, même ordre de grandeur
que la grille dev V3 de la migration 027), 2 lignes `DETAIL_AVJ`, 2 lignes `GARANTIE_AVJ`
+ 2 lignes `DETAILS_EV_GARANTIE_AVJ`.

**Anomalie seed détectée (lecture seule) — corrigée par la livraison D5 :** les seeds
`GARANTIE_AVJ` et `DETAILS_EV_GARANTIE_AVJ` rattachaient des garanties AVJ aux
propositions/adhésions **MRH** (`PROP-MRH-001`, `POL-MRH-001`…). La livraison D5 a
neutralisé ces références croisées : les 4 FK (2× `GARANTIE_AVJ.ID_PROPOSITION`/`ID_ADHESION`
+ 2× `DETAILS_EV_GARANTIE_AVJ.ID_PROPOSITION`/`ID_ADHESION`) sont désormais `NULL`
(colonnes nullable, `schema-legacy-h2.sql`), les seeds MRH restant intacts. Contrôle H2 :
`AvjSeedIsolationH2IT` (4 tests) + suite complète `mvn test` → 162/162. Voir
`AVJ_D5_CLOSURE_REPORT.md`.

## 5. Relations incertaines (à lever avec le DBA / actuariat)

1. **Statut Oracle des 6 tables candidate legacy** — aucune preuve physique (le DDL est
   « attendu DBA »). Statut global Oracle = **NON VALIDÉ** (§14).
2. **`DETAIL_AVJ.ID_RISK_AVJ`** — FK déclarée vers `NATURE_RISQ(ID_RISK_MRH)` avec le
   commentaire « ou table AVJ spécifique » : cible exacte inconnue.
3. **Rôle de `DETAILS_EV_GARANTIE_AVJ` vs `GARANTIE_AVJ`** — doublon apparent (mêmes
   attributs plafond/franchise) ; lequel est opérationnel en prod ?
4. **Séquence `TAUXGAR_AVJ`** — séquence créée mais PK `CODE_GAR` (VARCHAR) : séquence
   orpheline/vestigiaire (inutile si la table est bien legacy).
5. **Choix de la ligne `TARIF_AVJ`** — `tarifRepository.findAll().get(0)` : sémantique
   arbitraire si plusieurs grilles existent.
6. **Cibles de `RESIDENCE`, `TYPE_CONTRAT`, `DUREE` (VARCHAR2(4000))** — valeurs libres ?
   référentiel ?

## 6. Prérequis

| # | Prérequis | Statut |
|---|---|---|
| P1 | DDL DBA Oracle des 6 tables AVJ + séquences (recette §10) | **En attente** |
| P2 | Grille tarifaire officielle AVJ (taux base, majorations, frais — par pack) | **En attente (actuariat/fiscal)** |
| P3 | Liste officielle des garanties AVJ et codes `PARAM_GARANTIE_AVJ` | **En attente** |
| P4 | Règle de correspondance pack → colonne `TAUXGAR_AVJ.PACKn/TAUXGARPACn` (quelle pack utilise AVJ ?) | **En attente** |
| P5 | Autorisation utilisateur pour les phases 3–8 (modifications limitées à AVJ) | **En attente** |

## 7. Risques

- **R1 — Tarifs inventés si P2 manquant :** la formule actuelle est heuristique. Mitigation :
  conserver le garde 501, marquer les seeds H2 « démonstration », ne jamais exposer les
  valeurs 0.05/80 comme officielles.
- **R2 — Oracle non validé :** tout le travail se fait sur H2 local ; le basculement Oracle
  restera bloqué par P1 (pas de contact DBA, §2).
- **R3 — Seeds croisés AVJ→MRH (§4) :** risque de pollution de consultation MRH ; reprise
  AVJ-only uniquement.
- **R4 — Non-modification AV / MRH / autres modules** (§RESTRICTIONS) : tout partage de table
  (`PROPOSITION`, `ADHESION`, `ASSURE`) impose de ne toucher que les lignes/colonnes AVJ et de
  rejouer les suites de tests MRH/AV après chaque phase.
- **R5 — Travaux Phase D non commités** (sécurité JWT, 158/158) cohabitent avec AVJ sur le
  même worktree : tout commit AVJ devra rester AVJ-scopé ou attendre le verdict utilisateur sur
  la Phase D.
