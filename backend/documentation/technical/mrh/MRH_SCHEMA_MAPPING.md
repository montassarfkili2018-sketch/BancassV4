# MRH — PHASE 2 : MAPPING SCHÉMA (ENTITÉS V4 → TABLES LEGACY)

- **Mission** : PROMPT MAÎTRE — module 2/8 (MRH), PHASE 2 sur 7.
- **Date** : 2026-12-20. **Périmètre** : mapping lecture seule entités V4 → tables legacy H2, en s'appuyant sur `mrh/MRH_ANALYSE_LEGACY.md` (PHASE 1), les 4 mappings racine (`MAPPING_MRH_DEVIS_PROPOSITION.md`, `MAPPING_MRH_CONTRAT_ADHESION.md`, `MAPPING_MRH_DETAIL_DETAIL_MRH.md`, `MAPPING_MRH_GARANTIE_GARANTIE_MRH.md`), `PROMPT_REFACTOR_MRH_LEGACY_FIRST.md` et `RAPPORT_ANALYSE_CROISEE_MRH_V3_V4.md`.
- **Style** : badges maison — 🟢 DIRECT (colonnes/DDL legacy exacts) · 🟠 INCERTAIN (écart type/format à trancher) · 🔴 SANS ÉQUIVALENT (inventé ou bloquant) · ⚪ NON UTILISÉ (colonne legacy absente de l'entité V4, laissée tel quel).
- **Règles en vigueur** : §3.1 (pas de table/colonne/Clé inventée, pas de MAX+1, pas de `legacy_numero`), §3.3 (fixtures H2 ≠ grille officielle, 501 conservé), §6 (pas de suppression, data.sql modifiée uniquement pour le module).
- **État du document** : SPÉCIFICATION PRÉ-REFactoring — **NON VALIDÉ** ; bloque en partie sur le script DBA recette Oracle (`BLOCKED_UNTIL_DBA_SCRIPT.md`).

**Légende des décisions** (issues de `MRH_ANALYSE_LEGACY.md` §7) : D-MRH-1 (packCode), D-MRH-2 (posture grille), D-MRH-4 (écart générique), D-MRH-5 (taxe), D-MRH-7 (seeds ↔ service), D-MRH-10 (orphan SQL).

---

## 1. Vue d'ensemble des correspondances

| Entité V4 | @Table V4 | Table legacy cible | Séquence | Statut global |
|---|---|---|---|---|
| `MrhDevis` | `PROPOSITION` | PROPOSITION (L289–348) | `ID_PROPOSITION` | 🟢 table ; 🟠 3 champs (E2) |
| `MrhContrat` | `ADHESION` | ADHESION (L351–421) | `ID_ADHESION` | 🟢 table ; 🟠 1 champ (E2) + 🔴 1 (E12) |
| `MrhDetail` | `DETAIL_MRH` | DETAIL_MRH (L477–494) | `DETAILMRH` | 🟢 table ; 🟠 2 champs (E2) |
| `MrhGarantie` | `GARANTIE_MRH` | GARANTIE_MRH (L497–506) | `GARANTIEMRH` | 🟢 conforme (gap 🔴 structuré §5) |
| `TarifMrh` | `TARIF_MRH` | TARIF_MRH (L529–537) | `ID_TARIF_MRH` | 🟢 conforme |
| `TauxgarMrh` | `TAUXGAR_MRH` | TAUXGAR_MRH (L511–526) | PK `CODE_GAR` (séq. de soutien `TAUXGARMRH`) | 🟢 table ; 🟠 divergence @GeneratedValue (E10) |

Conformément à D-MRH-4 : les entités **génériques** `Devis` (→PROPOSITION, 3ᵉ mapping) et `Contrat` (→ADHESION, 2ᵉ mapping) restent **en l'état, écart déclaré** — ce mapping ne les supprime ni ne les « corrige » (§6). Les générateurs inventés `SEQ_PROPOSITION` / `adh_seq_mrh_contrat` / `seq_proposition` / `seq_adhesion` (E1) sont **référencés mais non renommés ici** ; le renommage éventuel relève de la PHASE 3.

---

## 2. Mapping champ par champ

### 2.1 `MrhDevis` → PROPOSITION

| Champ V4 | Colonne legacy | DDL H2 | Badge | Note |
|---|---|---|---|---|
| `idProposition` (Long) | `ID_PROPOSITION` | NUMBER(19), seq `ID_PROPOSITION` | 🟢 | PK, allocationSize=1, aucun MAX+1 |
| `nProposition` (String) | `NPROPOSITION` | VARCHAR2(4000) | 🟢 | Format legacy : `getNumeroProposition()` = codeProduit + « 00000000 » + ID_PROPOSITION (mapping racine) ; V4 le fournit au client (D-MRH-8 : 3 conventions coexistantes, aucune correction sans preuve) |
| `capital` (BigDecimal) | `CAPITAL` | NUMBER(19,4) | 🟢 | |
| `mtPrime` (BigDecimal) | `MT_PRIME` | NUMBER(19,4) | 🟠 | V4 `round3` (échelle 3) vs DDL 19,4 — compatible H2/Oracle (troncature d'affichage seulement) ; documenter, ne pas « corriger » |
| `primeTot` (BigDecimal) | `PRIMETOT` | NUMBER(19,4) | 🟢 | |
| `datDebut` / `datFin` | `DAT_DEBUT` / `DAT_FIN` | DATE | 🟢 | |
| `datMaj` / `dateCreation` | `DAT_MAJ` / `DATE_CREATION` | DATE | 🟢 | V4 `LocalDateTime` vs DATE : conversion H2/Oracle gérée par le driver |
| `etat` (String) | `ETAT` | VARCHAR2(4000) | 🟢 | Valeurs legacy non énumérées dans le schéma H2 (BROUILLON validé en service L91) |
| `destination` | `DESTINATION` | VARCHAR2(4000) | 🟢 | |
| `nPolice` | `N_POLICE` | VARCHAR2(4000), FK → POLICE(N_POLICE) | 🟠 | **FK dure** en H2 : toute valeur N_POLICE non présente en POLICE échouerait l'insert — vérifier les seeds avant PHASE 3 |
| `idClient` | `ID_CLIENT` | NUMBER(19), FK → CLIENT | 🟢 | |
| `idPack` | `ID_PACK` | NUMBER(19), FK → PACK(ID_PACK) | 🟠 | Voie candidate n°1 pour D-MRH-1 (portage packCode MRH) — voir §4 |
| `idUtilisateurs` | `ID_UTILISATEURS` | NUMBER(19), FK → UTILISATEURS | 🟢 | |
| `idDetailMrh` | `ID_DETAIL_MRH` | NUMBER(19), FK forward (section 4 du DDL) | 🟢 | Chaîne devis→détail |
| `typeAbonnement` (**String**) | `TYPE_ABONNEMENT` | **NUMBER(19)**, FK → TYPE_ABONNEMENT | 🟠 | **E2** : mismatch de type direct (String vs NUMBER) — trancher en PHASE 3 (convertir en service, garder la colonne tel quel ; pas de nouvelle colonne) |
| — (absent) | `ID_GARPACK` | NUMBER(1) | 🟠 | Voie candidate n°2 pour D-MRH-1 — voir §4 |
| — (absents) | `EFF_CAP, COUT, TAXE, FRA_POLICE, TAUX_*, MAJORATION, FRANCHISE, ECH_ANNUEL, DUREE, DUR_PAIEMT, POIDS, TAILLE, NOMBRE_PERSONNE, CODE_P, TEL, …` | — | ⚪ | Non mappés par MrhDevis : laissés NULL, ne pas peupler sans preuve (§3.1) |
| — (absents) | `RIB_BANCAIRE, DETAILS_JSON, AGENCE_ID, VERSION, MONTANT_ENCAISSE, SOCIETE_ID, MOTIF/DATE_ANNULATION` | — | ⚪ | Colonnes **H2-only** (exigence de l'entité générique `Devis`, L334–342 du DDL) — hors périmètre MRH, non mappées par MrhDevis |

> Les 8 colonnes de scopage V4 pré-pivot (`SOURCE_*, ETAT_SOURCE, OBSERVATION`) sont **absentes** de MrhDevis : conformité confirmée (exigée par les mappings racine, appliquée).

### 2.2 `MrhContrat` → ADHESION

| Champ V4 | Colonne legacy | DDL H2 | Badge | Note |
|---|---|---|---|---|
| `idAdhesion` (Long) | `ID_ADHESION` | NUMBER(19), seq `ID_ADHESION` | 🟢 | Générateur V4 `adh_seq_mrh_contrat` (E1) ; séquence cible correcte, nom de générateur à trancher PHASE 3 |
| `nAdhesion` (String) | `NADHESION` | VARCHAR2(4000) | 🟠 | V4 : `NADHESION = "ADH-" + NPROPOSITION` (MrhService L205) vs legacy `getNumeroAdhesion()` = codeProduit + padding + ID_ADHESION ; D-MRH-8 : documenter les 3 conventions, aucune correction sans preuve |
| `numProposition` (**String**) | `NUM_PROPOSITION` | **NUMBER(19)**, FK → PROPOSITION(ID_PROPOSITION) | 🟠 | **E2** : mismatch String/NUMBER ; le lien devis→contrat existe et est **la seule** liaison cross-table MRH — ne pas supprimer (§3.1) ; trancher la conversion en service PHASE 3 |
| `mtPrime` / `primeTot` | `MT_PRIME` / `PRIMETOT` | NUMBER(19,4) | 🟠 / 🟢 | idem §2.1 (échelle V4 = 3) |
| `datDebut` / `datFin` / `datMaj` / `dateCreation` / `etat` / `nPolice` / `idClient` / `idPack` / `idUtilisateurs` | idem PROPOSITION | idem | 🟢 / 🟠 | idem §2.1 (nPolice sans FK sur ADHESION dans ce DDL : libre) |
| — (absent) | `CAPITAL, IMPR, REF_CREDIT, NUM_DECISION, FGA, SITUATION_RISQUE, EFF_CAP, COUT, TAXE, FRA_POLICE, TAUX_*, MAJORATION, FRANCHISE, DUREE, DUR_PAIEMT, …` | — | ⚪ | Laisser NULL ; le champ `montantEncaisse` V4 pré-pivot est porté par la colonne legacy `COUT` (mapping racine `MAPPING_MRH_CONTRAT_ADHESION.md`) — pas de colonne inventée (§3.1) |
| — (absents) | `TAXES`, `PRIME_TTC` | **n'existent pas** dans `schema-legacy-h2.sql` | 🔴 | **E12** : mappées uniquement par l'entité générique `Contrat` (présentes seulement dans `schema-oracle-h2.sql` L128/L157). D-MRH-4 : écart déclaré, alignement éventuel PHASE 3 **seulement** si le produit MRH legacy prouve ces colonnes — **sinon BLOQUÉ**, pas de colonnes inventées |

### 2.3 `MrhDetail` → DETAIL_MRH

| Champ V4 | Colonne legacy | DDL H2 | Badge | Note |
|---|---|---|---|---|
| `idDetailMrh` (Long) | `ID_DETAIL_MRH` | NUMBER(19), seq `DETAILMRH` | 🟢 | FK depuis PROPOSITION/ADHESION (L665–668 du DDL) |
| `area` (**BigDecimal**) | `AREA` | **VARCHAR2(4000)** | 🟠 | **E2** : H2 Oracle MODE convertit ; trancher le type Java (String vs BigDecimal) PHASE 3, **sans** modifier le DDL |
| `furniturePrice` (BigDecimal) | `FURNITUREPRICE` | NUMBER(19,4) | 🟢 | Entrée de la formule legacy §1.4 (PHASE 1) |
| `nbrPieceLess` / `nbrPieceMore` (Integer) | `NBRPIECELESS` / `NBRPIECEMORE` | NUMBER | 🟢 | |
| `typeContrat` (String) | `TYPE_CONTRAT` | VARCHAR2(4000) | 🟢 | |
| `duree` (**Integer**) | `DUREE` | **VARCHAR2(4000)** | 🟠 | **E2** : legacy porte la durée en **texte** (mois/années libellés) — aligner en String ou documenter le cast PHASE 3 |
| `idRiskMrh` / `idQualite` | `ID_RISK_MRH` / `ID_QUALITE` | NUMBER(19) | 🟠 | FK legacy non matérialisées dans le DDL H2 (pas de contraintes) ; référentiels `NATURE_RISQ`/`QUALITE` à vérifier en PHASE 3 |
| — (absents) | `VALEUR_SOLAIRE`, `VALEUR_MULTIMEDIA`, `RACH_IN`, `RESIDENCE` | NUMBER/VARCHAR2 | ⚪ | Laisser NULL ; la clé `RACH_IN` (rachat) pilote la majoration Vol §1.4 — ne peupler qu'avec preuve métier |
| — (absent) | `ADR_RISQUE` | commentée dans le JPA legacy | 🟠 | Existence en Oracle non confirmée (mapping racine détail) — à trancher DBA, hors H2 |

### 2.4 `MrhGarantie` → GARANTIE_MRH

| Champ V4 | Colonne legacy | DDL H2 | Badge | Note |
|---|---|---|---|---|
| `idGarMrh` (Long) | `ID_GARMRH` | seq `GARANTIEMRH` | 🟢 | |
| `codGar` (String) | `COD_GAR` | VARCHAR2 | 🟢 | **Chaîne vers TAUXGAR_MRH.CODE_GAR** (JOIN) — la garantie MRH ne porte pas de libellé en legacy |
| `prmGar` (BigDecimal) | `PRM_GAR` | NUMBER(19,4) | 🟠 | Option (e) du mapping racine : porter la prime de garantie ici **ou** laisser au service tarif — trancher PHASE 3 avec la grille |
| `idAdhesion` / `idProposition` | `ID_ADHESION` / `ID_PROPOSITION` | FK | 🟢 | Double rattachement devis + contrat |
| — (absents) | `libelle`, `plafond_millimes`, `franchise_millimes` | **n'ont aucun équivalent legacy** | 🔴 | **Gap structurel** (mapping racine « document le plus risqué ») : (a) lire les libellés du référentiel sans persister, (b) les garder en DTO uniquement, ou (c) preuve DBA d'une autre table. **Recommandation provisoire : (a)+(b)** — rien n'est inventé en DDL (§3.1) |

### 2.5 `TarifMrh` / `TauxgarMrh` → TARIF_MRH / TAUXGAR_MRH

| Champ V4 | Colonne legacy | Badge | Note |
|---|---|---|---|
| `TarifMrh` (5 paramètres) | `PRIX_PIECE, MAJOR_INHAB, PRM_ASSH, PRM_SCOLAIRE, RED_APPARTEMENT` (L529–537) | 🟢 | Grille officielle = **1 ligne** ; seeds actuels = 2 lignes synthétiques (§3 PHASE 1) |
| `TauxgarMrh.codeGar` (String PK) | `CODE_GAR` VARCHAR2 PK, séquence de soutien `TAUXGARMRH` | 🟠 | **E10** : entité legacy Ba-ejb déclarait `@SequenceGenerator(TAUXGARMRH)` **sur la PK String** (preuve L20–24) ; V4 a retiré le @GeneratedValue. Fidélité legacy = le séquençement sur String n'a de sens qu'en Oracle → **D-MRH-7b** : conserver la forme V4 (PK littérale) en H2, documenter l'écart, arbitrer au script DBA |
| — (absents en V4) | `LIB_GAR, TYPE_GAR, PACK1..PACK5 (VARCHAR2 flags), TAUXGARPAC1..5` | 🟠 | **E5/D-MRH-7** : les seeds portent les flags `OUI`/`NON` alors que `findPackIndex` matche des **codes pack** ; la matrice 17×5 (85 valeurs) n'existe nulle part en source V4 principale. Posture retenue : **seeds = fixtures H2 étiquetées** (jamais officielles, §3.3), service non modifié, grille officielle absente → **BLOQUÉ PAR RÈGLE MÉTIER MANQUANTE**, 501 conservé |

---

## 3. Grille tarifaire et numérotation — statut des règles

| Poste | Règle legacy prouvée (PHASE 1 §1) | Règle V4 actuelle | Posture |
|---|---|---|---|
| Formule de prime | Familles par code garantie §1.4 (bâti+biens, Vol+majorInhab, forfaitaires AssH/AS/Pansol/ObjM/RCG/JP/SV) | `MrhTarifService` : capital×taux/100 ± paramètres (E7) | **D-MRH-3** : réimplémentation legacy **seulement avec la grille officielle** ; sinon 501 — BLOQUÉ PAR RÈGLE MÉTIER MANQUANTE |
| Taxe | `(primeNette+cost) × produit.TAUXBAS/100` | `0.14` durci (E6, ProduitContratService L67) | **D-MRH-5** : lire TAUXBAS d'abord ; 0.14 uniquement si la preuve legacy confirme que le produit MRH porte 0.14 — sinon écart documenté, pas d'invention |
| Frais dossier | — (COUT/Quittance legacy) | `120.00` durci (E6, L69) = constante MVP V3 | Documenter comme **fixe MVP**, non officialisé |
| NPROPOSITION | codeProduit + padding + ID_PROPOSITION | client-supplied (MrhService) / UUID-6 (générique) / A-Z0-9-6 (V3) | **D-MRH-8** : 3 conventions documentées, aucune « correction » sans preuve legacy |
| NADHESION | codeProduit + padding + ID_ADHESION | `"ADH-" + NPROPOSITION` (L205) | Idem D-MRH-8 |

---

## 4. D-MRH-1 — portage du « packCode MRH » (tranché provisoirement, à confirmer PHASE 3)

Fait legacy (PHASE 1 §2.2.1) : **aucune colonne legacy dédiée « pack MRH »** ; le pack n'est porté en legacy que par (i) les colonnes `PACK1..PACK5` de TAUXGAR_MRH et (ii) les codes pack en mémoire des classes Java (tauxgarpac1..5, §1.1).

Options (règle §3.1 : **pas d'invention de colonne**) :

1. **`ID_GARPACK NUMBER(1)`** de PROPOSITION/ADHESION — porte une valeur 1..5 lisible directement par `findPackIndex` (L128–135) sans modifier le service. **Recommandation provisoire** (colonne legacy existante, sémantique « pack de garantie » cohérente).
2. `TYPE_ABONNEMENT NUMBER(19)` — sémantique d'abonnement, pas de pack : à rejeter sauf preuve DBA.
3. Champ en mémoire seulement (DTO) — le matching service/seed reste cassé (E5) : à rejeter.
4. Nouvelle colonne H2-only — **interdite** (§3.1).

Décision provisoire : **option 1** — peupler `ID_GARPACK` avec le code pack (1..5) en H2, documenter comme interprétation H2, arbitrer définitivement au script DBA. Conséquence liée : la preuve de `derivePackCode` (E3) devra être purgée (D-MRH-6) **avant** toute utilisation d'`ID_GARPACK`, car le mapping actuel 1→ETU… contredit la preuve legacy (Étudiant→pac4, PNO→pac5, Sécurité→pac1, Sécurité+→pac2, Sérénité→pac3).

---

## 5. Orphan `tarif-mrh-test.sql` (E9) — plan D-MRH-10

- **Aucune suppression** (§6) ; fichier non référencé (grep 0 match), seul support de la matrice 17×6 pré-pivot.
- **Plan PHASE 3/5** : réécriture comme **fixture H2 étiquetée** au format legacy — `INSERT` sur TARIF_MRH (1 ligne) + TAUXGAR_MRH (17 lignes par code garantie × 5 valeurs pack, **valeurs fixture**, jamais officielles §3.3), au DDL legacy actuel (PK `CODE_GAR` littérale, pas de `pack_code`).
- En l'absence de grille officielle : la fixture sert **uniquement** à la couverture des tests (démontrer le chemin 200/501), présentée comme telle dans `MRH_TEST_REPORT.md`.

---

## 6. Statuts (vocabulaire §9 du prompt maître)

| Poste | Statut |
|---|---|
| Mapping PHASE 2 (ce document) | ✅ rédigé — **SPÉCIFICATION NON VALIDÉE** (pré-DBA) |
| Mappage tables/séquences des 4 entités MRH | 🟢 DIRECT (PROPOSITION/ADHESION/DETAIL_MRH/GARANTIE_MRH/TARIF_MRH/TAUXGAR_MRH, séquences legacy, zéro MAX+1) |
| Écarts de types (E2 : NUM_PROPOSITION, TYPE_ABONNEMENT, AREA, DUREE, dates) | 🟠 **tranché PHASE 3** : types V4 conservés (String/BigDecimal/Integer/LocalDateTime), DDL inchangé, conversion implicite H2 Oracle MODE ; preuves seeds : NUM_PROPOSITION et TYPE_ABONNEMENT numériques dans les seeds PROPOSITION/ADHESION, AREA/DUREE texte dans DETAIL_MRH ; arbitrage DBA au script de recette |
| `TAXES`/`PRIME_TTC` génériques (E12) | 🔴 **tranché PHASE 3** : BLOQUÉ PAR PREUVE LEGACY MANQUANTE — écart déclaré (D-MRH-4) ; COUT/TAXE/FRA_POLICE legacy ≠ TAXES/PRIME_TTC génériques (absentes de schema-legacy-h2.sql, mappées par l'entité générique Contrat uniquement) ; aucune colonne inventée (§3.1) |
| `ID_GARPACK` (D-MRH-1) | 🟠 **tranché PHASE 3** : option 1 retenue provisoirement — peuplée en H2 (seeds 1/2/3 data.sql L298–306), MrhDevis ne la mappe pas (pas de source 1..5 côté request, §3.3) ; interprétation H2 documentée, arbitrage DBA au script de recette ; précondition derivePackCode purgée (D-MRH-6 fait) |
| libellé/plafond/franchise garantie | 🔴 SANS ÉQUIVALENT — voie (a)+(b) provisoire, arbitrage DBA possible |
| Tarification détaillée 17×5 | **BLOQUÉ PAR RÈGLE MÉTIER MANQUANTE** (grille officielle absente) ; 501 conservé ; seeds = fixtures |
| Compatibilité Oracle | **NON VALIDÉE** (H2 ≠ Oracle, §3.2) |
| Prochaine étape | **PHASE 3 — backend** : purge V015 (D-MRH-6), troncature `ID_GARPACK` (D-MRH-1), trancher E2/E12, réécriture orphan (D-MRH-10) ; **sans** modifier le DDL ni inventer de grille |
