#!/usr/bin/env bash
###############################################################################
# Moteur de test d'intégration "boot à boot" pour BancassV4 (Spring Boot)
#
# - Démarre l'application Spring Boot (profil h2)
# - Attend qu'elle soit disponible sur le port 8080
# - Teste les endpoints clés (login + référentiels + assistance-voyage)
# - Arrête l'application et affiche un rapport
#
# Usage : bash run-integration-test.sh [port]
###############################################################################
set -euo pipefail

cd "$(dirname "$0")"

PORT="${1:-8080}"
BASE="http://localhost:${PORT}"
LOG="/tmp/bancass-boot-test.log"
PIDFILE="/tmp/bancass-boot-test.pid"
FAIL=0

echo "============================================================"
echo "  Moteur de test BancassV4 - démarrage à démarrage (boot)"
echo "  Port : ${PORT}"
echo "============================================================"

stop_app() {
  if [ -f "$PIDFILE" ]; then
    pid=$(cat "$PIDFILE" 2>/dev/null || true)
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
      echo "Arret de l'application (arbre PID ${pid})..."
      # taskkill /T tue le processus enfant (java forké par spring-boot:run)
      taskkill /F /T /PID "$pid" >/dev/null 2>&1 || kill "$pid" 2>/dev/null || true
      sleep 2
      kill -9 "$pid" 2>/dev/null || true
    fi
    rm -f "$PIDFILE"
  fi
}
trap stop_app EXIT

# Arrêt d'une eventuelle instance précédente (port déjà occupé)
if [ -f "$PIDFILE" ]; then
  old=$(cat "$PIDFILE" 2>/dev/null || true)
  if [ -n "$old" ] && kill -0 "$old" 2>/dev/null; then
    taskkill /F /T /PID "$old" >/dev/null 2>&1 || kill "$old" 2>/dev/null || true
    sleep 2
  fi
  rm -f "$PIDFILE"
fi

echo ""
echo "Demarrage de Spring Boot (profil h2) sur le port ${PORT}..."
mvn spring-boot:run -Dspring-boot.run.profiles=h2 -Dspring-boot.run.arguments=--server.port=${PORT} > "$LOG" 2>&1 &
APP_PID=$!
echo $APP_PID > "$PIDFILE"
echo "PID de l'application : $APP_PID"

# Attente de disponibilité (max 120 secondes)
# Une réponse HTTP réelle (même 401/403/404) signifie que le serveur est prêt.
# "000"/"000000" = pas encore connecté (curl a échoué).
echo "Attente du démarrage de l'application..."
ready=0
for i in $(seq 1 120); do
  if ! kill -0 "$APP_PID" 2>/dev/null; then
    echo "ERREUR : l'application s'est arrêtée prématurément."
    echo "--- Dernières lignes du log ---"
    tail -40 "$LOG" 2>/dev/null || true
    exit 1
  fi
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 3 "${BASE}/api/v1/referentiels" 2>/dev/null || true)
  case "$code" in
    000|000000|"") sleep 1; continue ;;
  esac
  echo "Application disponible après ${i}s (HTTP ${code})."
  ready=1
  break
  sleep 1
done

if [ "$ready" -eq 0 ]; then
  echo "ERREUR : l'application n'est pas disponible après 120s."
  echo "--- Dernières lignes du log ---"
  tail -40 "$LOG" 2>/dev/null || true
  exit 1
fi

echo ""
echo "--- Tests d'endpoints ---"

check() {
  local name="$1" expected="$2" actual="$3"
  if [ "$actual" = "$expected" ]; then
    echo "[OK] $name -> ${actual}"
  else
    echo "[KO] $name -> ${actual} (attendu ${expected})"
    FAIL=$((FAIL + 1))
  fi
}

# 1. Login (récupère un token JWT)
resp=$(curl -s -X POST "${BASE}/api/auth/login" -H "Content-Type: application/json" -d '{"username":"admin","password":"password"}' || true)
token=""
if echo "$resp" | grep -q '"token"'; then
  token=$(echo "$resp" | sed 's/.*"token":"\([^"]*\)".*/\1/')
  echo "[OK] POST /api/auth/login -> token present"
elif echo "$resp" | grep -q '"accessToken"'; then
  token=$(echo "$resp" | sed 's/.*"accessToken":"\([^"]*\)".*/\1/')
  echo "[OK] POST /api/auth/login -> accessToken present"
else
  echo "[KO] POST /api/auth/login -> pas de token : ${resp}"
  FAIL=$((FAIL + 1))
fi

# 2. Endpoints protégés (si token disponible)
if [ -n "$token" ]; then
  # Référentiels aggregate (endpoint qui renvoyait 500 avant l'ajout
  # des tables REF_PROFESSIONS / REF_TYPES_RUE / REF_LOCALITES)
  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/referentiels")
  check "GET /api/v1/referentiels" "200" "${code}"

  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/referentiels/professions")
  check "GET /api/v1/referentiels/professions" "200" "${code}"

  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/referentiels/types-rue")
  check "GET /api/v1/referentiels/types-rue" "200" "${code}"

  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/referentiels/localites")
  check "GET /api/v1/referentiels/localites" "200" "${code}"

  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/referentiels/polices")
  check "GET /api/v1/referentiels/polices" "200" "${code}"

  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/assistance-voyage/devis/page?page=1&size=20")
  check "GET /api/v1/assistance-voyage/devis/page" "200" "${code}"

  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/assistance-voyage/contrat/page?page=1&size=20")
  check "GET /api/v1/assistance-voyage/contrat/page" "200" "${code}"

  # L'endpoint d'impression PDF a été retiré du module AV (hors périmètre —
  # il reviendra dans le module Documents/PDF). L'endpoint absent renvoie 404
  # (pas 500) : le frontend affiche un message honnête "endpoint absent".
  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" -X POST "${BASE}/api/v1/assistance-voyage/devis/1/imprimer")
  check "POST /api/v1/assistance-voyage/devis/1/imprimer (endpoint retiré, 404 attendu)" "404" "${code}"

  # Étape 1 du parcours Assistance Voyage : recherche client par pièce d'identité
  # (200 = client trouvé, 404 = pas de client avec cet identifiant : les deux
  # signifient que l'endpoint répond correctement, pas d'erreur serveur)
  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/clients/par-piece/A1234567")
  if [ "$code" = "200" ] || [ "$code" = "404" ]; then
    echo "[OK] GET /api/clients/par-piece/A1234567 -> ${code} (endpoint fonctionnel)"
  else
    echo "[KO] GET /api/clients/par-piece/A1234567 -> ${code} (attendu 200 ou 404)"
    FAIL=$((FAIL + 1))
  fi

  # Test du module MRH Legacy-First
  code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${token}" "${BASE}/api/v1/mrh/propositions")
  check "GET /api/v1/mrh/propositions" "200" "${code}"
fi

echo ""
echo "============================================================"
if [ "$FAIL" -eq 0 ]; then
  echo "RESULTAT : TOUS LES TESTS SONT PASSES"
  exit 0
else
  echo "RESULTAT : ${FAIL} TEST(S) EN ECHEC"
  exit 1
fi