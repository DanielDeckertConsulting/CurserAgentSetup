#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WEB_DIR="$REPO_ROOT/web"
API_DIR="$REPO_ROOT/api"
REQUIRED_NODE_MAJOR=22

require_directory() {
  local dir_path="$1"
  if [ ! -d "$dir_path" ]; then
    echo "Verzeichnis nicht gefunden: $dir_path" >&2
    exit 1
  fi
}

create_api_venv() {
  if python3 -m venv "$API_DIR/.venv"; then
    return 0
  fi

  if ! command -v sudo >/dev/null 2>&1; then
    echo "Konnte API-venv nicht erstellen und sudo ist nicht verfügbar." >&2
    return 1
  fi

  echo "python3-venv fehlt vermutlich, installiere Systempaket..."
  sudo apt-get update
  sudo apt-get install -y python3-venv
  python3 -m venv "$API_DIR/.venv"
}

install_or_upgrade_node() {
  local installed_major

  if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
    installed_major="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo "0")"
    if [ "$installed_major" -ge "$REQUIRED_NODE_MAJOR" ]; then
      echo "Node.js $installed_major + npm bereits vorhanden."
      return 0
    fi
    echo "Node.js $installed_major erkannt, Upgrade auf >=$REQUIRED_NODE_MAJOR wird durchgeführt..."
  else
    echo "Node.js/npm nicht gefunden, Installation wird durchgeführt..."
  fi

  if ! command -v curl >/dev/null 2>&1 || ! command -v sudo >/dev/null 2>&1; then
    echo "Node.js/npm fehlen oder sind zu alt und konnten nicht automatisch installiert werden." >&2
    return 1
  fi

  echo "Installiere Node.js $REQUIRED_NODE_MAJOR + npm..."
  curl -fsSL "https://deb.nodesource.com/setup_${REQUIRED_NODE_MAJOR}.x" | sudo -E bash -
  sudo apt-get install -y nodejs
}

install_web_dependencies() {
  require_directory "$WEB_DIR"
  cd "$WEB_DIR"

  echo "Installiere web-Abhängigkeiten..."
  if [ -f package-lock.json ]; then
    if ! npm ci --no-audit --no-fund; then
      echo "npm ci fehlgeschlagen, versuche mit --legacy-peer-deps..."
      npm ci --legacy-peer-deps --no-audit --no-fund
    fi
  else
    if ! npm install --no-audit --no-fund; then
      echo "npm install fehlgeschlagen, versuche mit --legacy-peer-deps..."
      npm install --legacy-peer-deps --no-audit --no-fund
    fi
  fi
}

install_playwright_chromium() {
  require_directory "$WEB_DIR"
  cd "$WEB_DIR"

  echo "Installiere Playwright Chromium (inkl. Linux-Systemdeps wenn nötig)..."
  if command -v sudo >/dev/null 2>&1; then
    npx playwright install-deps chromium || true
  fi

  if ! npm run playwright:install-chromium; then
    echo "Helper-Script fehlgeschlagen, versuche npx playwright install chromium..."
    if ! npx playwright install chromium; then
      echo "Chromium-Installation fehlgeschlagen, versuche mit --with-deps..."
      npx playwright install --with-deps chromium
    fi
  fi
}

ensure_api_venv() {
  require_directory "$API_DIR"
  if [ ! -d "$API_DIR/.venv" ]; then
    echo "Erstelle Python venv für API..."
    create_api_venv
  fi

  if ! "$API_DIR/.venv/bin/python" -m pip --version >/dev/null 2>&1; then
    echo "pip in API-venv fehlt, versuche Reparatur..."
    if ! "$API_DIR/.venv/bin/python" -m ensurepip --upgrade >/dev/null 2>&1; then
      echo "venv-Reparatur fehlgeschlagen, erstelle venv neu..."
      rm -rf "$API_DIR/.venv"
      create_api_venv
    fi
  fi

  "$API_DIR/.venv/bin/python" -m pip install --upgrade pip
  "$API_DIR/.venv/bin/pip" install -r "$API_DIR/requirements.txt"
}

install_or_upgrade_node
install_web_dependencies
install_playwright_chromium
ensure_api_venv

echo "Cloud-Install abgeschlossen."
