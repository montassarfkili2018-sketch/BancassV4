# Rapport de mise à jour du suivi — GLOBAL-04-02

**Mission** : GLOBAL-04-02 — Audit comparatif Legacy / BancassV4 — modules **Contrats, Quittances, Encaissements**.
**Périmètre** : `C:\bancass\BancassV4`. Audit en **lecture seule** : **aucun fichier applicatif (Angular / Java / SQL / config) modifié**, aucune exécution de tests nouvelle, aucune base de données touchée. Seuls les fichiers du dossier `Suivi projet` (tableau de bord) et la documentation `documentation/technical/global-migration/GLOBAL-04-02/` sont modifiés.
**Date** : 2026-12-27.
**Règle d'or** : aucun statut, compteur, date, verdict ou pourcentage n'est inventé ; les risques Legacy ne sont **pas** attribués automatiquement à V4 ; les compteurs historiques (169/169, 87/87, 266/266, 273/273) sont conservés tels quels et ne sont pas réutilisés comme preuve d'une nouvelle exécution ; le calendrier de la mission GLOBAL-03 (Agricole) est inchangé.

---

## 1. Objet de la mise à jour

Publication des résultats de l'audit comparatif GLOBAL-04-02 (Legacy JSF/EJB/Oracle → V4 Angular 19 / Spring Boot 3.4.2) pour les modules **Contrats, Quittances, Encaissements**, et synchronisation minimale du tableau de bord de suivi :

1. publication du présent rapport de mise à jour,
2. ajout d'une entrée `historique` dans `project-data.js` (seule modification du tableau de bord),
3. pointage des 11 livrables documentaires situés dans `documentation/technical/global-migration/GLOBAL-04-02/`.

## 2. Constats de l'audit (tracés sur les 11 livrables)

### 2.1 Verdict

**GLOBAL-04-02 : AUDIT COMPARATIF COMPLET — MIGRATION PARTIELLE.**

L'audit est complet dans sa documentation et sa couverture des fonctionnalités, mais **la migration n'est pas engagée**. Les 5 flux métier (Devis→Contrat, Contrat→Quittance, VL, ET, Routage bancaire) sont cartographiés : **partiellement migrés**. Les 15 décisions métier restent en attente.

### 2.2 Chiffres clés (issus des livrables, non réexécutés)

| Élément | Constat | Source livrable |
|---|---|---|
| Composants Legacy | 11 inventoriés | INVENTAIRE |
| Entités V4 | 41 (matrice BDD : 39 entités V4, 4 noms de tables partagés Legacy/V4, 9 tables Legacy) | MATRICE BDD |
| Fonctionnalités | 12 comparées (matrice 9 colonnes) ; 3 non migrées ; 5 flux partiellement migrés | MATRICE FONCTIONNELLE |
| API | 32 contrôleurs V4 cartographiés ; 5 endpoints mock-only ; absence d'infrastructure bancaire | CARTOGRAPHIE API |
| Sécurité | 17 permissions V4 vérifiées ; 5 permissions orphelines ; 17 endpoints vérifiés ; ne pas supposer l'équivalence des profils avec Legacy | AUDIT SÉCURITÉ |
| Tests / persistance | 33 fichiers de tests V4 : 4 SpringBootTest H2 réel, 17 WebMvcTest mock, 12 service Mockito, 3 frontend (mock) ; **aucun test Quittance** ; aucun fichier `src/test` Java côté Legacy | AUDIT TESTS |
| Risques | 16 risques G04_02-R-01…R-16 (5 catégories). Les risques confirmés côté Legacy (R-01 NPE VL, R-05 EDI, R-06 Jasper, R-07 SOAP) **ne sont pas attribués automatiquement à V4** | REGISTRE RISQUES |
| Décisions | 15 décisions G04_02-D-01…D-15 en attente, avec options et dépendances | DÉCISIONS |
| Migration | 3 stratégies documentées, 1 recommandée (non appliquée) | PRIORISATION |

> Préfixe `G04_02-` utilisé pour les identifiants d'audit afin d'éviter toute collision avec les numérotations du registre global (anomalies D-01…D-13, risques R-01…R-03 du dashboard existant).

### 2.3 Absences / limites constatées en V4 (sans transformation en validation)

- Absence de **PDF quittance** (moteur Jasper Legacy non disponible en V4).
- Absence du **fractionnement ET**.
- Absence du **contrôle overpayment**.
- 5 endpoints **mock-only** dans le périmètre Contrats/Quittances/Encaissements.
- Absence d'infrastructure bancaire (routage) en V4.

### 2.4 Ce que l'audit ne fait PAS

- Ne **marque pas** Contrats / Quittances / Encaissements comme validés.
- Ne modifie **aucun pourcentage d'avancement** module (`modules[]` inchangé).
- Ne modifie **aucun compteur de tests** (frontend 101/101, backend 273/273 conservés ; les valeurs 169/169, 87/87, 266/266 restent des faits historiques, non converties en nouvelles preuves).
- Ne modifie **pas** les anomalies/risques du dashboard global (le registre G04_02 vit dans `documentation/technical/global-migration/GLOBAL-04-02/G04_02_REGISTRE_RISQUES.md`).
- Ne modifie **pas** le calendrier de la mission GLOBAL-03 (Agricole).

## 3. Manifeste des fichiers modifiés (Suivi projet uniquement)

| Fichier | Changement | Justification (constat vérifié) |
|---|---|---|
| `RAPPORT_MAJ_GLOBAL-04-02.md` | **Créé** (ce rapport) | Livrable de mise à jour du suivi GLOBAL-04-02 |
| `assets/js/project-data.js` | Ajout d'**une seule** entrée `historique` datée 2026-12-27 (GLOBAL-04-02, verdict, 11 livrables, absence d'implémentation, sans incidence sur compteurs/pourcentages) | Seule donnée vivante du dashboard concernée par l'audit ; `modules[]`, `tests[]`, `anomalies[]`, `risques[]`, `planAction[]` volontairement inchangés |
| `index.html` | **Inchangé** (note de MAJ et compteurs conservés à l'état GLOBAL-02-R4) | Aucune donnée du tableau de bord n'est modifiée par cet audit ; les pages `suivi-*.html` lisent `project-data.js` et reflètent donc l'entrée d'historique sans modification de leur structure |

`node --check project-data.js` : exécuté après modification (contrôle de validité syntaxique, **résultat : aucune erreur**).

## 4. Livrables documentaires GLOBAL-04-02 (pointés, non créés ici)

Situés dans `documentation/technical/global-migration/GLOBAL-04-02/` :

- `G04_02_INVENTAIRE_LEGACY_V4.md` — Inventaire Legacy (11 composants) / V4 (41 entités), 7 limites.
- `G04_02_MATRICE_FONCTIONNELLE.md` — Matrice 12 fonctionnalités, labels de fiabilité.
- `G04_02_MATRICE_ENTITES_BDD.md` — Comparaison tables Legacy / V4.
- `G04_02_CARTOGRAPHIE_API.md` — 32 contrôleurs, 5 endpoints mock-only.
- `G04_02_CARTOGRAPHIE_FLUX_METIER.md` — 5 flux métier et écarts.
- `G04_02_AUDIT_SECURITE_PERMISSIONS.md` — 17 permissions, 5 orphelines.
- `G04_02_AUDIT_TESTS_PERSISTANCE.md` — Classification des 33 fichiers de tests.
- `G04_02_REGISTRE_RISQUES.md` — 16 risques G04_02-R-01…R-16.
- `G04_02_DECISIONS_EN_ATTENTE.md` — 15 décisions G04_02-D-01…D-15.
- `G04_02_PRIORISATION_MIGRATION.md` — 3 stratégies, 1 recommandée.
- `G04_02_RAPPORT_FINAL.md` — Verdict final et conclusion de la mission.

## 5. Contrôles finaux appliqués

- **Risques Legacy non auto-attribués à V4** : G04_02-R-01 (NPE VL), R-05 (EDI), R-06 (Jasper), R-07 (SOAP) conservés au statut « confirmés Legacy » ; aucune projection automatique sur V4.
- **Compteurs historiques préservés** : 169/169 (AVJ), 87/87 (frontend historique), 266/266 (INC), 273/273 (lot D-13-R1) et 101/101 (frontend 2026-12-25) non réécrits ; aucune exécution nouvelle invoquée.
- **Calendrier GLOBAL-03 Agricole** : inchangé (Option A grilles tarifaires officielles reste NON démarrée, en attente grilles + autorisation explicite).
- **Aucune implémentation engagée** : aucun code, aucune donnée, aucun commit.

## 6. Décision utilisateur en attente

L'audit est livré ; **la décision utilisateur reste ouverte** sur les 15 décisions G04_02-D-01…D-15 (cf. `G04_02_DECISIONS_EN_ATTENTE.md`) et sur la stratégie de migration recommandée (`G04_02_PRIORISATION_MIGRATION.md`). **Aucune implémentation ne sera engagée avant une décision explicite de l'utilisateur.**

---

**GLOBAL-04-02 TERMINÉ — AUDIT COMPARATIF CONTRATS / QUITTANCES / ENCAISSEMENTS — AUCUNE IMPLÉMENTATION — DÉCISION UTILISATEUR EN ATTENTE.**

**Auteur** : Équipe migration · **Version** : 1.0 · **Dernière mise à jour** : 2026-12-27
