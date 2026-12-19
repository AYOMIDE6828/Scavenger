/**
 * Deterministic test-data factories for users, waste items, and rewards (#1906).
 *
 * Import these builders instead of writing inline fixture objects so that
 * related tests share identical, stable data shapes.  Override only the fields
 * that matter for a given test case.
 *
 * @example
 * ```ts
 * import { buildUser, buildWaste, buildReward } from '@/test-utils/factories'
 *
 * const admin = buildUser({ role: 'admin', name: 'Admin User' })
 * const plastic = buildWaste({ wasteType: 'plastic', weight: 500 })
 * const reward = buildReward({ amount: 250, recipientAddress: admin.address })
 * ```
 */

// ── User / Participant ────────────────────────────────────────────────────────

export interface UserFixture {
  address: string
  name: string
  role: string
  latitude: number
  longitude: number
  registeredAt: number
  isActive: boolean
}

export function buildUser(overrides: Partial<UserFixture> = {}): UserFixture {
  return {
    address: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
    name: 'Alice Recycler',
    role: 'collector',
    latitude: 40_712_800,
    longitude: -74_006_000,
    registeredAt: 1_700_000_000,
    isActive: true,
    ...overrides
  }
}

/** A verified admin user. */
export function buildAdminUser(overrides: Partial<UserFixture> = {}): UserFixture {
  return buildUser({ role: 'admin', name: 'Admin User', ...overrides })
}

/** An inactive (deregistered) user. */
export function buildInactiveUser(overrides: Partial<UserFixture> = {}): UserFixture {
  return buildUser({ isActive: false, ...overrides })
}

// ── Waste item ────────────────────────────────────────────────────────────────

export interface WasteFixture {
  id: bigint
  owner: string
  wasteType: string
  weight: bigint
  verified: boolean
  status: string
  latitude: number
  longitude: number
  createdAt: number
}

export function buildWaste(overrides: Partial<WasteFixture> = {}): WasteFixture {
  return {
    id: 1n,
    owner: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
    wasteType: 'plastic',
    weight: 1_000n,
    verified: false,
    status: 'pending',
    latitude: 40_712_800,
    longitude: -74_006_000,
    createdAt: 1_700_000_000,
    ...overrides
  }
}

/** A verified plastic waste item. */
export function buildVerifiedWaste(overrides: Partial<WasteFixture> = {}): WasteFixture {
  return buildWaste({ verified: true, status: 'verified', ...overrides })
}

/** A waste item with a specific type and weight. */
export function buildWasteOf(
  wasteType: string,
  weight: bigint,
  overrides: Partial<WasteFixture> = {}
): WasteFixture {
  return buildWaste({ wasteType, weight, ...overrides })
}

// ── Reward ────────────────────────────────────────────────────────────────────

export interface RewardFixture {
  id: bigint
  recipientAddress: string
  amount: bigint
  wasteId: bigint
  incentiveId: bigint
  rewardedAt: number
}

export function buildReward(overrides: Partial<RewardFixture> = {}): RewardFixture {
  return {
    id: 1n,
    recipientAddress: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
    amount: 100n,
    wasteId: 1n,
    incentiveId: 1n,
    rewardedAt: 1_700_000_000,
    ...overrides
  }
}

/** A large reward (> 1 000 points). */
export function buildLargeReward(overrides: Partial<RewardFixture> = {}): RewardFixture {
  return buildReward({ amount: 5_000n, ...overrides })
}
