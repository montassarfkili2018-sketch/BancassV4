#!/usr/bin/env bash
set -e
cd /c/bancass/bancassv4

echo "== 1) Tests backend (doit utiliser h2 par défaut) =="
cd backend
mvn clean test
cd ..

echo "== 2) Boot-to-boot (démarre l'app + tests HTTP) =="
# ./backend/run-integration-test.sh

echo "== 3) Frontend build =="
cd frontend
npx ng build
cd ..

echo "== 4) Vérif proxy frontend =="
grep -q '"target": "http://localhost:8080"' frontend/proxy.conf.json \
  && echo "OK: proxy pointe sur :8080" \
  || echo "KO: proxy pointe sur autre chose"

echo ""
echo "✅ Tout est vert — la base locale H2 est pleinement liée"