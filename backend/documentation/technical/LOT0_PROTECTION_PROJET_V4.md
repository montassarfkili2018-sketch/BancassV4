# Rapport LOT 0 — Protection et Contrôle du Socle BancassV4

**Date :** 2026-12-20  
**Projet :** `C:\bancass\bancassv4`  
**Branche courante :** `master`  
**Commit HEAD :** `c42cd184`  
**Tag attendu :** `v4.2.0-h2-stable` (`93c447968cb302d1a37d180e749b17b71ebbc9ce`)  

---

## 1. État réel du dépôt Git

- **Branche :** `master`
- **HEAD :** `c42cd184` ("FIX: 138/138 tests verts + H2 démarre + cleanup V3→V4")
- **Tag `v4.2.0-h2-stable` :** Présent, pointe sur le commit HEAD `c42cd184` (l'objet tag `93c447968cb302d1a37d180e749b17b71ebbc9ce` résout vers HEAD — tag cohérent avec le dernier commit).
- **Fichiers modifiés / non suivis (`git status`) :** `git status --short` ne renvoie aucune modification (working tree propre, aucun fichier non committé).

---

## 2. Versions des outils de l'environnement

- **Java (Maven) :** Eclipse Adoptium JDK 21.0.13.10002-hotspot
- **Java (Système/Process) :** OpenJDK 25.0.5.1 LTS
- **Maven :** Apache Maven 3.10.1 (home: `C:\Users\montassar\tools\apache-maven-3.10.1`)
- **Node.js :** v26.13.1
- **npm :** 11.20.0
- **Base de données :** H2 (in-memory mode Oracle) configurée par défaut via le profil Spring `h2`.

---

## 3. Protection des bases de données

- **Profil actif par défaut :** `h2` (`spring.profiles.default: h2` dans `application.yml`).
- **URL H2 :** `jdbc:h2:mem:bancassurance;MODE=Oracle;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1` (base volatile en mémoire, pas de persistance fichier non désirée).
- **Profils alternatifs :** `oracle` et `sqlite` présents dans `application.yml` mais inactifs par défaut (nécessitent `SPRING_PROFILES_ACTIVE=oracle` ou `sqlite`).
- **Scripts d'initialisation :** `schema-oracle-h2.sql`, `schema-legacy-h2.sql` et `data.sql` exécutés uniquement sous le profil `h2` avec `ddl-auto: none` (pas de modification de schéma en base).

---

## 4. Analyse des secrets (sécurité)

- **Fichiers YAML / Properties / SQL / Scripts :** Aucun mot de passe en clair ni clé secrète critique n'est committé en dur dans les fichiers de configuration par défaut (`application.yml` utilise des placeholders `${JWT_SECRET:}`).
- **Clé JWT :** Le mécanisme repose sur la variable d'environnement `JWT_SECRET`. Une valeur connue (`mLuuZ7/D4kce2UGrpIUPmqs4VU6/O2QWdBo4lPFVZOI=`) est utilisée localement pour les tests. Toute exposition de cette clé dans un log ou un commit public doit faire l'objet d'une rotation de clé.
- **Hash BCrypt mot de passe admin :** `data.sql` (ligne 2, commentaire) contient un hash BCrypt du mot de passe admin (`$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG`). Il s'agit d'un hash (pas du mot de passe en clair), mais il est versionné dans le dépôt et doit être considéré comme sensible.
- **Risques détectés :** Le hash BCrypt admin committé dans `data.sql` est une faiblesse de sécurité à évaluer (supprimer ou remplacer par un mécanisme de génération à l'initialisation).

---

## 5. Restrictions respectées

- Aucune modification de code n'a été effectuée.
- Aucun script SQL exécuté.
- Aucun commit, push, tag, reset ou changement de branche n'a été opéré.

---

## 6. Prérequis du LOT 1

1. Conserver le working tree propre et la base H2 en mode mémoire.
2. S'assurer que la variable d'environnement `JWT_SECRET` est définie lors de l'exécution des tests (`mvn test`).
3. Appliquer strictement la stratégie **Legacy-First** pour tout refactoring futur (pas de nouvelles tables, pas de MAX+1, utilisation des séquences Oracle natives).
