/**
 * useExportImport
 *
 * Convenience hook that exposes all export/import utilities from
 * the unified lib/exportImport module so components can consume them
 * without importing from the lib directly.
 *
 * Compatibility contract:
 * - This module is a thin re-export layer over `@/lib/exportImport`.
 * - All previously exported functions, classes, and types are preserved
 *   for backwards compatibility; existing callers do not need to change.
 * - New code should prefer importing directly from `@/lib/exportImport`
 *   or from the consolidated hooks in `frontend/src/hooks`.
 * - This file intentionally contains no runtime logic; it only re-exports.
 */
export {
  type AnalyticsMonthlyRow,
  exportAnalyticsToCSV,
  exportParticipantStatsToPDF,
  exportWasteToCSV,
  exportWasteToJSON,
  generateWasteTemplateCSV,
  type ImportPreviewRow,
  type ImportWasteRow,
  type ParsedImportResult,
  parseWasteCSV,
  PDFExporter,
  type PDFExportOptions,
  triggerDownload,
  type WasteExportData
} from '@/lib/exportImport'
