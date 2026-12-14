#!/usr/bin/env bash
# Private signer counts for the operator. The public site shows no count.
# Usage: petition-worker/count.sh [--local]
set -euo pipefail
cd "$(dirname "$0")"
npx --yes wrangler d1 execute crossville-petition "${1:---remote}" --json --command \
  "SELECT COUNT(*) AS total,
          COALESCE(SUM(area = 'city'), 0)   AS city,
          COALESCE(SUM(area = 'county'), 0) AS county,
          COALESCE(SUM(area = 'other'), 0)  AS other
   FROM signatures" 2>/dev/null \
| jq -r '.[0].results[0] | "Total: \(.total)   City: \(.city)   County: \(.county)   Other: \(.other)"'
