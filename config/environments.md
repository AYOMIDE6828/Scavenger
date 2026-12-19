# Environment Configuration

## Single source of truth

The **indexer** declares every environment variable it reads in one typed
schema: [`indexer/src/config/index.ts`](../indexer/src/config/index.ts)
(built on the helpers in `indexer/src/config/env-schema.ts`). Nothing else in
the indexer may read `process.env` (enforced by
`indexer/tests/no-direct-process-env.test.ts`).

The tables below mirror that schema. If they disagree with the code, the code
wins and this file must be updated in the same change. Every variable in
[`indexer/.env.example`](../indexer/.env.example) must also appear here.

Invalid values never crash the process and never produce `NaN`: they fall back
to the default and `validateConfig()` logs a `[config]` warning at startup.

## Variables

| Variable                   | Type                                   | Required | Default                                      |
| -------------------------- | -------------------------------------- | -------- | -------------------------------------------- |
| `DATABASE_URL`             | string (PostgreSQL URL)                | yes      | `postgresql://localhost/scavenger`           |
| `CONTRACT_ID`              | string (Soroban address)               | yes      | `""`                                         |
| `STELLAR_NETWORK`          | string                                 | no       | `testnet`                                    |
| `STELLAR_RPC_URL`          | string (URL)                           | no       | `https://soroban-testnet.stellar.org`        |
| `START_LEDGER`             | integer ≥ 0                            | no       | `0`                                          |
| `POLL_INTERVAL_MS`         | integer ≥ 1                            | no       | `5000`                                       |
| `API_PORT`                 | integer 1–65535                        | no       | `3001`                                       |
| `API_HOST`                 | string                                 | no       | `0.0.0.0`                                    |
| `DB_MAX_CONNECTIONS`       | integer ≥ 1                            | no       | `20`                                         |
| `DB_MIN_CONNECTIONS`       | integer ≥ 0                            | no       | `2`                                          |
| `DB_IDLE_TIMEOUT_MS`       | integer ≥ 0 (ms)                       | no       | `30000`                                      |
| `DB_IDLE_TIMEOUT`          | integer ≥ 0 (ms), alias                | no       | used only when `DB_IDLE_TIMEOUT_MS` is unset |
| `DB_CONNECTION_TIMEOUT_MS` | integer ≥ 0 (ms)                       | no       | `5000`                                       |
| `DB_STATEMENT_TIMEOUT_MS`  | integer ≥ 0 (ms)                       | no       | `30000`                                      |
| `SLOW_QUERY_THRESHOLD`     | integer ≥ 0 (ms)                       | no       | `100`                                        |
| `BATCH_SIZE`               | integer ≥ 1                            | no       | `100`                                        |
| `LOG_LEVEL`                | `debug` \| `info` \| `warn` \| `error` | no       | `info`                                       |
| `LOG_FORMAT`               | `json` \| `pretty`                     | no       | `json`                                       |

Naming rules: variables are `SCREAMING_SNAKE_CASE`; durations in milliseconds
carry an `_MS` suffix (`DB_IDLE_TIMEOUT` is a legacy alias that predates the
suffix rule and is kept for compatibility).

## Per-environment values

These are the values to use for each deployment tier. Only variables from the
table above are listed.

### Development

```
DATABASE_URL=postgresql://dev_user:dev_pass@localhost:5432/scavenger_dev
CONTRACT_ID=<local contract id>
STELLAR_NETWORK=testnet
STELLAR_RPC_URL=https://soroban-testnet.stellar.org
LOG_LEVEL=debug
LOG_FORMAT=pretty
```

### Staging

```
DATABASE_URL=postgresql://staging_user:***@db-staging.internal:5432/scavenger_staging
CONTRACT_ID=<staging contract id>
STELLAR_NETWORK=testnet
LOG_LEVEL=info
LOG_FORMAT=json
DB_MAX_CONNECTIONS=20
```

### Production

```
DATABASE_URL=postgresql://prod_user:***@db-prod.internal:5432/scavenger
CONTRACT_ID=<production contract id>
STELLAR_NETWORK=mainnet
LOG_LEVEL=warn
LOG_FORMAT=json
DB_MAX_CONNECTIONS=50
```

## Secrets management

Secrets (passwords, API keys) are never committed. Values shown as `***` above
are placeholders.

- **Dev**: `.env.local` (git-ignored)
- **Staging**: AWS Secrets Manager / HashiCorp Vault
- **Production**: HashiCorp Vault with automated rotation

## Scope

This file covers the indexer schema. The backend (Rust) and frontend (`VITE_*`)
read their own variables; their examples live in the root `.env.example`
(backend) and `frontend/.env.example`.
