#!/bin/bash
# ==============================================================================
# MediConnect AWS EC2 Version Switcher & Instant Rollback Script
# Usage on EC2:
#   ./switch-version.sh main           -> Rollback to Original v1 (College Report Version)
#   ./switch-version.sh v2-nextlevel   -> Switch to v2 (AI Triage + Video Call + Allergy/QR Rx)
#   ./switch-version.sh v3-enterprise  -> Switch to v3 (All v2 + Voice Scribe + ABDM Vault + FHIR + Reviews)
# ==============================================================================

set -e

TARGET_BRANCH="${1:-v3-enterprise}"
REPO_DIR="$HOME/mediconnect"
REPO_URL="https://github.com/ahsansabeeh910/Cloud-Based-Medical-Appointment-System.git"

echo "============================================================"
echo " 🔄 Switching MediConnect EC2 Deployment to: $TARGET_BRANCH"
echo "============================================================"

cd "$REPO_DIR"

# Preserve server/.env safely before switching branches
if [ -f "$REPO_DIR/server/.env" ]; then
  cp "$REPO_DIR/server/.env" /tmp/mediconnect_env_backup
fi

# Ensure git remote is initialized
if [ ! -d ".git" ]; then
  git init
  git remote add origin "$REPO_URL"
fi

git fetch origin
git reset --hard "origin/$TARGET_BRANCH"

# Restore server/.env
if [ -f /tmp/mediconnect_env_backup ]; then
  cp /tmp/mediconnect_env_backup "$REPO_DIR/server/.env"
fi

echo "📦 Building React frontend for $TARGET_BRANCH..."
cd "$REPO_DIR/client"
npm install --no-audit --no-fund
npm run build
sudo rm -rf /var/www/html/*
sudo cp -r dist/* /var/www/html/

echo "⚙️ Updating backend & restarting PM2..."
cd "$REPO_DIR/server"
npm install --no-audit --no-fund
pm2 restart mediconnect-backend || pm2 start ecosystem.config.js
pm2 save

echo "✅ Successfully switched EC2 live server to branch: $TARGET_BRANCH"
curl -s http://localhost:5000/api/health
echo ""
