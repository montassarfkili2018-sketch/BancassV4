# PROMPT PRÊT À FEU — Refactoring MRH Legacy-First

> **Statut : PRÊT À FEU après dégel `BLOCKED_UNTIL_DBA_SCRIPT.md`.**
> Ne pas exécuter avant : (1) script DBA Oracle expdp/impdp (§10),
> (2) résultats SQL 1 (`SELECT DISTINCT pack1..pack5 FROM TAUXGAR_MRH`),
> (3) résultats SQL 2 (`SELECT pack_code, COUNT(*) FROM TAUXGAR_MRH GROUP BY pack_code`).
> Lancer avec : ce prompt + les 3 résultats + lecture de `README.md`
> (section « Stratégie Legacy-First ») et de `MAPPING_MRH_DEVIS_PROPOSITION.md`.

---

## PROMPT (copier-coller après dégel)

```
Refactor le module MRH de BancassV4 en Legacy-First, conformément à la
décision 2026-12-17. Lis AVANT de coder : README.md (section Stratégie
Legacy-First), BLOCKED_UNTIL_DBA_SCRIPT.md, MAPPING_MRH_DEVIS_PROPOSITION.md,
schema-legacy-h2.sql (§2 MRH), et les 3 résultats ci-dessous.

RÉSULTATS Fournis :
- DBA script expdp/impdp : <COLLER>
- SQL 1 DISTINCT pack1..pack5 : <COLLER>
- SQL 2 COUNT par pack_code : <COLLER>

RÈGLES (non négociables) :
1. Ne CRÉER AUCUNE nouvelle table : pointer SUR PROPOSITION, ADHESION,
   ASSURE, DETAIL_MRH, GARANTIE_MRH, TAUXGAR_MRH (legacy Oracle).
2. PK par SEQUENCE Oracle (ID_PROPOSITION, ID_ADHESION, ID_ADHERENT,
   DETAILMRH, GARANTIEMRH, TAUXGARMRH) — SUPPRIMER le pattern MAX+1
   (sourceId).
3. Mêmes noms de colonnes legacy (NPROPOSITION, MT_PRIME, PRIMETOT,
   DAT_DEBUT/DAT_FIN, ETAT, DATE_CREATION/DAT_MAJ, …).
4. SUPPRIMER les 8 colonnes de scopage V4 (SOURCE_*, ETAT_SOURCE) et
   OBSERVATION (sauf si le DBA identifie une colonne legacy dédiée,
   cf. MAPPING §2 #30).
5. TAUXGAR_MRH : réécrire l'entité en FORME LARGE legacy
   (CODE_GAR String PK + séquence, LIB_GAR, TYPE_GAR, flags PACK1..5,
   TAUXGARPAC1..5). Formater les flags PACK1..5 D'APRÈS SQL 1 —
   ne PAS hardcoder (D-07). Inférence PAC/SER D'APRÈS SQL 2 (D-06).
6. MrhTarifService : SUPPRIMER formule + constantes inventées (V015) ;
   rebrancher la lecture sur TAUXGAR_MRH/TARIF_MRH (grille officielle,
   R-02 : TARIF_MRH non chargé en production — lecture seule depuis la
   base legacy).
7. Ne PAS toucher : ProduitContratService, contrôleurs @Deprecated
   (MrhV1Controller, AssistanceVoyageProductV1Controller), frontend
   Angular, V3 Node.
8. Mettre à jour schema-legacy-h2.sql si la recette DBA révèle des
   écarts de types/séquences ; revalider H2 2.3.232 MODE=Oracle
   (java -cp h2.jar org.h2.tools.RunScript).
9. Adapter les tests (MrhServiceTest, MrhV1ControllerTest) au nouveau
   modèle ; suite MRH ≥ 7 tests verts.
10. Marquer MAPPING_MRH_DEVIS_PROPOSITION.md + RAPPORT_ANALYSE_CROISEE_MRH
    VALIDÉ ; commit avec attribution Co-Authored-By: Claude Code
    <noreply@anthropic.com> ; tag v4.2.0-mrh-legacy-first.
```

## Planning post-dégel (PARTIE 5)

| Étape | Durée | Livrable |
|:---|:---:|:---|
| MRH refactor Legacy-First | ~3 j | `MrhDevis`→`PROPOSITION`, `TauxgarMrh` forme large, service rebranché, tests verts, tag `v4.2.0-mrh-legacy-first` |
| AVJ recréation Legacy-First | ~2 j | `DETAIL_AVJ`, `GARANTIE_AVJ`, `PARAM_GARANTIE_AVJ`, `DETAILS_EV_GARANTIE_AVJ` (DDL attendu de la recette §10) |
| AV refactor Legacy-First | ~2 j | Déplacer le module AV (34/34) sur les tables legacy AV |
| Reprise des modules gelés | … | Hayya, Incendie, Grêle, TD, Agricole — Legacy-First dès le départ |
