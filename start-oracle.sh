#!/usr/bin/env bash
# Démarre BancassV4 en mode Oracle (production/recette)
set -e
cd "$(dirname "$0")/backend"

# Vérifier les variables d'env obligatoires
: "${ORACLE_HOST:?ORACLE_HOST non défini}"
: "${ORACLE_PORT:?ORACLE_PORT non défini}"
: "${ORACLE_SERVICE:?ORACLE_SERVICE non défini}"
: "${ORACLE_USER:?ORACLE_USER non défini}"
: "${ORACLE_PASSWORD:?ORACLE_PASSWORD non défini}"

echo "▶ Démarrage BancassV4 sur Oracle..."
mvn spring-boot:run -Dspring-boot.run.profiles=oracle