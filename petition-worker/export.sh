#!/usr/bin/env bash
# Export petition signatures. Writes OUTSIDE the repo only.
#
# Usage: petition-worker/export.sh OUTPUT.csv [council|full] [--local]
#   council (default)  name, address, ZIP, area, signed date. City residents first.
#                      This is the only mode whose output may go to the City Council or anyone else.
#   full               every column with exact timestamps and row ids, for the operator’s private records.
# See .claude/rules/petition-signatures.md for what the petition page promised signers.
set -euo pipefail
out="${1:?usage: export.sh OUTPUT.csv [council|full] [--local]}"
mode="${2:-council}"
where="${3:---remote}"
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
case "$(realpath -m "$out")" in
  "$repo"/*) echo "Refusing to write signatures inside the repo. Pick a path outside it." >&2; exit 1 ;;
esac

case "$mode" in
  council)
    sql="SELECT substr(signed_at, 1, 10) AS signed, name, address, zip,
           CASE area WHEN 'city' THEN 'Crossville city limits' WHEN 'county' THEN 'Cumberland County' ELSE 'Other' END AS lives
         FROM signatures
         ORDER BY CASE area WHEN 'city' THEN 0 WHEN 'county' THEN 1 ELSE 2 END, name COLLATE NOCASE"
    cols='["signed","name","address","zip","lives"]' ;;
  full)
    sql="SELECT id, signed_at, name, address, zip, area FROM signatures ORDER BY id"
    cols='["id","signed_at","name","address","zip","area"]' ;;
  *) echo "Unknown mode '$mode'. Use council or full." >&2; exit 1 ;;
esac

cd "$here"
umask 077
npx --yes wrangler d1 execute crossville-petition "$where" --json --command "$sql" \
| jq -r --argjson cols "$cols" '.[0].results
    | ($cols), (.[] | [ $cols[] as $c | (.[$c] // "" | tostring) ])
    | @csv' > "$out"
chmod 600 "$out"
echo "Wrote $(( $(wc -l < "$out") - 1 )) rows ($mode) to $out"
