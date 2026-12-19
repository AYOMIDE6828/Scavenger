#!/usr/bin/env node
/**
 * Performance budget gate for the hot endpoints.
 *
 * Compares measured per-endpoint results against the budgets in
 * performance/budgets.json and reports every metric that exceeds its budget.
 * It has no dependencies and needs no running server, so the same results
 * file always produces the same verdict on any machine.
 *
 * Usage:
 *   node performance/check-budgets.mjs <results.json> [--budgets <budgets.json>]
 *
 * Results file shape (values in milliseconds, error_rate_pct in percent):
 *   {
 *     "endpoints": {
 *       "<endpoint name from budgets.json>": {
 *         "avg_ms": 210, "p95_ms": 320, "p99_ms": 610, "error_rate_pct": 0.4
 *       }
 *     }
 *   }
 *
 * Exit codes: 0 = all budgets met, 1 = a budget was exceeded or a measurement
 * is missing, 2 = invalid input.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export const DEFAULT_BUDGETS_PATH = fileURLToPath(new URL('./budgets.json', import.meta.url))

/**
 * Validates the budgets document and returns the list of problems found.
 * An empty array means the document is well formed.
 */
export function validateBudgets(doc) {
  const problems = []
  if (!doc || typeof doc !== 'object' || !doc.endpoints || typeof doc.endpoints !== 'object') {
    return ['budgets document must contain an "endpoints" object']
  }
  const names = Object.keys(doc.endpoints)
  if (names.length === 0) problems.push('budgets document defines no endpoints')
  for (const name of names) {
    const budgets = doc.endpoints[name]?.budgets
    if (!budgets || typeof budgets !== 'object') {
      problems.push(`${name}: missing "budgets" object`)
      continue
    }
    for (const metric of ['avg_ms', 'p95_ms', 'p99_ms', 'error_rate_pct']) {
      const value = budgets[metric]
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        problems.push(`${name}: budget "${metric}" must be a non-negative number`)
      }
    }
    if (
      typeof budgets.p95_ms === 'number' &&
      typeof budgets.p99_ms === 'number' &&
      budgets.p95_ms > budgets.p99_ms
    ) {
      problems.push(
        `${name}: p95_ms budget (${budgets.p95_ms}) exceeds p99_ms budget (${budgets.p99_ms})`
      )
    }
  }
  return problems
}

/**
 * Compares measured results with the budgets.
 *
 * Returns { passed, violations } where each violation is a plain object so
 * callers and tests can assert on it. A budget is met when the measured value
 * is less than or equal to it. Endpoints without a measurement are violations
 * too, so a silently skipped endpoint cannot pass the gate.
 */
export function checkBudgets(budgetsDoc, results) {
  const violations = []
  const measuredEndpoints = results?.endpoints ?? {}

  for (const [name, entry] of Object.entries(budgetsDoc.endpoints)) {
    const measured = measuredEndpoints[name]
    if (!measured) {
      violations.push({ endpoint: name, metric: null, reason: 'no measurement recorded' })
      continue
    }
    for (const [metric, budget] of Object.entries(entry.budgets)) {
      const value = measured[metric]
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        violations.push({ endpoint: name, metric, reason: 'metric missing from measurement' })
      } else if (value > budget) {
        violations.push({ endpoint: name, metric, measured: value, budget })
      }
    }
  }

  return { passed: violations.length === 0, violations }
}

/** Formats one violation as a single human-readable line. */
export function describeViolation(v) {
  if (v.metric === null) return `${v.endpoint}: ${v.reason}`
  if (v.measured === undefined) return `${v.endpoint}: ${v.metric} ${v.reason}`
  return `${v.endpoint}: ${v.metric} ${v.measured} exceeds budget ${v.budget}`
}

function readJson(path, label) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (err) {
    throw Object.assign(new Error(`Cannot read ${label} at ${path}: ${err.message}`), {
      exitCode: 2
    })
  }
}

function main(argv) {
  const args = argv.slice(2)
  const budgetsFlag = args.indexOf('--budgets')
  let budgetsPath = DEFAULT_BUDGETS_PATH
  if (budgetsFlag !== -1) {
    budgetsPath = resolve(args[budgetsFlag + 1] ?? '')
    args.splice(budgetsFlag, 2)
  }
  const [resultsPath] = args
  if (!resultsPath) {
    console.error(
      'Usage: node performance/check-budgets.mjs <results.json> [--budgets <budgets.json>]'
    )
    return 2
  }

  const budgetsDoc = readJson(budgetsPath, 'budgets')
  const problems = validateBudgets(budgetsDoc)
  if (problems.length > 0) {
    console.error('Invalid budgets document:')
    for (const p of problems) console.error(`  - ${p}`)
    return 2
  }

  const results = readJson(resultsPath, 'results')
  const { passed, violations } = checkBudgets(budgetsDoc, results)
  const count = Object.keys(budgetsDoc.endpoints).length

  if (passed) {
    console.log(`All performance budgets met for ${count} endpoint(s).`)
    return 0
  }
  console.error(`Performance budget check failed (${violations.length} violation(s)):`)
  for (const v of violations) console.error(`  - ${describeViolation(v)}`)
  return 1
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    process.exitCode = main(process.argv)
  } catch (err) {
    console.error(err.message)
    process.exitCode = err.exitCode ?? 2
  }
}
