# DATABASE_SCHEMA_MAPPING_V4 — BancassV4

> Livrable 4/6 (2026-12-17). Mapping entités JPA V4 → tables H2 → tables legacy Oracle (post-pivot prévu).
> LECTURE SEULE. Les mappings détaillés Legacy-First (5 fichiers) sont à `../` : MAPPING_MRH_*.md, MAPPING_AV_PROPOSITION_ADHESION.md.

## 1. Matrice entité → table H2 (`schema-oracle-h2.sql`) → table legacy

| Entité V4 (`com.bancassurance.v3.entity`) | Table H2 (état) | Table legacy cible (post-pivot) | Notes |
|---|---|---|---|
| `Societe` | `SOCIETES` ✔ | `SOCIETE` | PK legacy `COD_SOCIET` **VARCHAR** vs H2 numérique |
| `Agence` | `AGENCES` ✔ | `AGENCE` | FK `SOCIETE_ID` vs legacy `COD_SOCIET` |
| `Profil` | `PROFILS` ✔ | `PROFIL` | — |
| `Utilisateur` | `UTILISATEURS` ✔ | `UTILISATEURS` | ⚠️ type `idUtilisateurs` Integer vs NUMBER(19) (JPA-3) ; `UTILISATEURS` est défini différemment dans les 2 schémas H2 (collision si chargés ensemble) |
| `Produit` | `PRODUITS` ✔ (seed **vide**) | `PRODUIT` | legacy a `TAUX_TAXE` ? à vérifier au dégel ; entité a `TAUX_TAXE` absente du legacy selon l'audit JPA-§6 |
| `Profession` / `TypeRue` / `Localite` | ✔ | référentiels legacy | — |
| `Client` | ✔ | `CLIENT` | — |
| `Devis` / `Contrat` | ✔ | `PROPOSITION` / `ADHESION` | `Contrat` mappe `NUMERO_POLICE` 2× (JPA-6) ; colonnes `source_*`/`etat_source`/`observation`/`legacy_numero` inconnues du legacy |
| `Encaissement` | ✔ | — | `contratId` **String** vs NUMBER(19) (JPA-1) |
| `Quittance` | ✔ | `QUITTANCE` | — |
| `DocumentPiece` | ✔ | — | `contratId` **String** (JPA-2) |
| `HistoriqueOperation` | ✔ | — | — |
| `DevisAssistanceVoyage` | `DEVIS_ASSISTANCE_VOYAGE` ✔ | `PROPOSITION` (+ `DETAIL_AVJ`…) | mapping AV→PROP/ADHESION dans MAPPING_AV_PROPOSITION_ADHESION.md ; gap 🔴 `TYPE_ABONNEMENT` AV vs AVJ (question DBA) ; les champs d'identité (type_piece, identifiant, passeport, date_naissance, sexe, type_voyage, pays_destination, zone_couverture) appartiennent aux référentiels **CLIENT/ASSURE/ADHERENT**, pas à PROPOSITION/ADHESION |
| `ContratAssistanceVoyage` | `CONTRATS_ASSISTANCE_VOYAGE` ✔ | `ADHESION` | idem ; `legacy_numero` présent côté H2, absent du legacy (règle : pas de legacy_numero) |
| `AdherentAssistanceVoyage` | **ABSENTE de H2** 🔴 | `ADHERENT` | IDENTITY (anti-pattern JPA-5) ; documentée « profil sqlite uniquement » |
| `TarifAssist` | `TARIF_ASSIST` ✔ (vide par design) | `TARIF_ASSIST` legacy | 10 colonnes (id_assist, commission, id_duree, id_type_abonnement, police, prime, agemax, agemin, majoration, pack) ; règle R-02 : **jamais chargé en production** |
| `MrhDevis` | `DEVIS_MRH` **ABSENTE** 🔴 | `PROPOSITION` | @Id source (clé manuelle) ; mapping MAPPING_MRH_DEVIS_PROPOSITION.md |
| `MrhContrat` | `contrats_mrh` **ABSENTE** 🔴 | `ADHESION` | @Id source ; mapping MAPPING_MRH_CONTRAT_ADHESION.md |
| `MrhGarantie` | `mrh_garanties` **ABSENTE** 🔴 | `GARANTIE_MRH` | ⚠️ legacy = **5 colonnes seulement** (ID_GARMRH, COD_GAR, PRM_GAR, ID_ADHESION, ID_PROPOSITION) : entité V4 porte `plafond`/`franchise` millimes → **gaps 🔴** (libellé/plafond/franchise non représentables) ; IDENTITY (JPA-5) vs séq `ID_GAR` |
| `MrhDetail` (si présent) / `TauxgarMrh` | `TAUXGAR_MRH` **ABSENTE** 🔴 | `TAUXGAR_MRH` legacy | ⚠️ **PK legacy = `CODE_GAR` VARCHAR** (pas `id` NUMBER) ; clé unique `(PACK_CODE, CODE_GARANTIE)` — l'entité V4 avec PK `id` IDENTITY est inadaptée (JPA-4, JPA-5) |
| `TarifMrh` | `TARIF_MRH` **ABSENTE** 🔴 | `TARIF_MRH` legacy (5 colonnes) | clé manuelle ; V015 supprimé sans remplacement (cf DATABASE_AUDIT Phase 7) |

Légende : ✔ = table présente dans `schema-oracle-h2.sql` ; **ABSENTE** = aucune DDL exécutable (V015 supprimé, jamais réintégré au schéma H2 ni au legacy).

## 2. Séquences

- H2 : 16 séquences (`SEQ_SOCIETES` … `SEQ_HISTORIQUE`) — toutes utilisées par `@SequenceGenerator`, aucune absente (vérifié audit JPA §2).
- Legacy : séquences Oracle (`ID_PROPOSITION`, `ID_ADHESION`, `ID_GAR`, `ID_DETAIL_AVJ`…) — **pas de MAX+1** (interdiction Legacy-First). Les entités MRH en `@GeneratedValue(IDENTITY)` (JPA-5) devront pivoter vers `@SequenceGenerator` au refactoring.
- `DETAIL_MRH` legacy : 14 colonnes, `DUREE` **VARCHAR2** (≠ `ADHESION.DUREE` double, ≠ V4 Integer) — `ADR_RISQUE` commentée dans le JPA legacy (réf. Ba-ejb).
- `ADHESION`/`PROPOSITION` legacy : **pas de RIB, pas de montant encaissé, pas de valeurs** (→ `DETAIL_MRH`/`CAPITAL`/`COUT`/`Quittance`).

## 3. Numéro de police / proposition

- `getNumeroProposition()` / `getNumeroAdhesion()` = `codeProduit` + zéro-padding + `ID` → **dérivé, non stocké** : compatible avec « pas de legacy_numero ».
- Au pivot : l'`ID` proviendra de la séquence legacy (pas MAX+1) → la formule doit être re-validée contre le format produit par la base legacy (recette DBA).

## 4. Gaps 🔴 documentés (bloquants au dégel)

| n° | Gap | Source |
|---|---|---|
| G1 | `GARANTIE_MRH` : libellé / plafond / franchise non représentables (5 colonnes legacy seules) | MAPPING_MRH_GARANTIE_GARANTIE_MRH.md |
| G2 | `TAUXGAR_MRH` : PK `CODE_GAR` VARCHAR vs entité PK `id` NUMBER + IDENTITY | audit JPA-4 |
| G3 | `TYPE_ABONNEMENT` : valeur séparant AV d'AVJ inconnue | MAPPING_AV_PROPOSITION_ADHESION.md (question DBA) |
| G4 | `legacy_numero` AV : présente H2, interdite legacy | règle Legacy-First |
| G5 | Champs d'identité AV → référentiels CLIENT/ASSURE/ADHERENT, à déménager du mapping PROPOSITION/ADHESION | audit JPA §6 |
| G6 | `DETAIL_MRH.DUREE` VARCHAR2 vs Integer V4 : conversion à définir | mapping détail |
