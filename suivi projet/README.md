# BANCASSV4 — Dossier de suivi projet

Notice d'utilisation du dossier `Suivi projet/`.

## Objet

Ce dossier contient le système de pilotage global du projet **BANCASSV4** (migration Legacy JSF / EJB / Oracle → Angular 19 Standalone + Spring Boot 3.4.2 + Java 21).

Il s'agit d'un **tableau de bord statique, consultable hors ligne**, sans dépendance serveur, sans base de données, sans installation et sans étape de build. Il est destiné à être consulté en local, puis transmis par courriel si nécessaire.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Page d'accueil : ligne de KPI, aperçu des modules, vue technique, résumé anomalies/risques, historique récent |
| `suivi-modules.html` | Détail des modules du projet |
| `suivi-technique.html` | Stacks technique (frontend / backend / infrastructure), endpoints mockés / non mockés |
| `suivi-tests-recette.html` | Suites de tests frontend/backend et campagnes de recette par module |
| `suivi-anomalies-risques.html` | Anomalies (D-xx) et risques (R-xx) |
| `historique-avancement.html` | Chronologie datée des jalons et étapes réalisées |
| `assets/js/project-data.js` | Données centralisées du projet (source unique, `window.BANCASS_PROJECT`) |
| `assets/js/dashboard.js` | Rendu de toutes les pages (`window.BANCASS_DASHBOARD`) |
| `assets/css/dashboard.css` | Styles, tokens de couleur, thèmes clair/sombre, mise en page responsive |

## Utilisation

1. Ouvrir n'importe quel fichier `.html` directement dans un navigateur (double-clic).
2. Aucun serveur, aucune dépendance npm, aucune compilation, aucune connexion Internet requise. Fonctionne entièrement hors ligne.
3. Le bouton de bascule en haut à droite permet de passer du thème clair au thème sombre (mémorisé pour la session).

## Mise à jour

Toutes les données du projet sont centralisées dans **un seul fichier** :

```
assets/js/project-data.js
```

Pour faire avancer le suivi, éditer ce fichier seul (tableaux `modules`, `anomalies`, `risques`, `historique`, `endpoints`, `tests`, etc.). Les pages HTML se mettent à jour automatiquement à l'ouverture, car elles lisent `window.BANCASS_PROJECT` au chargement.

## Contraintes et périmètre

- Aucun fichier source du projet n'est modifié par ce dossier (pas d'Angular, pas de Java, pas de SQL, pas de configuration, pas de tests unitaires).
- Aucune base de données, aucun commit git, aucune requête vers un serveur.
- Les pages ne collectent et ne transmettent aucune donnée.

---

BANCASSV4 — Pilotage global du projet · Dossier de suivi · 24 décembre 2026
