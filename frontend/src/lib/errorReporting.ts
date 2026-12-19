import { reportError as reportToast } from '@/hooks/useToast'

/**
 * Unified error reporter for non-React code paths such as web-vitals
 * reporting (see src/main.tsx). In development the error is surfaced through
 * the toast strategy so it is visible; in production it is logged instead of
 * being shown to end users. No external telemetry endpoint is configured yet,
 * so logging is the production sink.
 */
export interface ErrorReportContext {
  source?: string
}

export function reportError(error: unknown, context: ErrorReportContext = {}): void {
  if (import.meta.env.DEV) {
    reportToast(error)
    return
  }
  console.error(`[${context.source ?? 'app'}]`, error)
}
