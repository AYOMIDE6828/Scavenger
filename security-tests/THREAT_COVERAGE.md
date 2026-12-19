# Security Test Threat Coverage

Maps each threat category to the test file(s) that exercise it. Update this
file when a test file is added, removed, or renamed.

Run requirements: the suite calls a live API (`API_URL`, default
`http://localhost:3000/api`). Without a running backend, request-based tests
fail with connection errors rather than asserting on behaviour.

## Assertion conventions

- Rejected input must return a client error (typically `400`), never `500`.
- A success response to a malicious payload must not be a server error
  (`status < 500`).
- Conditional checks must fail explicitly when the unsafe outcome occurs
  (for example, a mutation accepted while the contract is paused).
- Tests must not use placeholder assertions such as `expect(true).toBe(true)`.

## Coverage map

| Threat category                                                                                  | Test file                            | Describe blocks                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------ | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Broken access control (RBAC, paused state, deactivated and deregistered actors, role escalation) | `access-control.test.ts`             | RBAC Matrix (Recycler, Collector, Manufacturer), Valid/Invalid Transfer Paths, Admin-Only, Contract Paused, Deactivated Incentive/Waste, Deregistered Participant, Role Escalation |
| Authorization bypass                                                                             | `authorization-bypass.test.ts`       | Non-Admin on Admin endpoints, Role Confusion, Deregistered Participant, Waste Ownership, Private Data, Role Escalation, Deactivated Waste, Token Manipulation                      |
| Broken authentication                                                                            | `broken-authentication.test.ts`      | Missing auth, invalid tokens, expired tokens, wallet-based bypass, session security                                                                                                |
| IDOR / object-level authorization                                                                | `idor.test.ts`                       | Waste, participant and incentive ownership; endpoint enumeration                                                                                                                   |
| Injection (SQL/ORM, XSS, command, path traversal, header) and input validation                   | `injection-input-validation.test.ts` | SQL/ORM, XSS, command injection, malformed JSON and type confusion, oversized and boundary inputs, path traversal, header injection                                                |
| CSRF, rate limiting, API security, general input validation                                      | `security.test.ts`                   | CSRF Protection, Authentication/Authorization, Rate Limiting, API Security, Input Validation                                                                                       |
| Integer overflow and boundary arithmetic                                                         | `integer-overflow.test.ts`           | Weight, reward points, budget, waste ID wraparound, coordinate extremes, batch weight summing                                                                                      |
| Reentrancy and race conditions                                                                   | `reentrancy.test.ts`                 | Concurrent transfers, verify/transfer race, batch atomicity, incentive distribution, concurrent registrations                                                                      |
| Timestamp manipulation                                                                           | `timestamp-manipulation.test.ts`     | Future-dated submissions, backdated transfers, expiration bypass, reward timing, transaction replay                                                                                |

## Deliberate de-duplication

- Injection and input-validation cases live only in
  `injection-input-validation.test.ts`. The former `input-validation.test.ts`
  repeated its cases and has been removed.
- SQL and XSS cases live only in `injection-input-validation.test.ts`, which
  covers a broader payload set than the removed blocks in `security.test.ts`.

## Known gaps

- Coverage is measured per threat, not by line coverage. The 85% line-coverage
  target in the tracking issue does not apply to HTTP-level tests; contract
  unit tests live under `stellar-contract/`.
