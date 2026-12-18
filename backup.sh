#!/usr/bin/env bash
set -e
DATE=$(date +%Y-%m-%d_%H%M)
mkdir -p /c/bancass/backups
git bundle create "/c/bancass/backups/bancassv4-${DATE}.bundle" --all
echo "Bundle créé : /c/bancass/backups/bancassv4-${DATE}.bundle"
