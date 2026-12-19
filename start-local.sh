#!/usr/bin/env bash
# Démarre BancassV4 en mode local (H2 in-memory)
set -e
cd "$(dirname "$0")/backend"
echo "▶ Démarrage BancassV4 sur H2 (base locale)..."
echo "  Backend  : http://localhost:8080"
echo "  H2 console: http://localhost:8080/h2-console"
echo "  User     : sa / (vide)"
echo "  JDBC URL : jdbc:h2:mem:bancassurance"
echo ""
mvn spring-boot:run -Dspring-boot.run.profiles=h2