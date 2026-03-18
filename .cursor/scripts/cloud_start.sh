#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
API_DIR="$REPO_ROOT/api"
TEST_DB_NAME="mchunter_test"
TEST_DATABASE_URL_SYNC="postgresql://postgres:postgres@localhost:5432/${TEST_DB_NAME}"
TEST_DATABASE_URL_ASYNC="postgresql+asyncpg://postgres:postgres@localhost:5432/${TEST_DB_NAME}"

ensure_docker_binaries() {
  if command -v docker >/dev/null 2>&1 && command -v dockerd >/dev/null 2>&1; then
    return 0
  fi

  if ! command -v sudo >/dev/null 2>&1; then
    echo "Docker ist nicht installiert und sudo ist nicht verfügbar." >&2
    return 1
  fi

  echo "Installiere Docker Engine + Compose..."
  sudo apt-get update
  if ! sudo apt-get install -y docker.io docker-compose-plugin fuse-overlayfs; then
    sudo apt-get install -y docker.io docker-compose-v2 fuse-overlayfs
  fi
}

configure_iptables_legacy() {
  if ! command -v sudo >/dev/null 2>&1; then
    return 0
  fi

  if command -v iptables-legacy >/dev/null 2>&1; then
    sudo update-alternatives --set iptables /usr/sbin/iptables-legacy || true
  fi
  if command -v ip6tables-legacy >/dev/null 2>&1; then
    sudo update-alternatives --set ip6tables /usr/sbin/ip6tables-legacy || true
  fi
}

wait_for_docker() {
  local attempts=60
  local i
  for i in $(seq 1 "$attempts"); do
    if docker info >/dev/null 2>&1; then
      return 0
    fi
    if [ -S /var/run/docker.sock ] && command -v sudo >/dev/null 2>&1; then
      sudo chmod 666 /var/run/docker.sock || true
      if docker info >/dev/null 2>&1; then
        return 0
      fi
    fi
    sleep 1
  done
  echo "Docker-Daemon ist nicht erreichbar." >&2
  if [ -f /tmp/dockerd.log ]; then
    echo "--- /tmp/dockerd.log ---" >&2
    sed -n '1,120p' /tmp/dockerd.log >&2 || true
  fi
  return 1
}

ensure_docker_daemon() {
  ensure_docker_binaries
  configure_iptables_legacy

  if docker info >/dev/null 2>&1; then
    return 0
  fi

  echo "Starte Docker-Daemon..."
  if ! ps -eo comm | rg -x "dockerd" >/dev/null 2>&1; then
    if command -v fuse-overlayfs >/dev/null 2>&1; then
      sudo dockerd --storage-driver=fuse-overlayfs &>/tmp/dockerd.log &
    else
      sudo dockerd &>/tmp/dockerd.log &
    fi
  fi

  if [ -S /var/run/docker.sock ]; then
    sudo chmod 666 /var/run/docker.sock || true
  fi
  wait_for_docker
  if [ -S /var/run/docker.sock ]; then
    sudo chmod 666 /var/run/docker.sock || true
  fi
}

wait_for_postgres_health() {
  local container_id
  local status
  local attempts=60
  local i

  container_id="$(docker compose ps -q postgres)"
  if [ -z "$container_id" ]; then
    echo "Postgres-Container wurde nicht gefunden." >&2
    return 1
  fi

  for i in $(seq 1 "$attempts"); do
    status="$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container_id" 2>/dev/null || true)"
    if [ "$status" = "healthy" ] || [ "$status" = "running" ]; then
      return 0
    fi
    sleep 2
  done

  echo "Postgres wurde nicht rechtzeitig healthy." >&2
  docker compose ps postgres >&2
  return 1
}

ensure_test_database() {
  local db_exists
  db_exists="$(docker compose exec -T postgres psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='${TEST_DB_NAME}'" | tr -d '[:space:]')"
  if [ "$db_exists" = "1" ]; then
    echo "Testdatenbank ${TEST_DB_NAME} existiert bereits."
    return 0
  fi

  echo "Erstelle Testdatenbank ${TEST_DB_NAME}..."
  docker compose exec -T postgres psql -U postgres -c "CREATE DATABASE ${TEST_DB_NAME};"
}

run_migrations_and_seed() {
  if [ ! -x "$API_DIR/.venv/bin/alembic" ]; then
    echo "Alembic nicht gefunden. Führe Basis-Setup aus..."
    python3 -m venv "$API_DIR/.venv"
    "$API_DIR/.venv/bin/python" -m pip install --upgrade pip
    "$API_DIR/.venv/bin/pip" install -r "$API_DIR/requirements.txt"
  fi

  cd "$API_DIR"
  if ! migration_output="$("$API_DIR/.venv/bin/alembic" upgrade head 2>&1)"; then
    if echo "$migration_output" | rg -q "DuplicateTable|already exists"; then
      # Recovery für Legacy-Dev-DBs mit bereits existierenden Tabellen, aber fehlendem Alembic-Stand.
      echo "Alembic meldet bereits existierende Tabellen, führe Revision-Recovery aus..."
      target_revision="$(echo "$migration_output" | sed -n 's/.*Running upgrade [^ ]\+ -> \([^, ]\+\).*/\1/p' | sed -n '1p')"
      if [ -n "$target_revision" ]; then
        "$API_DIR/.venv/bin/alembic" stamp "$target_revision"
        "$API_DIR/.venv/bin/alembic" upgrade head
      else
        echo "Alembic-Recovery nicht möglich: Ziel-Revision konnte nicht ermittelt werden." >&2
        return 1
      fi
    else
      echo "$migration_output" >&2
      return 1
    fi
  else
    echo "$migration_output"
  fi

  "$API_DIR/.venv/bin/python" scripts/seed_dev_tenant.py

  DATABASE_URL_SYNC="$TEST_DATABASE_URL_SYNC" DATABASE_URL="$TEST_DATABASE_URL_ASYNC" \
    "$API_DIR/.venv/bin/alembic" upgrade head

  cd "$REPO_ROOT"
}

ensure_docker_daemon

cd "$REPO_ROOT"
existing_postgres_id="$(docker compose ps -aq postgres || true)"
if [ -n "$existing_postgres_id" ]; then
  existing_postgres_status="$(docker inspect --format='{{.State.Status}}' "$existing_postgres_id" 2>/dev/null || true)"
  if [ "$existing_postgres_status" = "exited" ] || [ "$existing_postgres_status" = "dead" ]; then
    docker rm -f "$existing_postgres_id" || true
  fi
fi

if ! docker compose up -d postgres; then
  # Selbstheilung für gelegentliche Docker-Zwischenzustände in Cloud-VMs.
  docker compose rm -f postgres || true
  docker compose up -d postgres
fi

wait_for_postgres_health
ensure_test_database
run_migrations_and_seed

echo "Cloud-Startvorbereitung abgeschlossen."
