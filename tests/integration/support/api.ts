import axios from 'axios'

/**
 * Shared harness for the integration suites. Every suite imports its base URL
 * and helpers from here so configuration and request shapes live in one place.
 */

export const API_URL = process.env.API_URL || 'http://localhost:3000/api'

/** Unique identifier for test data, so reruns against the same stack never collide. */
export function uniqueId(prefix: string): string {
  return `${prefix}_${Date.now()}`
}

/** Registers a participant at the fixed test location (0, 0). */
export function registerParticipant(args: { address: string; role: string; name: string }) {
  return axios.post(`${API_URL}/participants/register`, { ...args, lat: 0, lon: 0 })
}
