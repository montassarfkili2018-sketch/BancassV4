# RAPPORT_MAJ_FMG-13 — Mise à jour dashboard Suivi projet

**Date** : 2026-12-27  
**Auteur** : Pilotage global  
**Module cible** : Administration & Paramétrage  
**Statut de la mise à jour** : VALIDÉE — aucune incidence sur les compteurs de tests ni sur le calendrier GLOBAL-03

---

## 1. Contexte

FMG-13 est l'étude détaillée du **lot A : Administration & Paramétrage** du premier lot de migration (recommandé par FMG-12). Il s'agit d'une mission **exclusivement documentaire et de lecture seule** : aucun code applicatif, aucune structure de base de données, aucun commit n'ont été modifiés.

---

## 2. Livrables produits (13 documents)

| Livrable | Contenu |
|---|---|
| FMG_13_01 | Inventaire des 7 écrans d'administration legacy (JSF/XHTML) |
| FMG_13_02 | Inventaire des 11 routes et composants d'administration BancassV4 (Angular) |
| FMG_13_03 | Matrice de couverture Legacy → V4 : 52% réel, 16% partiel, 24% documenté, 8% manquant |
| FMG_13_04 | Matrice de sécurité : 17 permissions, 5 incohérences de garde, 5 endpoints sans @PreAuthorize |
| FMG_13_05 | Matrice mock/real : 60% réel, 28% mock, 12% manquant |
| FMG_13_06 | Analyse des différences entre schema-oracle-h2.sql et schema-legacy-h2.sql ; risques pour `ddl-auto: validate` |
| FMG_13_07 | Périmètre pilote P1 / P2 / P3 |
| FMG_13_08 | Scénarios de test H1-H8 |
| FMG_13_09 | Données de test |
| FMG_13_10 | Analyse des risques et contraintes |
| FMG_13_11 | Recette des scénarios de test |
| FMG_13_12 | Plan de recette et validation |
| FMG_13_13 | Journal des activités et conclusions (ce rapport fait référence à ce journal) |

---

## 3. Verdict final

**PRÉPARATION PARTIELLE — BLOQUÉE PAR DES DÉPENDANCES**

Les risques identifiés nécessitent une validation préalable par les équipes techniques (DBA Oracle, développeurs backend). La mission peut continuer mais avec une attention particulière sur ces points.

Risques identifiés (FMG_13_10) :
1. Incohérences de schéma — nécessite validation DBA Oracle
2. Manque de repositories — nécessite développement de méthodes de création
3. Couverture incomplète — nécessite priorisation P3
4. Incohérences de sécurité — nécessite ajout @PreAuthorize
5. Performance — nécessite optimisation requêtes

---

## 4. Mise à jour du dashboard (Suivi projet)

### 4.1 project-data.js — bloc `historique`

Ajout de la première entrée du tableau `historique` (date 2026-12-27, module "Administration & Paramétrage", auteur "Pilotage global") résumant les 13 livrables, le verdict, et l'absence d'incidence sur les autres données du dashboard.

### 4.2 Incidences déclarées (aucune)

- Aucun code applicatif modifié
- Aucune structure de base de données modifiée (Oracle production gel intact)
- Aucun commit
- Aucun module fonctionnel ajouté ou modifié dans `modules[]`
- Compteurs de tests RAPPORTÉS inchangés : 273/273 (backend), 101/101 (frontend), 169/169, 87/87, 266/266, 162/162
- Pourcentages de modules inchangés
- Calendrier GLOBAL-03 Agricole inchangé
- `index.html` / `roadmap.html` inchangés

---

## 5. Conclusion

FMG-13 est terminé. Le lot A Administration & Paramétrage est documenté en détail, avec un verdict de **PRÉPARATION PARTIELLE — BLOQUÉE PAR DES DÉPENDANCES**. Aucune migration effective n'a été démarrée. FMG-14 ne doit pas démarrer sans autorisation explicite et sans résolution préalable des dépendances identifiées.

**Fichiers modifiés** : `Suivi projet\assets\js\project-data.js` (bloc historique uniquement)  
**Fichier créé** : `Suivi projet\RAPPORT_MAJ_FMG-13.md` (ce document)
