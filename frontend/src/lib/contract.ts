/**
 * Contract client wrapper — re-exports ScavengerClient from the API layer.
 *
 * Import from here for all contract interactions:
 *   import { ScavengerClient } from '@/lib/contract'
 */
export type { ClientOptions } from '@/api/client'
export { ScavengerClient } from '@/api/client'
