# 🛑 BLOQUÉ — ATTENTE RECETTE DBA ORACLE

> **Tout agent doit lire `README.md` (section « Décision stratégique Legacy-First »)
> AVANT de coder quoi que ce soit dans ce projet.**
> Ce fichier est le feu rouge officiel du projet BancassV4.

**Date du blocage :** 2026-12-17
**Décision en amont :** Legacy-First (V4 doit pointer sur les tables LEGACY Oracle
existantes — aucune table inventée, PK par SEQUENCE Oracle, noms de colonnes legacy).

---

## 🔴 3 PRÉREQUIS OBLIGATOIRES avant tout nouveau code de module

| # | Prérequis | Statut | Qui |
|---|-----------|:------:|-----|
| 1 | **Script DBA Oracle** (recette : expdp/impdp du schéma legacy — §10) | ⏳ EN ATTENTE | Utilisateur (demande au DBA) |
| 2 | **SQL 1** : `SELECT DISTINCT pack1, pack2, pack3, pack4, pack5 FROM TAUXGAR_MRH;` | ⏳ EN ATTENTE | DBA (résultat Oracle) |
| 3 | **SQL 2** : `SELECT pack_code, COUNT(*) FROM TAUXGAR_MRH GROUP BY pack_code;` | ⏳ EN ATTENTE | DBA (résultat Oracle) |

**Aucun des 3 n'est rempli.** Tant qu'ils ne le sont pas : **ARRÊT** pour tout
nouveau module (MRH, AVJ, AV, Hayya, Incendie, Grêle, TD, Agricole).

Les résultats de SQL 1 & 2 déterminent :
- **D-07** : le format réel des flags `packN` de `TAUXGAR_MRH` (ne PAS le hardcoder) ;
- **D-06** : l'inférence PAC vs SER (ne PAS l'inventer) ;
- la forme réelle des séquences/tables AVJ à recréer en Legacy-First.

---

## 🟢 Travaux PARALLÈLES AUTORISÉS (ne bloquent pas sur la recette)

Seuls les travaux suivants peuvent avancer **maintenant**, sans violer le gel :

- ✅ `backend/src/main/resources/schema-legacy-h2.sql` — schema H2 LEGACY
  (MRH + AV uniquement, d'après le modèle JPA legacy `bancass-main`),
  à compléter au fur et à mesure des dégelages. AVJ exclu (DDL non documenté
  localement — attendu avec la recette DBA).
- ✅ Documentation de mapping Legacy-First
  (`backend/documentation/technical/`) :
  - `MAPPING_MRH_DEVIS_PROPOSITION.md` — `MrhDevis` → `PROPOSITION`
    (30 champs, niveaux de confiance, §6 `TAUXGAR_MRH` V4 vs legacy).
  - `PROMPT_REFACTOR_MRH_LEGACY_FIRST.md` — prompt prêt à feu (à lancer
    avec les 3 résultats post-dégel).
- ✅ Ce STOP-file et `README.md` (cohérence des références).

## ❌ INTERDITS tant que le blocage est levé

- ❌ NE PAS coder/modifier de module de production (MRH, AVJ, AV, Hayya,
  Incendie, Grêle, TD, Agricole).
- ❌ NE PAS créer de nouvelles tables (`DEVIS_MRH`, `CONTRATS_MRH`,
  `DEVIS_AVJ`, `TARIF_AVJ`, …), ni de colonnes `legacy_numero`, ni de
  migrations V014–V016.
- ❌ NE PAS inventer de coefficient ou de taux : **tous les taux viennent du
  legacy** (grilles Oracle officielles, pas de valeurs « Spring » inventées).
- ❌ NE PAS charger `TARIF_MRH` / `TARIF_ASSIST` en production (R-02).
- ❌ NE PAS modifier `ProduitContratService`, ni supprimer les contrôleurs
  `@Deprecated` (`AssistanceVoyageProductV1Controller`, `MrhV1Controller`).
- ❌ NE PAS toucher au frontend Angular (sauf lot dédié).

---

## 🔴 Violations Legacy-First figées — Assistance Voyage (en attente dégel DBA §10)

Les entités ci-dessous violent le Legacy-First (nouvelle table + MAX+1 + legacy_numero,
interdits par la décision stratégique du 2026-12-17). Elles sont GELÉES : aucun code de
module ne les touche tant que le script DBA n'est pas livré.

| Entité | Table actuelle (non-legacy) | Cible Legacy-First | Statut |
|--------|----------------------------|---------------------|--------|
| DevisAssistanceVoyage | DEVIS_ASSISTANCE_VOYAGE | PROPOSITION | ⏳ GELÉ |
| ContratAssistanceVoyage | CONTRATS_ASSISTANCE_VOYAGE | ADHESION | ⏳ GELÉ |

Ces deux entités font partie du module AV validé 34/34 mais doivent être refacto Legacy-First
(→ PROPOSITION / ADHESION, PK par SEQUENCE Oracle, pas de legacy_numero) après recette DBA §10,
dans l'ordre du PLAN DE DÉBLOCAGE (étape 3 : AV Legacy-First).

**Hors périmètre AV (retiré du contrôleur, commit `refactor(av)`) : les endpoints
`POST /encaissement` (module **Finance**) et `POST /devis/{id}/imprimer` +
`POST /notice/{id}/imprimer` (module **Documents/PDF**) ne sont PAS du périmètre
Assistance Voyage — à implémenter dans ces modules respectifs. Le contrôleur AV
expose exactement 9 endpoints (cf AVJ_06_ANALYSE_API.md).

## 📋 PLAN DE DÉBLOCAGE (après recette DBA + SQL 1 + SQL 2)

1. **MRH Legacy-First** (≈ 3 j) : `MrhDevis` → `PROPOSITION`,
   `MrhContrat` → `ADHESION`, `MrhGarantie` → `GARANTIE_MRH`,
   `MrhDetail` → `DETAIL_MRH` (mapping en `backend/documentation/technical/`).
2. **AVJ Legacy-First** (≈ 2 j) : recréation d'après le DDL legacy Oracle
   (tables `DETAIL_AVJ` / `GARANTIE_AVJ` / `PARAM_GARANTIE_AVJ` /
   `DETAILS_EV_GARANTIE_AVJ`), rollback du module AVJ inventé déjà annulé
   (commit f43f13d5).
3. **AV Legacy-First** (≈ 2 j) : refactor du module AV validé 34/34
   pour pointer sur les tables legacy au lieu de `DEVIS_ASSISTANCE_VOYAGE`.
4. **Reprise des modules gelés** : Hayya → Incendie → Grêle → TD → Agricole,
   Legacy-First dès le départ.

**Modules conformes Legacy-First : AUCUN pour l'instant.**

---

## 🔑 PROCHAINES ACTIONS

- **Agent (maintenant, autorisé)** : rien d'autre à coder — le STOP-file,
  `schema-legacy-h2.sql` et les mappings doc sont déjà livrés. En attente
  des 3 prérequis ci-dessus.
- **Utilisateur** : faire produire le **script DBA** (recette Oracle, §10)
  + exécuter **SQL 1** et **SQL 2** sur l'instance Oracle legacy, puis
  relancer l'agent avec les 3 résultats.

---

## 🧭 COMMENT DÉBLOQUER (guide pas-à-pas)

Le déblocage est **100 % humain** (le DBA exécute, l'utilisateur reçoit,
l'agent reçoit les 3 résultats et code). Ordre exact :

1. **Envoyer le mail au DBA** — brouillon prêt à copier-coller :
   [`backend/documentation/technical/MAIL_DBA_RECETTE_ORACLE.md`](./backend/documentation/technical/MAIL_DBA_RECETTE_ORACLE.md)
   (personnaliser le nom du DBA, l'instance, la fenêtre de recette).
   Le mail contient le runbook §10 : création `BANCASS_RECETTE`,
   `expdp` METADATA_ONLY → `impdp` `remap_schema`, vérification du
   nombre de tables (~72), inventaire read-only
   (`database/oracle/002_readonly_source_inventory.sql`), et les 2 SQL.
2. **Réception des 5 livrables DBA** (voir tableau du mail) :
   1. nombre + liste des tables du schéma legacy,
   2. log de `002_readonly_source_inventory.sql`,
   3. résultat SQL 1 (flags PACK1..5),
   4. résultat SQL 2 (PAC vs SÉRIE) **+ clarification colonne `pack_code`**
      (la SQL 2 référence `pack_code` qui n'existe PAS dans le modèle JPA
      legacy `TauxgarMrh` — le DBA doit confirmer si elle existe en prod,
      sinon exécuter la variante `GROUP BY TYPE_GAR` fournie dans le mail),
   5. confirmation lecture seule de `BANCASS_RECETTE`.
3. **Vérification agent** (au retour des livrables) :
   - comparer liste/nombre de tables avec `schema-legacy-h2.sql`
     (24 tables MRH+AV aujourd'hui) ;
   - verrouiller **D-06** (PAC vs SER) et **D-07** (format flags packN)
     avec les résultats SQL — aucune valeur ne doit être gélée avant ;
   - si `pack_code` existe en prod : réviser le modèle JPA
     `TauxgarMrh` (et `schema-legacy-h2.sql`) **avant** le refactor MRH.
4. **Levée du STOP** : passer la ligne du présent fichier
   « ARRÊT » à « DÉBLOQUÉ (date, référence des livrables) »,
   puis lancer [`backend/documentation/technical/PROMPT_REFACTOR_MRH_LEGACY_FIRST.md`](./backend/documentation/technical/PROMPT_REFACTOR_MRH_LEGACY_FIRST.md)
   (tag prévu `v4.2.0-mrh-legacy-first`), puis AVJ (≈ 2 j), puis AV (≈ 2 j).
5. **Reste du plan** (après MRH/AVJ/AV) : reprise des modules gelés
   Hayya → Incendie → Grêle → TD → Agricole, Legacy-First dès le départ.

> **Règle d'or** : tant que les 3 lignes du tableau « 🔴 3 PRÉREQUIS »
> ne sont pas toutes passées à ✅, il n'y a **aucun** code de module
> qui s'écrit dans ce projet — même « en prévision ».
