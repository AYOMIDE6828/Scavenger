#!/bin/sh
# One-shot Elasticsearch bootstrap for the logging profile (docker-compose.yml, service `es-setup`).
#
#   1. Waits until Elasticsearch answers on its cluster health endpoint.
#   2. Registers the retention policy from config/ilm-policy.json.
#   3. Creates an index template so every scavngr-* index uses that policy.
#
# Environment:
#   ES_URL       Elasticsearch base URL (default: http://elasticsearch:9200)
#   POLICY_FILE  ILM policy document    (default: /config/ilm-policy.json)
set -eu

ES_URL="${ES_URL:-http://elasticsearch:9200}"
POLICY_FILE="${POLICY_FILE:-/config/ilm-policy.json}"
POLICY_NAME="scavngr-logs"

echo "Waiting for Elasticsearch at ${ES_URL}..."
attempts=0
until curl -sf "${ES_URL}/_cluster/health" >/dev/null; do
  attempts=$((attempts + 1))
  if [ "$attempts" -ge 60 ]; then
    echo "Elasticsearch did not become ready in time." >&2
    exit 1
  fi
  sleep 2
done

echo "Registering ILM policy ${POLICY_NAME}..."
curl -sf -X PUT "${ES_URL}/_ilm/policy/${POLICY_NAME}" \
  -H 'Content-Type: application/json' \
  --data-binary "@${POLICY_FILE}" >/dev/null

echo "Creating index template for scavngr-* indices..."
curl -sf -X PUT "${ES_URL}/_index_template/${POLICY_NAME}" \
  -H 'Content-Type: application/json' \
  -d "{\"index_patterns\":[\"scavngr-*\"],\"template\":{\"settings\":{\"index.lifecycle.name\":\"${POLICY_NAME}\"}}}" \
  >/dev/null

echo "Elasticsearch setup complete."
