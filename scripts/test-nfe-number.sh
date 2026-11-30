#!/usr/bin/env bash
set -euo pipefail
ROOT="$(dirname "$(dirname "$(readlink -f "$0")")")"
TMP="$(mktemp -d /tmp/nfe-number-pg.XXXXXX)"
OWNER="$(id -un)"
AS_OWNER=()
if [[ $(id -u) -eq 0 ]]; then
  OWNER="${PG_TEST_USER:-lovable}"
  chown "$OWNER" "$TMP"
  AS_OWNER=(setpriv --reuid "$OWNER" --regid "$(id -g "$OWNER")" --clear-groups)
fi
cleanup(){ "${AS_OWNER[@]}" pg_ctl -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT
"${AS_OWNER[@]}" initdb -D "$TMP/data" -A trust --no-locale >/dev/null
"${AS_OWNER[@]}" pg_ctl -D "$TMP/data" -l "$TMP/server.log" -o "-k $TMP -p 55493 -h ''" start >/dev/null
psql -X -h "$TMP" -p 55493 -U "$OWNER" -d postgres -v ON_ERROR_STOP=1 -f "$ROOT/supabase/tests/nfe_official_number.sql"
echo 'NF-e number repair verified in a disposable database; no live records changed.'