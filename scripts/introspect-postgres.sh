#!/usr/bin/env bash
# Introspect Postgres (public) and print one line of JSON for 3d-db.
# Prerequisite: psql, DATABASE_URL
#
#   DATABASE_URL="postgres://user:pass@host:5432/postgres" ./scripts/introspect-postgres.sh > public/samples/live.json
#   ./scripts/introspect-postgres.sh "postgres://..."  > out.json
#
# See public/docs/SCHEMA_FORMAT.md and public/docs/AGENT_INTEGRATION.md

set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DB_URL="${1:-${DATABASE_URL:-}}"
if [ -z "$DB_URL" ]; then
  echo "Usage: DATABASE_URL=... $0" >&2
  echo "   or:  $0 \"postgres://...\"" >&2
  exit 1
fi
psql "$DB_URL" -X -A -q -t -f "$DIR/introspect-pg.sql" | tr -d '[:space:]' | head -1
