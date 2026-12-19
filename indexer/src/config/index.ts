/**
 * #1159 / #1786 / #1940: Application configuration — the single source of truth
 * for all environment variable reads in the indexer process.
 *
 * Rules:
 *  - Every `process.env.*` access must live in this file.
 *  - Other modules import from `'./config'` (or `'../config'`) and use the
 *    exported `config` object.
 *  - Every variable is declared exactly once in `schema` below. The `.env`
 *    examples and `config/environments.md` must mirror this table.
 *  - `validateConfig()` is called at startup and throws fast if required vars
 *    are missing; it warns about values that fell back to their defaults.
 *
 * ## Environment variables
 *
 * ### Required
 * | Variable          | Description                                  |
 * |-------------------|----------------------------------------------|
 * | `DATABASE_URL`    | PostgreSQL connection string                 |
 * | `CONTRACT_ID`     | Deployed Soroban contract address            |
 *
 * ### Optional
 * | Variable                   | Type                  | Default                             | Description                        |
 * |----------------------------|-----------------------|-------------------------------------|------------------------------------|
 * | `STELLAR_NETWORK`          | string                | `testnet`                           | Stellar network identifier         |
 * | `STELLAR_RPC_URL`          | string                | `https://soroban-testnet.stellar.org` | Soroban / Stellar RPC endpoint   |
 * | `LOG_LEVEL`                | `debug\|info\|warn\|error` | `info`                         | Logging verbosity                  |
 * | `LOG_FORMAT`               | `json\|pretty`        | `json`                              | Log output format                  |
 * | `API_PORT`                 | integer 1–65535       | `3001`                              | HTTP API server port               |
 * | `API_HOST`                 | string                | `0.0.0.0`                           | HTTP API server bind address       |
 * | `START_LEDGER`             | integer ≥ 0           | `0`                                 | Ledger sequence to start from      |
 * | `POLL_INTERVAL_MS`         | integer ≥ 1           | `5000`                              | Stellar poll interval (ms)         |
 * | `DB_MAX_CONNECTIONS`       | integer ≥ 1           | `20`                                | Connection pool max size           |
 * | `DB_MIN_CONNECTIONS`       | integer ≥ 0           | `2`                                 | Connection pool min size           |
 * | `DB_IDLE_TIMEOUT_MS`       | integer ≥ 0           | `30000`                             | Idle connection timeout (ms)       |
 * | `DB_IDLE_TIMEOUT`          | integer ≥ 0           | `30000`                             | Alias for DB_IDLE_TIMEOUT_MS (lower priority) |
 * | `DB_CONNECTION_TIMEOUT_MS` | integer ≥ 0           | `5000`                              | Acquire connection timeout (ms)    |
 * | `DB_STATEMENT_TIMEOUT_MS`  | integer ≥ 0           | `30000`                             | Query statement timeout (ms)       |
 * | `SLOW_QUERY_THRESHOLD`     | integer ≥ 0           | `100`                               | Log queries slower than N ms       |
 * | `BATCH_SIZE`               | integer ≥ 1           | `100`                               | Event processing batch size        |
 *
 * Invalid values never throw and never produce `NaN`: they fall back to the
 * default and are reported by `validateConfig()` as a startup warning.
 */

import { int, oneOf, parseSchema, str } from './env-schema'
import type { EnvIssue, EnvSource } from './env-schema'

export const DEFAULT_DATABASE_URL = 'postgresql://localhost/scavenger'
export const DEFAULT_RPC_URL = 'https://soroban-testnet.stellar.org'

/** The single typed schema: one entry per environment variable. */
export const schema = {
  database: {
    url: str('DATABASE_URL', DEFAULT_DATABASE_URL),
    maxConnections: int('DB_MAX_CONNECTIONS', 20, { min: 1 }),
    minConnections: int('DB_MIN_CONNECTIONS', 2, { min: 0 }),
    // DB_IDLE_TIMEOUT_MS takes precedence over the DB_IDLE_TIMEOUT alias
    idleTimeoutMs: int(['DB_IDLE_TIMEOUT_MS', 'DB_IDLE_TIMEOUT'], 30000, { min: 0 }),
    connectionTimeoutMs: int('DB_CONNECTION_TIMEOUT_MS', 5000, { min: 0 }),
    statementTimeoutMs: int('DB_STATEMENT_TIMEOUT_MS', 30000, { min: 0 })
  },
  stellar: {
    network: str('STELLAR_NETWORK', 'testnet'),
    rpcUrl: str('STELLAR_RPC_URL', DEFAULT_RPC_URL),
    contractId: str('CONTRACT_ID', '')
  },
  logging: {
    level: oneOf('LOG_LEVEL', ['debug', 'info', 'warn', 'error'] as const, 'info'),
    format: oneOf('LOG_FORMAT', ['json', 'pretty'] as const, 'json')
  },
  performance: {
    slowQueryThreshold: int('SLOW_QUERY_THRESHOLD', 100, { min: 0 }),
    batchSize: int('BATCH_SIZE', 100, { min: 1 })
  },
  server: {
    apiPort: int('API_PORT', 3001, { min: 1, max: 65535 }),
    apiHost: str('API_HOST', '0.0.0.0')
  },
  indexer: {
    startLedger: int('START_LEDGER', 0, { min: 0 }),
    pollIntervalMs: int('POLL_INTERVAL_MS', 5000, { min: 1 })
  }
} as const

/** Parse an environment snapshot against the schema without touching process.env. */
export function loadConfig(env: EnvSource) {
  return parseSchema(schema, env)
}

const loaded = loadConfig(process.env)

/** Typed, validated configuration for the whole indexer process. */
export const config = loaded.value

/** Values that were invalid and fell back to their defaults at load time. */
const startupIssues: EnvIssue[] = loaded.issues

/**
 * Validates that all required environment variables are present.
 * Throws an `Error` at startup if any required variable is missing, and
 * warns about every value that was replaced by its default.
 */
export function validateConfig(): void {
  if (!config.stellar.contractId) {
    throw new Error(
      'CONTRACT_ID environment variable is required. ' +
        'Set it to the deployed Soroban contract address.'
    )
  }
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL environment variable is required. ' +
        'Set it to a PostgreSQL connection string.'
    )
  }
  for (const issue of startupIssues) {
    console.warn(`[config] ${issue.variable}: ${issue.message}`)
  }
}
