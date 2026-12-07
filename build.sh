#!/usr/bin/env bash
# Bonus: build both images and start both containers with one command.
#   ./build.sh                 build + start (with seed data)
#   SEED_DB=false ./build.sh   build + start with an empty database
#   ./build.sh down            stop and remove the containers (keeps data)
#   ./build.sh reset           stop, remove containers AND volumes (wipes DB + images)
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is not installed" >&2
  exit 1
fi

case "${1:-up}" in
  up)
    # --wait returns once both healthchecks pass, or fails if they never do.
    docker compose up --build -d --wait
    docker ps -a --size --filter name=backend --filter name=frontend
    echo
    echo "App:      http://localhost:8000"
    echo "Backend:  http://localhost:8080/api/health"
    echo "Database: docker exec -it backend sqlite3 /app/data/social.db .tables"
    ;;
  down)
    docker compose down
    ;;
  reset)
    docker compose down -v
    ;;
  *)
    echo "usage: $0 [up|down|reset]" >&2
    exit 1
    ;;
esac
