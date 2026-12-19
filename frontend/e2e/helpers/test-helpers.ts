/**
 * #963 – Backwards-compatibility re-export shim.
 *
 * All classes and helpers previously defined in this file now live in
 * `../test-utils`.  Existing specs that import from this path continue to
 * work without changes.
 *
 * Prefer importing directly from `../test-utils` in new tests.
 */

export {
  assertTextContains,
  assertVisible,
  collectConsoleErrors,
  downloadFile,
  fillRegistrationForm,
  fillWasteForm,
  getMemoryUsage,
  measurePageLoad,
  measureRenderTime,
  mockDateTime,
  mockGeolocation,
  navigateTo,
  PerformanceHelpers,
  tabThrough,
  takeScreenshot,
  TestDataFactory,
  TestHelpers,
  verifyNotification,
  verifyTableHasRows,
  VisualRegressionHelpers,
  waitForApiResponse,
  waitForLoadingComplete,
  waitForTransaction
} from '../test-utils'
