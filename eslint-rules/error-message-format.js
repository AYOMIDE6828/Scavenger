/**
 * Enforce a consistent format for `new Error(…)` and `new AppError(…)` messages.
 *
 * Rules:
 *   1. The message must start with a capital letter.
 *   2. The message must end with a period.
 *   3. Short messages (fewer than 30 characters) matching a vague pattern
 *      (`error`, `something went wrong`, `unexpected`) are flagged.
 *
 * Rules 1 and 2 are auto-fixable (`eslint --fix`). Rule 3 needs better wording
 * from the author, so it is reported without a fix. Literals containing escape
 * sequences are reported but never rewritten, so the raw source stays intact.
 */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Enforce consistent error message format',
      category: 'Stylistic Issues',
      recommended: true
    },
    fixable: 'code',
    schema: []
  },
  create(context) {
    const vaguePatterns = [/error/i, /something went wrong/i, /unexpected/i]

    /**
     * Builds a fixer that capitalises the first character and appends a period.
     * Returns null when the literal cannot be rewritten safely.
     */
    function buildFix(node, { startsLowercase, missingPeriod }) {
      const raw = node.raw
      const body = raw.slice(1, -1)

      if (body.includes('\\')) return null

      let fixed = body
      if (startsLowercase) fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1)
      if (missingPeriod) fixed += '.'

      const quote = raw.charAt(0)
      return (fixer) => fixer.replaceText(node, `${quote}${fixed}${quote}`)
    }

    function checkMessage(node, message) {
      if (!message || typeof message !== 'string') return

      const issues = []
      const startsLowercase = message.length > 0 && message[0] !== message[0].toUpperCase()
      const missingPeriod = message.length > 0 && !message.endsWith('.')
      let vague = false

      if (startsLowercase) {
        issues.push('Message must start with a capital letter')
      }

      if (missingPeriod) {
        issues.push('Message must end with a period')
      }

      for (const pattern of vaguePatterns) {
        if (pattern.test(message) && message.length < 30) {
          issues.push('Message may be too vague')
          vague = true
          break
        }
      }

      if (issues.length === 0) return

      const fix = vague ? null : buildFix(node, { startsLowercase, missingPeriod })

      context.report({
        node,
        message: `Error message format issues: ${issues.join('; ')}`,
        ...(fix ? { fix } : {})
      })
    }

    return {
      NewExpression(node) {
        if (node.callee.name === 'Error' || node.callee.name === 'AppError') {
          const messageArg = node.arguments[0]
          if (messageArg && messageArg.type === 'Literal' && typeof messageArg.value === 'string') {
            checkMessage(messageArg, messageArg.value)
          }
        }
      }
    }
  }
}
