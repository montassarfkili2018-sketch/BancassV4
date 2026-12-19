# PROMPT PRÊT À FEU — Refactoring MRH Legacy-First (Mode H2 Local)

> **Statut : PRÊT À FEU en 100 % H2 local (`schema-legacy-h2.sql`).**
> Plus aucune attente DBA / Oracle. Les grilles et structures de données
> de référence sont directement chargées via H2 local (`data.sql` + `schema-legacy-h2.sql`).
> Lancer avec : ce prompt + lecture de `README.md` (section « Stratégie Legacy-First »)
> et `MAPPING_MRH_DEVIS_PROPOSITION.md`.

---

## PROMPT

```
Refactor le module MRH de BancassV4 en Legacy-First, conformément à la
décision 2026-12-17 sur la base H2 local (`schema-legacy-h2.sql`). Lis AVANT de coder :
README.md (section Stratégie Legacy-First), MAPPING_MRH_DEVIS_PROPOSITION.md,
schema-legacy-h2.sql (§2 MRH), et data.sql.

RÈGLES (non négociables) :
1. Ne CRÉER AUCUNE nouvelle table : pointer SUR PROPOSITION, ADHESION,
   ASSURE, DETAIL_MRH, GARANTIE_MRH, TAUXGAR_MRH (legacy H2).
2. PK par SEQUENCE Oracle/H2 (ID_PROPOSITION, ID_ADHESION, ID_ADHERENT,
   DETAILMRH, GARANTIEMRH, TAUXGARMRH) — SUPPRIMER le pattern MAX+1 (sourceId).
3. Mêmes noms de colonnes legacy (NPROPOSITION, MT_PRIME, PRIMETOT,
   DAT_DEBUT/DAT_FIN, ETAT, DATE_CREATION/DAT_MAJ, …).
4. SUPPRIMER les colonnes de scopage inventées et non-legacy.
5. TAUXGAR_MRH : réécrire l'entité en FORME LARGE legacy.
6. MrhTarifService : rebrancher la lecture sur TAUXGAR_MRH/TARIF_MRH (grille H2 local).
7. Ne PAS toucher : ProduitContratService, contrôleurs @Deprecated, frontend Angular.
8. Mettre à jour schema-legacy-h2.sql / data.sql au besoin.
9. Adapter les tests ; suite MRH ≥ 7 tests verts.
```

## Planning post-dégel (PARTIE 5)

| Étape | Durée | Livrable |
|:---|:---:|:---|
| MRH refactor Legacy-First | ~3 j | `MrhDevis`→`PROPOSITION`, `TauxgarMrh` forme large, service rebranché, tests verts, tag `v4.2.0-mrh-legacy-first` |
| AVJ recréation Legacy-First | ~2 j | `DETAIL_AVJ`, `GARANTIE_AVJ`, `PARAM_GARANTIE_AVJ`, `DETAILS_EV_GARANTIE_AVJ` (DDL attendu de la recette §10) |
| AV refactor Legacy-First | ~2 j | Déplacer le module AV (34/34) sur les tables legacy AV |
| Reprise des modules gelés | … | Hayya, Incendie, Grêle, TD, Agricole — Legacy-First dès le départ |
