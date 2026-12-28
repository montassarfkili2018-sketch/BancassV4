# Rapport de mise à jour du suivi — GLOBAL-04-03

**Mission** : GLOBAL-04-03 — Consolidation métier, arbitrage et priorisation de la migration — modules **Contrats, Quittances, Encaissements**.
**Périmètre** : `C:\bancass\BancassV4`. Mission en **lecture seule** : **aucun fichier source (Angular / Java / SQL / config) modifié**, aucune exécution de tests, aucune base de données touchée. Seuls les fichiers du dossier `Suivi projet` (tableau de bord) et la documentation `documentation/technical/global-migration/GLOBAL-04-03/` sont créés.
**Date** : 2026-12-27.
**Règle d'or** : aucun statut, compteur, date, verdict ou pourcentage n'est inventé ; les risques confirmés côté Legacy (R-01 NPE VL, R-05 EDI, R-06 Jasper, R-07 SOAP) ne sont **pas** attribués automatiquement à V4 ; les compteurs historiques (169/169, 87/87, 266/266, 273/273, 101/101, 162/162) sont conservés tels quels, au statut RAPPORTÉ uniquement, et ne sont pas réutilisés comme preuve d'une exécution de cette mission ; le calendrier de la mission GLOBAL-03 (Agricole) est inchangé.

---

## 1. Objet de la mise à jour

Publication des résultats de la consolidation GLOBAL-04-03 (consolidation des constats de la mission GLOBAL-04-02 : registre des gaps, registre des risques, registre des décisions, cartographie des dépendances, matrice de validation, arbitrage des priorités, feuille de route, synthèse direction métier, rapport final), et synchronisation minimale du tableau de bord de suivi :

1. publication du présent rapport de mise à jour,
2. ajout d'une entrée `historique` dans `project-data.js` (seule modification du tableau de bord),
3. pointage des 9 livrables documentaires situés dans `documentation/technical/global-migration/GLOBAL-04-03/`.

## 2. Constats de la consolidation (tracés sur les 9 livrables)

### 2.1 Verdict

**GLOBAL-04-03 : CONSOLIDATION MÉTIER ET ARBITRAGE COMPLET — MIGRATION À SÉCURISER.**

Les constats de l'audit comparatif GLOBAL-04-02 sont consolidés en registres exploitables (gaps P-1…P-6 / G-07…G-12, risques R-01…R-16, décisions D-01…D-15). Le verdict de synthèse : la migration est **partiellement** sécurisable. Trois axes de vigilance dominent :

- **risque financier** : absence de contrôle overpayment sur les encaissements (gap P-6 / risque R-03), décision G04_03-D-06 ;
- **intégrité de données** : table QUITTANCES absente du schéma H2 partagé et non validée Oracle physique (gap P-1 / risque R-12), décision G04_03-D-10 ;
- **parcours client** : endpoints de souscription mock-only dans le frontend, aucun endpoint backend correspondant (gap G-07 / risque R-10), décision G04_03-D-15 ; asymétrie d'audit sur les deux chemins de création de contrat (gap G-08).

15 décisions métier (G04_03-D-01…D-15) restent **en attente d'arbitrage utilisateur** — la mission ne décide pas à la place du métier : les cases d'arbitrage des registres sont laissées vides.

### 2.2 Chiffres clés (issus des livrables, non réexécutés)

| Élément | Constat | Source livrable |
|---|---|---|
| Gaps | P-1…P-6 (persistance / données / parcours) + G-07…G-12 (endpoints, audit, infrastructure bancaire, seed, restitution, UI quittance) | REGISTRE GAPS CONSOLIDÉ |
| Risques | 16 risques R-01…R-16 consolidés, réorganisés en 3 groupes d'origine (confirmés V4 / confirmés Legacy non attribués V4 / validation & méthodologie) | REGISTRE RISQUES CONSOLIDÉ |
| Décisions | 15 décisions G04_03-D-01…D-15 avec options A/B, cases d'arbitrage vides, ordre de dépendances proposé D-06 → D-07 → D-12 → D-09 → D-10 | REGISTRE DÉCISIONS |
| Dépendances | Graph D→gap→risque par composant (EncaissementsService, ContratService, QuittanceRepository, SecurityConfiguration, contrat.service.ts, finance.component.ts, dashboard.component.ts) | CARTOGRAPHIE DÉPENDANCES |
| Validation | Matrice Legacy↔V4 par endpoint (quittance absente P-1, renonciation absente G-11, souscription mock G-07) ; couverture tests : aucun test Quittance, `ContratV1ControllerTest` happy-path seulement, statut d'exemple « EN_COURS » non produit par V4 ; **validation incomplète** | MATRICE VALIDATION |
| Priorités | 3 niveaux de priorisation (Niveau 1 : G04_03-D-06, G04_03-D-10, P-2, G-10 ; Niveau 2 : G-07, D-01, G-08, D-09 ; Niveau 3 : D-14, D-02/03/04, D-11/12) ; stratégie de déploiement progressive / shadow ; **aucune migration Oracle physique tant que D-10 et P-1 ne sont pas résolus** | ARBITRAGE PRIORITÉS |
| Feuille de route | Jalons M-01…M-04 relatifs (« T0 + N semaines », aucune date absolue inventée) ; phases A/B/C ; D-10 identifié comme goulot principal | FEUILLE DE ROUTE |
| Direction métier | Synthèse : MIGRATION PARTIELLE, 3 points de vigilance, 15 décisions en attente, UAT envisageable sur « Consultation » sous réserves d'ajustements critiques sur « Écriture financière » | SYNTHÈSE DIR. MÉTIER |
| Rapport final | 9 livrables produits, contrôles de clôture (lecture seule respectée, risques Legacy non auto-attribués, compteurs RAPPORTÉ seulement, cases vides, calendrier GLOBAL-03 préservé) | RAPPORT FINAL |

> Préfixe `G04_03-` utilisé pour les identifiants de consolidation afin d'éviter toute collision avec les numérotations du registre global (anomalies D-01…D-13, risques R-01…R-03 du dashboard existant) et avec le préfixe `G04_02-` de la mission d'audit.
>
> Deux incohérences du document `G04_02_PRIORISATION_MIGRATION.md` (inversion R-10/R-11 ; étiquette « VÉRIFIÉ » erronée pour R-15) sont **signalées, non corrigées**, dans `G04_03_REGISTRE_RISQUES_CONSOLIDE.md` §2 ; le registre des risques consolidé fait foi pour les étiquettes.

### 2.3 Absences / limites constatées en V4 (sans transformation en validation)

- **QUITTANCES** : table présente uniquement dans `schema-oracle-h2.sql` (gap P-1) ; non validée Oracle physique ; **aucun test** de classe `*Quittance*`.
- **Endpoints mock-only** : `POST /api/v1/contrats/souscription` et `/projet` existent uniquement dans le frontend `contrat.service.ts` (gap G-07).
- **Rénunciation** : blocs « GAP — endpoint does not exist in backend » commentés et mockés dans `finance.component.ts` (gap G-11).
- **Contrôle overpayment** : absent du service d'encaissement (gap P-6 / risque R-03).
- **Infrastructure bancaire** : absente en V4 (gap G-09 ; décisions D-02/D-03/D-04, aucun contrat d'API bancaire inventé).
- **Incohérence seed ↔ service** : `data.sql` utilise des valeurs (`TYPE_OPERATION='PRIME'`, `MODE_PAIEMENT='CARTE'`, `STATUT='VALIDEE'`, `NUMERO_QUITTANCE='QUIT-2026-…'`) incohérentes avec les regex du service Java (gap G-10).
- **Audit asymétrique** : l'annulation de contrat n'écrit aucun audit, tandis que la transformation devis→contrat écrit `TRANSFORMATION_DEVIS` (gap G-08).

### 2.4 Ce que la consolidation ne fait PAS

- Ne **marque pas** Contrats / Quittances / Encaissements comme validés.
- Ne décide **pas** à la place du métier : les 15 cases d'arbitrage (G04_03-D-01…D-15) sont **vides** dans les livrables.
- Ne modifie **aucun pourcentage d'avancement** module (`modules[]` inchangé).
- Ne modifie **aucun compteur de tests** (frontend 101/101, backend 273/273 conservés ; 169/169, 87/87, 266/266, 162/162 restent des faits historiques, au statut RAPPORTÉ).
- Ne présente **pas** le MOCK comme REAL, ni H2 `MODE=Oracle` comme une validation Oracle physique.
- Ne projette **pas** les risques confirmés côté Legacy (R-01 NPE VL, R-05 EDI, R-06 Jasper, R-07 SOAP) sur V4.
- Ne modifie **pas** les anomalies/risques du dashboard global.
- Ne modifie **pas** le calendrier de la mission GLOBAL-03 (Agricole).

## 3. Manifeste des fichiers modifiés (Suivi projet uniquement)

| Fichier | Changement | Justification (constat vérifié) |
|---|---|---|
| `RAPPORT_MAJ_GLOBAL-04-03.md` | **Créé** (ce rapport) | Livrable de mise à jour du suivi GLOBAL-04-03 |
| `assets/js/project-data.js` | Ajout d'**une seule** entrée `historique` datée 2026-12-27 (GLOBAL-04-03, verdict, 9 livrables, 15 décisions en attente, absence d'implémentation, sans incidence sur compteurs/pourcentages) | Seule donnée vivante du dashboard concernée par la mission ; `modules[]`, `tests[]`, `anomalies[]`, `risques[]`, `planAction[]` volontairement inchangés |
| `index.html` | **Inchangé** (note de MAJ et compteurs conservés à l'état GLOBAL-02-R4) | Aucune donnée du tableau de bord n'est modifiée par cette mission ; les pages de suivi lisent `project-data.js` et reflètent l'entrée d'historique sans modification de leur structure |

`node --check project-data.js` : exécuté après modification (contrôle de validité syntaxique, **résultat : aucune erreur**).

## 4. Livrables documentaires GLOBAL-04-03 (pointés, créés dans `documentation/technical/global-migration/GLOBAL-04-03/`)

- `G04_03_REGISTRE_GAPS_CONSOLIDE.md` — Registre consolidé des gaps P-1…P-6 et G-07…G-12 avec matrice de sources (G04_01/G04_02).
- `G04_03_REGISTRE_RISQUES_CONSOLIDE.md` — 16 risques R-01…R-16 en 3 groupes d'origine, matrice sévérité×probabilité, incohérences G04_02 signalées.
- `G04_03_REGISTRE_DECISIONS_CONSOLIDE.md` — 15 décisions G04_03-D-01…D-15 avec options, dépendances et cases d'arbitrage vides.
- `G04_03_CARTOGRAPHIE_DEPENDANCES.md` — Graph de dépendances D→gap→risque et matrices d'impact backend/frontend/flux externes.
- `G04_03_MATRICE_VALIDATION.md` — Matrice de correspondance Legacy↔V4 par endpoint et couverture tests ; verdict : validation incomplète.
- `G04_03_ARBITRAGE_PRIORITES.md` — 3 piliers, 3 niveaux de priorisation, stratégie de déploiement, recommandation Oracle physique différé.
- `G04_03_FEUILLE_DE_ROUTE_MIGRATION.md` — Jalons M-01…M-04 relatifs, phases A/B/C, facteurs clés de succès.
- `G04_03_SYNTHESE_DIR_MET_CONSOLIDE.md` — Synthèse direction métier : verdict MIGRATION PARTIELLE, 3 points de vigilance, recommandations.
- `G04_03_RAPPORT_FINAL_CONSOLIDATION.md` — Verdict final, état des 9 livrables, contrôles de clôture.

## 5. Contrôles finaux appliqués

- **Risques Legacy non auto-attribués à V4** : R-01 (NPE VL), R-05 (EDI), R-06 (Jasper), R-07 (SOAP) conservés au statut « confirmés Legacy », groupe B du registre consolidé ; aucune projection automatique sur V4.
- **Compteurs historiques préservés** : 169/169 (AVJ), 87/87 (frontend historique), 266/266 (INC), 162/162 (MRH), 273/273 (backend lot HAYYA-02), 101/101 (frontend 2026-12-25) non réécrits, au statut RAPPORTÉ ; aucune exécution nouvelle invoquée.
- **Calendrier GLOBAL-03 Agricole** : inchangé (Option A grilles tarifaires officielles reste NON démarrée, en attente grilles + autorisation explicite).
- **Cases d'arbitrage vides** : aucune décision G04_03-D-xx préremplie (la mission ne décide pas à la place du métier).
- **H2 ≠ Oracle** : aucune mention ne présente H2 `MODE=Oracle` comme une validation Oracle physique ; MOCK jamais présenté comme REAL.
- **Aucune implémentation engagée** : aucun code, aucune donnée, aucun commit.

## 6. Décision utilisateur en attente

La consolidation est livrée ; **la décision utilisateur reste ouverte** sur les 15 décisions G04_03-D-01…D-15 (cf. `G04_03_REGISTRE_DECISIONS_CONSOLIDE.md`) et sur le plan de priorisation recommandé (cf. `G04_03_ARBITRAGE_PRIORITES.md` : Niveau 1 = D-06 contrôle overpayment, D-10 schéma QUITTANCES, P-2, G-10 ; aucune migration Oracle physique avant résolution de D-10 + P-1). **Aucune implémentation ne sera engagée avant une décision explicite de l'utilisateur.**

---

**GLOBAL-04-03 TERMINÉ — CONSOLIDATION MÉTIER / ARBITRAGE / PRIORISATION CONTRATS, QUITTANCES, ENCAISSEMENTS — AUCUNE IMPLÉMENTATION — DÉCISION UTILISATEUR EN ATTENTE.**

**Auteur** : Équipe migration · **Version** : 1.0 · **Dernière mise à jour** : 2026-12-27
