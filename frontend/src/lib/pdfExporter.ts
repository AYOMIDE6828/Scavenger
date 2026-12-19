/**
 * @deprecated Import directly from '@/lib/exportImport' instead.
 * This file is kept for backward compatibility and re-exports the
 * unified PDFExporter from the consolidated export/import utility.
 */
export {
  PDFExporter,
  type PDFExportOptions,
  type WasteExportData as WasteData
} from './exportImport'
export { PDFExporter as default } from './exportImport'
