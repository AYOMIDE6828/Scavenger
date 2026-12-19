# Deprecated Dependencies

Inventory of npm packages that the registry marks as deprecated, as reported by
`pnpm install` (the `deprecated` warnings) and traced with `pnpm why -r`.
Issue #1939.

Re-run the inventory with:

```bash
pnpm install --no-frozen-lockfile 2>&1 | grep -i deprecated
pnpm why -r <package>
```

## Direct dependencies

| Package                                      | Declared in                                                                                      | Status                                                                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `eslint-plugin-simple-import-sort` `^11.0.0` | `frontend`                                                                                       | **Fixed.** Moved to `^12.1.1` (11.x was flagged as a partially broken release).                                                         |
| `eslint` `^8.x`                              | `frontend`, `indexer`, `packages/scavenger-sdk`, `tests/integration`, `security-tests`, `mobile` | **Deferred.** ESLint 8 is end-of-life. Moving to ESLint 9+ flat config touches every workspace and its plugins; tracked as a follow-up. |
| `@react-navigation/bottom-tabs` `6.6.1`      | `mobile`                                                                                         | **Deferred (archived app).** `mobile/src` was archived in #1785. Revival goes through the process in `mobile/README.md`.                |
| `@react-navigation/native` `6.1.18`          | `mobile`                                                                                         | Deferred (archived app), as above.                                                                                                      |
| `@react-navigation/stack` `6.4.1`            | `mobile`                                                                                         | Deferred (archived app), as above.                                                                                                      |
| `@testing-library/react-native` `12.9.0`     | `mobile` (dev)                                                                                   | Deferred (archived app), as above.                                                                                                      |

## Transitive dependencies

These come in through a direct dependency. Fixing them means upgrading that
parent, so each one is listed with its source.

| Package                                                             | Pulled in by                                                                      | Status                                                                                                         |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `@stellar/stellar-base` 12.1.1, 13.1.0                              | `@stellar/stellar-sdk` 12.3.0 (`@scavngr/sdk`, `frontend`) and 13.1.0 (`indexer`) | **Deferred.** Needs a planned `stellar-sdk` upgrade; the SDK is on-chain critical, so it needs its own review. |
| `uuid` 8.3.2                                                        | `@docusaurus/core` via `webpack-dev-server` → `sockjs` (`website`)                | Deferred. Docs-site build tooling; upgrade with the Docusaurus upgrade.                                        |
| `uuid` 10.0.0                                                       | `testcontainers` → `dockerode` (`tests/integration`)                              | Deferred. Moves with `testcontainers`.                                                                         |
| `glob` 7.2.3                                                        | `jest` 29 (`@jest/core`) and `@testing-library/react-native` (mobile)             | Deferred. Moves with Jest.                                                                                     |
| `glob` 10.5.0                                                       | `archiver-utils` → `archiver` → `testcontainers` (`tests/integration`)            | Deferred. Moves with `testcontainers`.                                                                         |
| `glob` 11.1.0                                                       | `workbox-build` → `vite-plugin-pwa` (`frontend`)                                  | Deferred. Moves with `vite-plugin-pwa`.                                                                        |
| `inflight` 1.0.6                                                    | `glob` 7.2.3 (above)                                                              | Deferred. Removed when `glob` 7 is removed.                                                                    |
| `rimraf` 2.6.3, 3.0.2                                               | `temp` → `jscodeshift` → `react-native` (mobile); other tooling                   | Deferred. Archived mobile app.                                                                                 |
| `node-domexception` 1.0.0                                           | `fetch-blob` → `node-fetch` 3 (`security-tests`)                                  | Deferred. Node 18+ ships `DOMException` natively; fix when `fetch-blob` is updated.                            |
| `sudo-prompt` 9.2.1                                                 | `react-native` CLI (mobile)                                                       | Deferred. Archived mobile app.                                                                                 |
| `uglify-es` 3.3.9                                                   | `metro-minify-uglify` (mobile)                                                    | Deferred. Archived mobile app.                                                                                 |
| `metro-react-native-babel-preset` 0.76.5                            | `metro` (mobile)                                                                  | Deferred. Archived mobile app.                                                                                 |
| `@babel/plugin-proposal-*` (8 packages)                             | `babel-preset-fbjs` via `metro-react-native-babel-transformer` (mobile)           | Deferred. Archived mobile app. These plugins are now built into Babel.                                         |
| `@react-navigation/core` 6.4.17, `elements` 1.3.31, `routers` 6.1.9 | `@react-navigation/native` (mobile)                                               | Deferred. Archived mobile app.                                                                                 |
| `@humanwhocodes/config-array` 0.13.0, `object-schema` 2.0.3         | `eslint` 8 (above)                                                                | Deferred. Removed with the ESLint 9 migration.                                                                 |

## Notes

- The mobile workspace is archived (#1785). Its deprecated packages can't be
  upgraded in place without first reviving the app, so they are documented
  here instead of migrated.
- Lockfile drift on `packages/shared` (declared `@scavngr/types`, missing from
  `pnpm-lock.yaml`) was fixed together with this inventory, since it stopped
  `pnpm install --frozen-lockfile` in CI.
