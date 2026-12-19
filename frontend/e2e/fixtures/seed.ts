/**
 * #963 – Backwards-compatibility re-export shim.
 *
 * All exports previously defined in this file now live in `../test-utils`.
 * This file re-exports everything so existing import paths continue to work
 * during the migration period.
 *
 * Prefer importing directly from `../test-utils` in new tests.
 */

export {
  clearLocalStorageAuth,
  defaultParticipant,
  defaultWaste,
  dismissNotifications,
  type MockParticipant,
  type MockWaste,
  type SeedApiOptions,
  seedApiRoutes,
  seedLocalStorageAuth,
  seedWalletConnection,
  TEST_CONTRACT_ID,
  TEST_WALLET_ADDRESS,
  waitForAppReady
} from '../test-utils'
