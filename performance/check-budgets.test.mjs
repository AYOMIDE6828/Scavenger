import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  DEFAULT_BUDGETS_PATH,
  checkBudgets,
  describeViolation,
  validateBudgets
} from './check-budgets.mjs'

const budgets = JSON.parse(readFileSync(DEFAULT_BUDGETS_PATH, 'utf8'))
const sample = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('./fixtures/hot-endpoints-sample.json', import.meta.url)),
    'utf8'
  )
)

const ENDPOINTS = Object.keys(budgets.endpoints)

function measurementFor(name, overrides = {}) {
  return { ...sample.endpoints[name], ...overrides }
}

function resultsWith(overrides) {
  const endpoints = {}
  for (const name of ENDPOINTS) endpoints[name] = measurementFor(name)
  return { endpoints: { ...endpoints, ...overrides } }
}

test('committed budgets document is well formed', () => {
  assert.deepEqual(validateBudgets(budgets), [])
})

test('every hot endpoint has a budget for each tracked metric', () => {
  assert.equal(ENDPOINTS.length, 7)
  for (const name of ENDPOINTS) {
    assert.deepEqual(Object.keys(budgets.endpoints[name].budgets).sort(), [
      'avg_ms',
      'error_rate_pct',
      'p95_ms',
      'p99_ms'
    ])
  }
})

test('budgets match the critical thresholds in hot-endpoints-thresholds.json', () => {
  const source = JSON.parse(
    readFileSync(fileURLToPath(new URL('./hot-endpoints-thresholds.json', import.meta.url)), 'utf8')
  )
  for (const endpoint of source.hot_endpoints) {
    const b = budgets.endpoints[endpoint.name].budgets
    assert.equal(b.p95_ms, endpoint.thresholds.p95_ms.critical, `${endpoint.name} p95`)
    assert.equal(b.p99_ms, endpoint.thresholds.p99_ms.critical, `${endpoint.name} p99`)
    assert.equal(b.avg_ms, endpoint.thresholds.avg_ms.critical, `${endpoint.name} avg`)
    assert.equal(
      b.error_rate_pct,
      endpoint.thresholds.error_rate_pct.critical,
      `${endpoint.name} error rate`
    )
  }
})

test('validateBudgets reports malformed budget documents', () => {
  assert.match(validateBudgets({})[0], /endpoints/)
  assert.match(validateBudgets({ endpoints: {} })[0], /no endpoints/)
  const missing = validateBudgets({ endpoints: { a: {} } })
  assert.match(missing[0], /missing "budgets"/)
  const negative = validateBudgets({
    endpoints: { a: { budgets: { avg_ms: -1, p95_ms: 1, p99_ms: 2, error_rate_pct: 1 } } }
  })
  assert.match(negative[0], /avg_ms/)
  const inverted = validateBudgets({
    endpoints: { a: { budgets: { avg_ms: 1, p95_ms: 900, p99_ms: 800, error_rate_pct: 1 } } }
  })
  assert.match(inverted[0], /exceeds p99_ms/)
})

test('the committed sample results meet every budget', () => {
  const { passed, violations } = checkBudgets(budgets, sample)
  assert.equal(passed, true, violations.map(describeViolation).join('; '))
})

test('a value exactly at its budget passes, one above it fails', () => {
  const atBudget = resultsWith({
    list_wastes: measurementFor('list_wastes', {
      p95_ms: budgets.endpoints.list_wastes.budgets.p95_ms
    })
  })
  assert.equal(checkBudgets(budgets, atBudget).passed, true)

  const overBudget = resultsWith({
    list_wastes: measurementFor('list_wastes', {
      p95_ms: budgets.endpoints.list_wastes.budgets.p95_ms + 1
    })
  })
  const { passed, violations } = checkBudgets(budgets, overBudget)
  assert.equal(passed, false)
  assert.deepEqual(violations, [
    {
      endpoint: 'list_wastes',
      metric: 'p95_ms',
      measured: budgets.endpoints.list_wastes.budgets.p95_ms + 1,
      budget: budgets.endpoints.list_wastes.budgets.p95_ms
    }
  ])
})

test('an endpoint with no measurement is a violation', () => {
  const results = resultsWith({})
  delete results.endpoints.search
  const { passed, violations } = checkBudgets(budgets, results)
  assert.equal(passed, false)
  assert.deepEqual(violations, [
    { endpoint: 'search', metric: null, reason: 'no measurement recorded' }
  ])
})

test('a metric missing from a measurement is a violation', () => {
  const measurement = measurementFor('cache_metrics')
  delete measurement.p99_ms
  const { violations } = checkBudgets(budgets, resultsWith({ cache_metrics: measurement }))
  assert.deepEqual(violations, [
    { endpoint: 'cache_metrics', metric: 'p99_ms', reason: 'metric missing from measurement' }
  ])
})

test('error-rate regressions are reported with their metric name', () => {
  const { violations } = checkBudgets(
    budgets,
    resultsWith({ audit_logs: measurementFor('audit_logs', { error_rate_pct: 9 }) })
  )
  assert.equal(violations.length, 1)
  assert.equal(violations[0].metric, 'error_rate_pct')
  assert.equal(
    describeViolation(violations[0]),
    `audit_logs: error_rate_pct 9 exceeds budget ${budgets.endpoints.audit_logs.budgets.error_rate_pct}`
  )
})
