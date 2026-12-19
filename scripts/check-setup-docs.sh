#!/usr/bin/env bash
# Verify the consolidated developer setup guide (docs/getting-started.md):
#   1. every setup doc that was reduced to a pointer links to the guide;
#   2. every relative link in the guide resolves;
#   3. every compose service and env example the guide names exists.
# Usage: scripts/check-setup-docs.sh
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
GUIDE="docs/getting-started.md"
failures=0
fail() { echo "FAIL: $1"; failures=$((failures + 1)); }

for pointer in docs/local-dev-setup.md docs/DEV_ENVIRONMENT.md docs/DOCKER_SETUP.md; do
  grep -q "getting-started.md" "$pointer" || fail "$pointer does not link to $GUIDE"
done
grep -q "getting-started.md" docs/DEVELOPER_ONBOARDING.md || fail "DEVELOPER_ONBOARDING.md does not link to $GUIDE"

# Relative links, with fenced code skipped.
targets="$(awk '/^```/{f=!f; next} !f' "$GUIDE" | grep -oE '\]\([^)]+\)' | sed -E 's/^\]\(//; s/\)$//' || true)"
while IFS= read -r t; do
  [ -z "$t" ] && continue
  case "$t" in http://*|https://*|\#*) continue ;; esac
  [ -e "docs/${t%%#*}" ] || fail "broken link in $GUIDE: $t"
done <<< "$targets"

# Compose services named in the guide's service table.
for svc in stellar postgres redis backend indexer frontend; do
  grep -qE "^  ${svc}:$" docker-compose.yml || fail "compose service '$svc' listed in guide is not in docker-compose.yml"
done

# Env examples the guide tells people to copy.
for env in .env.example frontend/.env.example indexer/.env.example; do
  [ -f "$env" ] || fail "env example '$env' named in guide is missing"
done

# --- README.md setup section ------------------------------------------------
README="README.md"
[ -f "$README" ] || fail "$README is missing"
grep -q "getting-started.md" "$README" || fail "$README does not link to $GUIDE"

# Prerequisites named in the README must be documented.
for tool in rustc cargo pnpm soroban docker; do
  grep -qi "$tool" "$README" || fail "$README prerequisites do not mention '$tool'"
done

# Env vars listed in the README env table must exist in a compose file (the base
# docker-compose.yml defines shared values, the dev override may add local ones)
# or in one of the .env.example files.
env_vars="$(awk '/^```/{f=!f; next} !f' "$README" \
  | grep -oE '\b[A-Z][A-Z0-9_]{2,}\b' \
  | grep -E '_(URL|URI|PORT|HOST|SECRET|KEY|PASSWORD|USER|NAME|DSN|NETWORK|ID)$' \
  | sort -u || true)"
while IFS= read -r var; do
  [ -z "$var" ] && continue
  if grep -q "$var" docker-compose.yml docker-compose.dev.yml 2>/dev/null; then continue; fi
  found=0
  for env in .env.example frontend/.env.example indexer/.env.example; do
    [ -f "$env" ] && grep -q "$var" "$env" && found=1
  done
  [ "$found" -eq 1 ] || fail "env var '$var' in $README not found in docker-compose(.dev).yml or .env.example"
done <<< "$env_vars"

# Relative links in the README setup section must resolve.
readme_targets="$(awk '/^```/{f=!f; next} !f' "$README" | grep -oE '\]\([^)]+\)' | sed -E 's/^\]\(//; s/\)$//' || true)"
while IFS= read -r t; do
  [ -z "$t" ] && continue
  case "$t" in http://*|https://*|\#*|mailto:*) continue ;; esac
  [ -e "${t%%#*}" ] || fail "broken link in $README: $t"
done <<< "$readme_targets"

if [ "$failures" -eq 0 ]; then
  echo "Setup docs check passed."
fi
exit "$failures"
