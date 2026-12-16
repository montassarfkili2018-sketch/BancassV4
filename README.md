# BancassV4

Projet propre dérivé de BancassV3 : frontend Angular + backend Spring Boot,
ciblant une base de données **Oracle**. L'Assistance Voyage (AV) est le
premier module de référence.

## Arborescence

```
BancassV4/
├── frontend/          Application Angular 19 (sources + package.json + lock)
├── backend/           Spring Boot 3.4.2 / Java 17 (Maven)
├── shared/            Types TypeScript partagés (mapping @shared/*)
├── database/
│   ├── oracle/        Scripts Oracle (connecteurs, inventaire, réconciliation)
│   ├── schema-oracle-h2.sql   Schéma de référence (Oracle & H2)
│   └── data.sql       Données de référence (profil h2)
└── configuration/
    └── nginx.conf     Configuration de déploiement front
```

## Démarrage

### Frontend

```
cd frontend
npm ci
npx ng serve            # http://localhost:4200 (proxy /api → Spring :8080)
```

### Backend

Pré-requis : JDK 17, Maven 3.9+, variables d'environnement :

```
set ORACLE_HOST=...
set ORACLE_PORT=1521
set ORACLE_SERVICE=XEPDB1
set ORACLE_USER=...
set ORACLE_PASSWORD=...
set JWT_SECRET=...      # au moins 256 bits, jamais le défaut en production
```

```
cd backend
mvn spring-boot:run     # profil oracle par défaut (port 8080)
```

Pour un démarrage local sans base Oracle : `mvn spring-boot:run -Dspring-boot.run.profiles=h2`
(profil h2 en mémoire, Oracle-mode, schéma + données chargés).

Voir `CONFIGURATION.md` pour le détail des variables.

## État de l'Assistance Voyage

Voir `ETAT_INITIAL.md` : parcours client/devis/tarif du frontend, lecture et
souscription génériques côté Spring, points non validés (tarification
officielle, écritures AV v1, schéma Oracle réel).
