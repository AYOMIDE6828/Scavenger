/**
 * RuleTester suites for the custom ESLint rules in the root `eslint-rules/` directory (issue #1930).
 *
 * The rules are CommonJS modules outside the frontend root, so they are loaded
 * through `createRequire`. ESLint's RuleTester picks up the global `describe`
 * and `it` from vitest (`globals: true`), so each case appears as its own test.
 */
import { createRequire } from 'node:module'

const requireCjs = createRequire(import.meta.url)

interface RuleTesterInstance {
  run: (name: string, rule: unknown, tests: unknown) => void
}

const { RuleTester } = requireCjs('eslint') as {
  RuleTester: new (config: object) => RuleTesterInstance
}

// eslint-disable-next-line no-restricted-imports -- justified: CJS rule files live outside frontend/ and have no alias.
const errorMessageFormat = requireCjs('../../../eslint-rules/error-message-format.js')
// eslint-disable-next-line no-restricted-imports -- justified: CJS rule files live outside frontend/ and have no alias.
const noOnlyTests = requireCjs('../../../eslint-rules/no-only-tests.js')

const tester = new RuleTester({
  parserOptions: { ecmaVersion: 2022, sourceType: 'module' }
})

const LOWERCASE_AND_PERIOD =
  'Error message format issues: Message must start with a capital letter; Message must end with a period'

tester.run('error-message-format', errorMessageFormat, {
  valid: [
    "throw new Error('Something failed while submitting the material.');",
    "throw new AppError('Participant address is not registered on-chain.');",
    // Only literal messages are checked; variables and templates are skipped.
    "const msg = 'lower case'; throw new Error(msg);",
    'throw new Error(`lower case`);',
    // Other constructors are not part of the convention.
    "throw new TypeError('lower case');",
    // No message argument at all.
    'throw new Error();'
  ],
  invalid: [
    {
      code: "throw new Error('something failed');",
      errors: [{ message: LOWERCASE_AND_PERIOD }],
      output: "throw new Error('Something failed.');"
    },
    {
      code: "throw new Error('Something failed');",
      errors: [{ message: 'Error message format issues: Message must end with a period' }],
      output: "throw new Error('Something failed.');"
    },
    {
      code: 'throw new Error("lower case message");',
      errors: [{ message: LOWERCASE_AND_PERIOD }],
      output: 'throw new Error("Lower case message.");'
    },
    {
      code: "throw new AppError('Participant missing');",
      errors: [{ message: 'Error message format issues: Message must end with a period' }],
      output: "throw new AppError('Participant missing.');"
    },
    {
      // Vague wording needs a human rewrite, so no fix is offered.
      code: "throw new Error('error');",
      errors: [
        {
          message:
            'Error message format issues: Message must start with a capital letter; Message must end with a period; Message may be too vague'
        }
      ],
      output: null
    },
    {
      // Escape sequences are reported but never rewritten.
      code: "throw new Error('it\\'s broken');",
      errors: [{ message: LOWERCASE_AND_PERIOD }],
      output: null
    }
  ]
})

const TEST_HOOKS = ['describe', 'context', 'suite', 'it', 'test', 'specify']

tester.run('no-only-tests', noOnlyTests, {
  valid: [
    "it('runs', () => {});",
    "describe.skip('suite', () => {});",
    // Not a test hook, so `.only` is allowed here.
    "expect.only('value');",
    'const only = 1;',
    // Computed access is not matched by the rule (documented limitation).
    "it['only']('runs', () => {});"
  ],
  invalid: TEST_HOOKS.map((hook) => ({
    code: `${hook}.only('suite', () => {});`,
    errors: [
      {
        message: `\`${hook}.only\` is not allowed — remove it before committing.`,
        type: 'Identifier'
      }
    ]
  }))
})
