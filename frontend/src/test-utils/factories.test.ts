/**
 * Tests for the deterministic test-data factories (#1906).
 */
import { describe, it, expect } from 'vitest'

import {
  buildUser,
  buildAdminUser,
  buildInactiveUser,
  buildWaste,
  buildVerifiedWaste,
  buildWasteOf,
  buildReward,
  buildLargeReward
} from './factories'

// ── User factories ────────────────────────────────────────────────────────────

describe('buildUser', () => {
  it('returns stable defaults', () => {
    const u = buildUser()
    expect(u.role).toBe('collector')
    expect(u.isActive).toBe(true)
    expect(typeof u.address).toBe('string')
    expect(u.address.length).toBeGreaterThan(0)
  })

  it('applies overrides', () => {
    const u = buildUser({ name: 'Bob', role: 'manufacturer' })
    expect(u.name).toBe('Bob')
    expect(u.role).toBe('manufacturer')
    // Unchanged fields keep defaults.
    expect(u.isActive).toBe(true)
  })

  it('is deterministic — two calls with same overrides produce identical objects', () => {
    expect(buildUser({ name: 'Same' })).toEqual(buildUser({ name: 'Same' }))
  })
})

describe('buildAdminUser', () => {
  it('has role admin', () => {
    expect(buildAdminUser().role).toBe('admin')
  })

  it('still accepts further overrides', () => {
    expect(buildAdminUser({ name: 'SuperAdmin' }).name).toBe('SuperAdmin')
  })
})

describe('buildInactiveUser', () => {
  it('has isActive false', () => {
    expect(buildInactiveUser().isActive).toBe(false)
  })
})

// ── Waste factories ───────────────────────────────────────────────────────────

describe('buildWaste', () => {
  it('returns stable defaults', () => {
    const w = buildWaste()
    expect(w.wasteType).toBe('plastic')
    expect(w.verified).toBe(false)
    expect(w.status).toBe('pending')
    expect(w.weight).toBeGreaterThan(0n)
  })

  it('applies overrides', () => {
    const w = buildWaste({ wasteType: 'metal', weight: 500n })
    expect(w.wasteType).toBe('metal')
    expect(w.weight).toBe(500n)
    // Unchanged fields keep defaults.
    expect(w.verified).toBe(false)
  })

  it('is deterministic', () => {
    expect(buildWaste()).toEqual(buildWaste())
  })
})

describe('buildVerifiedWaste', () => {
  it('is verified with status "verified"', () => {
    const w = buildVerifiedWaste()
    expect(w.verified).toBe(true)
    expect(w.status).toBe('verified')
  })
})

describe('buildWasteOf', () => {
  it('sets wasteType and weight', () => {
    const w = buildWasteOf('glass', 250n)
    expect(w.wasteType).toBe('glass')
    expect(w.weight).toBe(250n)
  })

  it('still accepts further overrides', () => {
    const w = buildWasteOf('paper', 100n, { status: 'approved' })
    expect(w.status).toBe('approved')
  })
})

// ── Reward factories ──────────────────────────────────────────────────────────

describe('buildReward', () => {
  it('returns stable defaults', () => {
    const r = buildReward()
    expect(r.amount).toBe(100n)
    expect(r.wasteId).toBe(1n)
    expect(r.incentiveId).toBe(1n)
  })

  it('applies overrides', () => {
    const r = buildReward({ amount: 999n, recipientAddress: 'GCUSTOM' })
    expect(r.amount).toBe(999n)
    expect(r.recipientAddress).toBe('GCUSTOM')
    // Unchanged fields keep defaults.
    expect(r.wasteId).toBe(1n)
  })

  it('is deterministic', () => {
    expect(buildReward()).toEqual(buildReward())
  })
})

describe('buildLargeReward', () => {
  it('has amount greater than 1000', () => {
    expect(buildLargeReward().amount).toBeGreaterThan(1_000n)
  })
})
