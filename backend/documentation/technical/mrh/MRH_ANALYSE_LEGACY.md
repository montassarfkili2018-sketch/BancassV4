# MRH — PHASE 1 : ANALYSE LEGACY (AUDIT)

- **Mission** : PROMPT MAÎTRE — Finalisation complète des modules BancassV4, module 2/8 (ordre : AVJ → **MRH** → AV → Hayya → Incendie → Grêle → TD → Agricole).
- **Date** : 2026-12-20. **Périmètre** : audit lecture seule du modèle legacy MRH, du schéma H2 legacy de V4, des seeds MRH, du code MRH V4 et des références V3. Aucune modification de code dans cette phase.
- **Méthode** : croisement 4 sources — (S1) arbre Java legacy `c:\bancass\bancass-main` (classes `com.star.Ba.mrh.*`), (S2) schéma H2 legacy V4 `backend/src/main/resources/schema-legacy-h2.sql`, (S3) seeds `backend/src/main/resources/data.sql`, (S4) code/tests MRH V4 + docs V3 (`BancassV3/documentation/technical/LOT_MRH_*.md`, `backend/modules/mrh/*.ts`), (S5) fact sheet d'audit read-only du 2026-12-20.
- **Sources principales** : `LOT_MRH_BUSINESS_RULES.md`, `LOT_MRH_BACKEND_AUDIT.md`, `LOT_MRH_FINAL_REPORT.md`, `LOT_MRH_DATABASE_MAPPING.md` (V3) ; fact sheet interne `MRH LEGACY-FIRST AUDIT — FACT SHEET (BancassV4, read-only)`.

---

## 1. Modèle métier legacy (source S1 : bancass-main)

### 1.1 Les 6 variantes (packs) MRH → colonnes `TAUXGARPAC*` de TAUXGAR_MRH

| Classe legacy (Ba-war …/mrh/pack/) | Variante | Colonne taux utilisée (preuve verbatim) |
|---|---|---|
| `MRHPack.java` | Pack base | `tauxgarpac1` (via `TarifMrh`, constructeur L167–186) |
| `MRHSecurite.java` | Sécurité | `getTauxgarpac1()` (L48) ; base TypeGar « B » → baseGar (L55–56) |
| `MRHSecuritePlus.java` | Sécurité+ | `getTauxgarpac2()` (L43) |
| `MRHSerenite.java` | Sérénité | `getTauxgarpac3()` (L53) |
| `MRHEtudiant.java` | Étudiant | `getTauxgarpac4()` (L40) |
| `MRHPNO.java` | PNO | `getTauxgarpac5()` (L45) |

> Le mapping variante→colonne est **preuve source, vérifié verbatim**. La matrice des garanties de base / optionnelles par pack est documentée dans `LOT_MRH_BUSINESS_RULES.md` §1 (V3) et dans les classes ci-dessus ; elle n'est pas reproduite ici (pas de re-transcription non vérifiée ligne à ligne).

### 1.2 Les 17 garanties (codes 1–17, matrice 17 × 5 taux)

Codes : 1 RC, 2 Incendie, 3 Vol, 4 Dégât des eaux, 5 Bris de glace, 6 DomElec, 7 EvenClim, 8 ObjVal, 9 Aide, 10 AssH, 11 Gemp, 12 RCG, 13 JP, 14 SV, 15 AS, 16 Pansol, 17 ObjM. Chaque garantie porte 5 taux par pack : `TAUXGARPAC1`…`TAUXGARPAC5` (85 valeurs officielles = 17 × 5).

### 1.3 TARIF_MRH — une seule ligne paramétrique

Colonnes legacy : `PRIX_PIECE`, `MAJOR_INHAB` (%), `PRM_ASSH`, `PRM_SCOLAIRE`, `RED_APPARTEMENT`. La grille officielle = 1 ligne TARIF_MRH + 85 valeurs TAUXGAR_MRH (prérequis actuariel, `LOT_MRH_FINAL_REPORT.md` §4).

### 1.4 Formules de prime par garantie (patterns verbatim legacy, `MRHEtuitive`/`MRHEtudiant.java` L101–133, `MRHPack.java` L188–206)

| Famille de codes | Formule legacy |
|---|---|
| 1, 2, 6, 7, 8, 9, 11 (bâti + biens) | `((prixPiece × nbrPiece) + furniturePrice) × tauxGarPack` |
| 3 — Vol (avec majoration d'habitation si rachat) | base ci-dessus `× ((100 + majorInhab) / 100)` si `majorInhab > 0` |
| 4, 5 (bâti seul) | `(prixPiece × nbrPiece) × tauxGarPack` |
| 10 — AssH | `+ prmAssh` (forfaitaire TARIF_MRH) |
| 15 — AS (scolaire) | `nbrChild × prmScolaire` |
| 16 — Pansol | `valsol × tauxGarPack` |
| 17 — ObjM | taux forfaitaire (tauxGarPack) |
| 12 RCG, 13 JP, 14 SV | forfaitaires |

Taxes et total (`MRHPack.java` L198–206) : `tax = (primeNette + cost) × (produit.getTauxbas() / 100)` ; `primeTotal = primeNette + cost + tax`. La taxe est donc **taux de produit legacy (TAUXBAS)**, pas une constante.

### 1.5 Chemins sources legacy (preuve)

- `bancass-main/Ba-war/src/main/java/com/star/Ba/mrh/pack/` : MRHEtudiant, MRHPNO, MRHPack, MRHSecurite, MRHSecuritePlus, MRHSerenite, OpGar
- `mrh/` : MRHParamsDAO ; `mrh/contrat/` : MRHClosed, MRHContract, MRHRenewable, TauxCom
- `bancass-main/Ba-ejb/src/main/java/com/star/Ba/model/TauxgarMrh.java` + `dao/TauxgarMrhDAO.java`

---

## 2. Schéma H2 legacy de V4 (source S2 : `schema-legacy-h2.sql`, 782 L)

### 2.1 Tables / séquences MRH

| Table | PK / séquence | Colonnes clés | Lignes DDL |
|---|---|---|---|
| PROPOSITION | `ID_PROPOSITION` (seq `ID_PROPOSITION`) | NPROPOSITION, CAPITAL, MT_PRIME, PRIMETOT, COUT, TAXE, FRA_POLICE, DUREE, N_POLICE, ID_CLIENT, ID_PACK, ID_DETAIL_MRH, ID_GARPACK NUMBER(1), TYPE_ABONNEMENT NUMBER(19) ; colonnes H2-only : RIB_BANCAIRE, DETAILS_JSON, AGENCE_ID, VERSION, MONTANT_ENCAISSE, SOCIETE_ID, MOTIF/DATE_ANNULATION | L289–348 |
| ADHESION | `ID_ADHESION` (seq `ID_ADHESION`) | NADHESION, NUM_PROPOSITION NUMBER(19), REF_CREDIT, NUM_DECISION, FGA, SITUATION_RISQUE, MT_PRIME, PRIMETOT, COUT, TAXE, FRA_POLICE, IMPR ; H2-only : FRAIS_DOSSIER, SOUSCRIPTEUR_*. **Pas de colonnes TAXES ni PRIME_TTC en legacy** | L351–421 |
| ASSURE | `ID_ADHERENT` (seq `ID_ADHERENT`) | MAT001/… | L447–474 |
| DETAIL_MRH | `ID_DETAIL_MRH` (seq `DETAILMRH`) | AREA **VARCHAR2(4000)**, FURNITUREPRICE NUMBER(19,4), NBRPIECELESS, NBRPIECEMORE, TYPE_CONTRAT, DUREE **VARCHAR2(4000)**, VALEUR_SOLAIRE, VALEUR_MULTIMEDIA, RACH_IN, RESIDENCE, ID_RISK_MRH, ID_QUALITE | L477–494 |
| GARANTIE_MRH | `ID_GARMRH` (seq `GARANTIEMRH`) | COD_GAR, PRM_GAR, ID_ADHESION, ID_PROPOSITION | L497–506 |
| TAUXGAR_MRH | `CODE_GAR VARCHAR2 PK` (seq « de soutien » `TAUXGARMRH`) | LIB_GAR, TYPE_GAR, PACK1..PACK5 VARCHAR2, TAUXGARPAC1..5 NUMBER(19,4) | L511–526 |
| TARIF_MRH | `ID_TARIF_MRH` (seq `TARIF_MRH`) | MAJOR_INHAB, PRIX_PIECE, PRM_ASSH, PRM_SCOLAIRE, RED_APPARTEMENT | L529–537 |

FK : `FK_PROP_DETAIL`, `FK_ADH_DETAIL` (L665–668) ; `FK_GAR_ADHESION`, `FK_GAR_PROPOSITION`.

### 2.2 Anomalies / gaps DDL (à connaître avant PHASE 2)

1. **Pas de colonne `pack_code` en legacy** (mention L37–45 du schéma) : la table `PACK` existe de façon générique (`ID_PACK`, seq `PACK`) + `ID_GARPACK NUMBER(1)` sur PROPOSITION/ADHESION, mais aucun champ dédié « pack MRH » ; le pack MRH n'est porté par l'legacy que via les **colonnes PACK1..PACK5 de TAUXGAR_MRH** et le code pack en mémoire des classes Java. Toute persistance d'un « packCode MRH » est une **décision à prendre (D-MRH-1)**, pas un fait legacy.
2. **GARANTIE_MRH minimaliste** (L47–51 du schéma, verbatim) : « ne porte en legacy que COD_GAR + PRM_GAR : les champs du V4 pré-pivot libelle / plafond_millimes / franchise_millimes n'ont PAS d'équivalent legacy. » → les libellés/plafonds de garanties ne peuvent **pas** être persistés en GARANTIE_MRH (règle §3.1 : pas d'invention de colonnes).
3. **Incohérence legacy TAUXGAR_MRH** : l'entité legacy Ba-ejb utilise `@SequenceGenerator(sequenceName="TAUXGARMRH")` **sur une colonne String** `CODE_GAR` (preuve L20–24 de `TauxgarMrh.java`) alors que le DDL H2 legacy déclare `CODE_GAR VARCHAR2 PRIMARY KEY` avec séquence de « soutien » numérique. À reproduire fidèlement ou à arbitrer (D-MRH-7) — **pas à « corriger »**.
4. `TAXES` / `PRIME_TTC` n'existent **que** dans `schema-oracle-h2.sql` (générique, L128/L157), pas dans `schema-legacy-h2.sql` : l'entité générique `Contrat.java` (TAXES L66, PRIME_TTC L72) ne correspond **pas** au schéma legacy — incompatibilité à trancher (D-MRH-4).

---

## 3. Seeds MRH de V4 (source S3 : `data.sql`)

Section MRH (en-tête L254–257 verbatim : « MrhDevis → PROPOSITION, MrhContrat → ADHESION, MrhGarantie → GARANTIE_MRH, MrhDetail → DETAIL_MRH ») :

| Table | Lignes | Contenu |
|---|---|---|
| TARIF_MRH | L259–264 (2 lignes) | (0.10, 5.0, 25.0, 10.0, 0.05) et (0.15, 7.0, 35.0, 15.0, 0.08) |
| TAUXGAR_MRH | L266–280 (5 lignes) | codes **INC / DEG / VOL / BRG / RCV** uniquement ; colonnes PACK1..PACK5 = flags `OUI`/`NON` ; taux 0.0008–0.0040 |
| DETAIL_MRH | L282–296 (3 lignes) | 80/120/60 APPARTEMENT-MAISON, durations 6–12 mois |
| PROPOSITION | L298–306 (3) | PROP-MRH-001..003 (VALIDEE/EN_ATTENTE, packs « Confort/Sérénité/Intégral ») |
| ADHESION | L308–316 (3) | POL-MRH-001..003 (ACTIF/EN_ATTENTE, FRAIS_DOSSIER 1500.00) |
| ASSURE | L318–323 (2) | MAT001, MAT002 |
| GARANTIE_MRH | L325–345 (7) | MRH-001→INC+RCV ; MRH-002→INC+DEG+RCV ; MRH-003→VOL+BRG |

Section 5 (L555–677) : PROP-TEST-001..003, POL-TEST-001..003, ASSURE test MAT-T01..03, 6 lignes GARANTIE_MRH de test (L648–677).

**Constat grille** : les seeds actuels sont **synthétiques** (5 codes de garanties, flags OUI/NON, taux arrondis) — **fixtures H2** au sens de §3.3 : ils ne constituent **pas** la grille officielle (1 ligne TARIF_MRH + 85 valeurs TAUXGAR_MRH sur 17 codes). La **colonne de taux n'est pas exploitable par le service** (voir E5) : toute tarification MRH par pack détaillée est donc **BLOQUÉE PAR RÈGLE MÉTIER MANQUANTE** (§9 du prompt maître).

---

## 4. Code MRH V4 — classification Legacy-First

### 4.1 Entités (`backend/src/main/java/com/bancassurance/v3/entity/`)

| Entité | @Table | Séquence | Classification |
|---|---|---|---|
| MrhDevis | PROPOSITION | `ID_PROPOSITION` | ✅ table legacy ; FLAG : TYPE_ABONNEMENT String vs legacy NUMBER(19) |
| MrhContrat | ADHESION | `ID_ADHESION` | ✅ table legacy ; FLAG : NUM_PROPOSITION String vs NUMBER(19) |
| MrhGarantie | GARANTIE_MRH | `GARANTIEMRH` | ✅ conforme |
| MrhDetail | DETAIL_MRH | `DETAILMRH` | ✅ table legacy ; FLAG : AREA BigDecimal vs VARCHAR2, DUREE Integer vs VARCHAR2 |
| MrhProposition | PROPOSITION | `ID_PROPOSITION` (gén. `SEQ_PROPOSITION`) | ⚠️ DOUBLE MAPPING PROPOSITION + nom de générateur non legacy |
| Devis (générique) | PROPOSITION | `ID_PROPOSITION` (gén. `seq_proposition`) | ⚠️ TROISIÈME mapping PROPOSITION ; statut BROUILLON/VALIDE/TRANSFORME/EXPIRE (comment L61) |
| Contrat (générique) | ADHESION | `ID_ADHESION` (gén. `seq_adhesion`) | ⚠️ colonnes TAXES/PRIME_TTC **absentes du schéma legacy** ; double mapping N_POLICE (L24–28) |
| TarifMrh | TARIF_MRH | `ID_TARIF_MRH` | ✅ conforme |
| TauxgarMrh | TAUXGAR_MRH | PK `CODE_GAR`, **sans** @GeneratedValue | ✅ table legacy ; diverge de l'entité legacy (qui utilisait la séquence TAUXGARMRH sur le String) — voir 2.2.3 |

Aucun `MAX+1` : tous les générateurs en séquence, `allocationSize=1` (règle §3.1 respectée côté séquences).

### 4.2 Services

**`MrhTarifService` (155 L) — DB-driven, garde 501** : lit `TARIF_MRH` (première ligne par id) + `TAUXGAR_MRH` (findAll) ; grille absente → `MrhTarifNonDisponibleException` (501, « Aucune grille tarifaire MRH (TARIF_MRH) trouvée en base legacy »). Aucune constante 0.001/0.002/0.14/120 dans ce service — bon. **MAIS** :
- **E4** : le javadoc L32–33 invoque « les 6 valeurs **V015** (ETU, PNO, PAC, SEC, SEP, SER) » ; « V015 » n'apparaît **nulle part** dans le schéma legacy (« Aucun paquet V013–V016 », L24 du schéma) → pack codes inventés, à purger (D-MRH-6).
- **E7** : formule `capital × taux/100 (+PRM_ASSH +PRM_SCOLAIRE −RED_APPARTEMENT%)` ≠ formule legacy `((prixPiece × nbrPiece) + furniturePrice) × tauxGarPack` (§1.4). Non conforme legacy (TODO D-07 reconnu dans le service).
- **E5** : `findPackIndex` (L128–135) compare les **codes pack** aux colonnes PACK1..5 ; les seeds mettent des flags `OUI`/`NON` → **le service ne matchera jamais les lignes seedées**. Incompatibilité code/seed (D-MRH-2/D-MRH-7).

**`MrhService` (313 L)** : NPROPOSITION/NADHESION **fournis par le client** (pas de génération, pas de `DEV-/POL-`), défaut ETAT `BROUILLON` (L91/L165), 409 `MrhDevisDejaConvertiException` (L201), 404 `MrhDevisNotFoundException` (L267), `NADHESION = "ADH-" + NPROPOSITION` (L205).
- **E3** : `derivePackCode` (L300–312, verbatim « Mapping provisoire en attendant la table PACK legacy ») mappe 1→ETU, 2→PNO, 3→PAC, 4→SEC, 5→SEP, 6→SER — **contredit la preuve legacy** (Étudiant→pac4, PNO→pac5, Sécurité→pac1, Sécurité+→pac2, Sérénité→pac3, §1.1). À corriger ou à supprimer (D-MRH-1).

**`ProduitContratService` (chemin générique `/api/v1/produits/mrh`, 179 L)** :
- **E6** : `tauxTaxe` MRH = **`0.14` durci L67**, frais = **`120.00` durci L69** (doublés dans `ContratService` L37/L40) — ces valeurs sont les constantes du **MVP V3** (validées équipe métier pour le MVP, `LOT_MRH_BUSINESS_RULES.md` §4), **pas** les règles legacy (taux legacy = `produit.TAUXBAS`, §1.4). Deux règles de taxe coexistent ; à trancher (D-MRH-5).
- Numéros : `DEV-MRH-YYYY-XXXXXX` / `POL-MRH-…` via **UUID 6 caractères** (L78/L117) vs V3 : 6 caractères aléatoires `A–Z0–9` (prime.ts L49–57) vs legacy Java : **pas de format DEV-/POL-** (grep `DEV-MRH|POL-MRH` dans bancass-main → aucun match). Le format DEV-/POL-MRH est une convention V3 (D-MRH-8).
- Cycle : statut `VALIDE` (L90) → `TRANSFORME` (L113), contrat `EN_ATTENTE_PAIEMENT` (L135), garde double-transformation 409 (L109–111), audit `TRANSFORMATION_DEVIS` (L142–147).

### 4.3 Contrôleurs (2 coexistants, tous les deux enregistrés, **aucun** `@Deprecated`)

| Contrôleur | Chemin | Mécanique |
|---|---|---|
| `MrhController` (26 L) | `GET /api/v1/mrh/propositions` | repository direct, RBAC `CONSULTATION_CONTRATS` |
| `MrhV1Controller` (71 L) | `POST /devis`, `POST /devis/{id}/contrat`, `GET /devis` (page 1-based) sur `/api/v1/produits/mrh` | `ProduitContratService` générique ; RBAC `SOUSCRIPTION_CREATE` / `CONSULTATION_CONTRATS` ; javadoc « Republie le legacy /api/produits/mrh » |

**E11** : double surface d'API, chemins et mécaniques différents (règle de la mission : **ne pas supprimer les contrôleurs dépréciés/coexistants** → cohabitation documentée, pas de suppression ; à trancher D-MRH-9).

### 4.4 Répertoires : 100 % JPQL/queries dérivées, **aucun** SQL natif, **aucun** JdbcTemplate dans les 7 repositories MRH.

### 4.5 Tests (V4)

- `MrhServiceTest` : 3 tests (devis DEV-MRH, grille absente → 501, grille présente → 100.000 ; **aucune** assertion 0.001/0.002/0.14/120).
- `MrhPropositionsSecurityTest` : 3 tests (401/403/200 sur GET propositions).
- `MrhV1ControllerTest` : 4 tests (401, 201 devis, 201 souscription, pagination page=1).
- **E9 — ORPHAN** : `src/test/resources/data/tarif-mrh-test.sql` (structure **pré-pivot**, incompatible avec le DDL legacy : colonne `pack_code`, codes numériques 1–17, colonne `taux` unique, `coef_etudiant`/`coef_non_occupant`, bornes min/max, 6 variantes + « 17 garanties × 6 packs = 102 lignes (valeurs TEST à 0.001) ») ; **aucune référence** dans `src/test` (grep → 0 match) ; c'est le **seul** endroit où la matrice 17×6 existe en V4. **Règle §6 : non-suppression** → à réécrire au format legacy ou à garder fixture isolée (D-MRH-10).

---

## 5. Référence V3 (Node/SQLite, `BancassV3/backend/modules/mrh/`) — à titre de comparaison uniquement

- Formule MVP globale (prime.ts L6–9, constantes L12–15, **vérifiées source** ) : `primeNette = round3((valeurBatie × 0.001 + valeurBiens × 0.002) × (duree/12))`, `taxes = round3(primeNette × 0.14)`, `primeTTC = round3(primeNette + taxes + 120)` ; `MRH_TAUX_BATIE=0.001, MRH_TAUX_BIENS=0.002, MRH_TAUX_TAXE=0.14, MRH_FRAIS_DOSSIER=120`.
- Numérotation : `DEV-MRH-YYYY-XXXXXX` / `POL-MRH-…`, 6 caractères `[A-Z0-9]` aléatoires (prime.ts L49–57).
- Cycle : devis `VALIDE` → contrat `EN_ATTENTE_PAIEMENT` (encaissé 0), 409 double transformation, 404 inconnu ; transactions `BEGIN IMMEDIATE`.
- Tables SQLite (schéma dev, **non legacy**) : `devis_mrh`, `contrats_mrh`, `mrh_garanties` (libelle/plafond_millimes/franchise_millimes — **sans équivalent legacy GARANTIE_MRH**, §2.2.2), `tarif_mrh`, `tauxgar_mrh` (pack_code + taux unique par ligne).
- 8 gaps connus V3 (`LOT_MRH_BACKEND_AUDIT.md`) : pas de packCode dans les routes, pas d'options, pas de bornes capital min/max, pas de createGaranties, pas de PUT/DELETE/garanties ; risque « données officielles non fournies → Phase 2 détaillée différée ».

---

## 6. Écarts & incohérences constatés (E1–E13)

| # | Écart | Gravité | Preuve |
|---|---|---|---|
| E1 | **Triple mapping PROPOSITION** (MrhDevis / MrhProposition / Devis générique) et double mapping ADHESION (MrhContrat / Contrat générique), générateurs `SEQ_PROPOSITION`/`adh_seq_mrh_contrat` inventés | 🔴 | §4.1 |
| E2 | Mismatches de types vs DDL legacy : NUM_PROPOSITION (String/NUMBER), AREA (BigDecimal/VARCHAR2), DUREE (Integer/VARCHAR2), TYPE_ABONNEMENT (String/NUMBER), précision MT_PRIME (19,3/19,4) | 🟠 | §4.1 |
| E3 | `derivePackCode` contredit le mapping variante→tauxgarpacN prouvé legacy | 🔴 | §4.2 |
| E4 | Pack codes « V015 » (ETU/PNO/PAC/SEC/SEP/SER) sans support en schéma legacy (« Aucun paquet V013–V016 ») | 🔴 | §4.2, schéma L24 |
| E5 | Seeds TAUXGAR_MRH (flags OUI/NON) incompatibles avec le matching par code pack du service → le service ne matche jamais les seeds | 🔴 | data.sql L266–280, MrhTarifService L128–135 |
| E6 | Taux 0.14 / frais 120.00 durcis (chemin générique) = constantes V3 MVP, pas la règle legacy (produit.TAUXBAS) | 🟠 | ProduitContratService L67/L69 |
| E7 | Formule de prime V4 (capital×taux/100 ± paramètres) ≠ formule legacy par-garantie (§1.4) ; le MVP V3 n'est aligné ni sur l'un ni sur l'autre | 🔴 | MrhTarifService L83–121 vs MRHEtudiant L101–133 |
| E8 | Numérotation : UUID-6 (V4 générique) vs aléatoire A-Z0-9 (V3) vs aucun DEV-/POL- en legacy Java | 🟡 | ProduitContratService L78/L117, prime.ts L49–57 |
| E9 | Orphan `tarif-mrh-test.sql` pré-pivot, seul support de la matrice 17×6, non référencé | 🟠 | §4.5 |
| E10 | TauxgarMrh V4 sans @GeneratedValue vs entité legacy (séquence TAUXGARMRH sur String) | 🟡 | §4.1, §2.2.3 |
| E11 | 2 contrôleurs MRH coexistants, non dépréciés, surfaces différentes | 🟡 | §4.3 |
| E12 | Contrat générique mappe TAXES/PRIME_TTC absentes du schéma legacy (présentes seulement en schema-oracle-h2.sql) | 🔴 | §2.2.4 |
| E13 | 17 garanties × 5 packs absentes du main V4 (seuls 5 codes seedés INC/DEG/VOL/BRG/RCV) ; libelle/plafond/franchise sans équivalent legacy | 🔴 (blocage) | §3, §4.2 |

---

## 7. Décisions à trancher (D-MRH-1 → D-MRH-10)

| # | Décision | Options | Recommandation provisoire (PHASE 2+) |
|---|---|---|---|
| D-MRH-1 | Où persiste le « packCode MRH » (absence de colonne legacy, §2.2.1) | réutiliser `ID_GARPACK`/`TYPE_ABONNEMENT` vs colonne H2-only vs champ en mémoire seulement | Trancher en PHASE 2 avec la preuve PACK legacy ; **pas d'invention de colonne** (§3.1) |
| D-MRH-2 | Grille officielle absente : quelle posture tarifaire ? | (a) 501 gardé (MrhTarifService) ; (b) formule MVP V3 documentée comme telle ; (c) fixtures H2 17×5 étiquetées | (a) par défaut ; (b) seulement si l'équipe confirme le périmètre MVP ; **jamais présenté comme officiel** (§3.3) |
| D-MRH-3 | Formulaire prime « legacy-faithful » vs « service actuel » | réimplémenter §1.4 vs garder le calcul paramétrique actuel | Ne changer le calcul qu'avec la grille officielle (sinon 501) — sinon **BLOQUÉ PAR RÈGLE MÉTIER MANQUANTE** |
| D-MRH-4 | Mappage générique (Devis/Contrat + TAXES/PRIME_TTC) vs schéma legacy | aligner les colonnes sur legacy (TAXE/COUT/FRA_POLICE/PRIMETOT) ou déclarer l'écart H2-only | Déclarer l'écart dans `_SCHEMA_MAPPING.md` ; aligner si PHASE 3 l'exige |
| D-MRH-5 | Taux de taxe : `produit.TAUXBAS` (legacy) vs 0.14 (V3) vs lecture d'une grille | | Legacy d'abord : lire TAUXBAS du produit ; 0.14 seulement s'il est confirmé que le produit MRH legacy porte 0.14 — **preuve requise, sinon 501/écart documenté** |
| D-MRH-6 | Purger « V015 » (javadoc MrhTarifService + derivePackCode) | réaligner sur le mapping §1.1 prouvé, retirer le terme V015 | Réaligner (preuve legacy directe) |
| D-MRH-7 | Incompatibilité seed OUI/NON ↔ matching code pack | soit seeds pack-code (non-officiels, fixtures), soit service tolérant aux flags | Fixtures étiquetées + service non modifié sans grille ; documenté |
| D-MRH-8 | Numérotation DEV-/POL-MRH | convention V3 (aléatoire 6) vs client-supplied (MrhService) vs UUID (générique) | Documenter les 3 ; ne pas « corriger » sans preuve legacy (absente) |
| D-MRH-9 | Cohabitation 2 contrôleurs | les conserver (règle du lot : ne pas supprimer), déprécier par javadoc seulement si démontré | Conserver ; documenter dans l'implémentation report |
| D-MRH-10 | Orphan `tarif-mrh-test.sql` | réécrire au DDL legacy (1 ligne TARIF + 85 lignes TAUXGAR, codes 1–17 en lettres, fixtures) ou garder isolé | Réécriture fixture en PHASE 3 ; **pas de suppression** (§6) |

---

## 8. Statuts (vocabulaire §9 du prompt maître)

| Poste | Statut |
|---|---|
| Audit legacy (PHASE 1) | ✅ TERMINÉ (ce document) |
| Tarification MRH par pack détaillée (17×5) | **BLOQUÉ PAR RÈGLE MÉTIER MANQUANTE** (grille officielle absente : 1 ligne TARIF_MRH + 85 valeurs TAUXGAR_MRH ; seeds = fixtures H2) |
| Garde 501 grille absente | ✅ présente (MrhTarifService), à conserver |
| Compatibilité Oracle | **NON VALIDÉE** (H2 ≠ Oracle, §3.2) |
| V4 MRH Legacy-First | **PARTIELLEMENT IMPLÉMENTÉ** — tables/séquences conformes ; écarts E1/E3/E4/E5/E7/E12 à trancher en PHASE 2–3 |
| Module MRH | **NON déclaré terminé** |

## 9. Prochaine étape (PHASE 2)

`mrh/MRH_SCHEMA_MAPPING.md` — mapping maison-style (🟢🟠🔴⚪) entités→tables legacy en s'appuyant sur les 4 mappings existants racine `documentation/technical/` (`MAPPING_MRH_DEVIS_PROPOSITION.md`, `MAPPING_MRH_CONTRAT_ADHESION.md`, `MAPPING_MRH_DETAIL_DETAIL_MRH.md`, `MAPPING_MRH_GARANTIE_GARANTIE_MRH.md`, + `PROMPT_REFACTOR_MRH_LEGACY_FIRST.md`) et en y adjoignant les décisions D-MRH-1/4/7/10 issues de ce document. Les mappings AV (2) existent déjà et restent hors périmètre MRH.
