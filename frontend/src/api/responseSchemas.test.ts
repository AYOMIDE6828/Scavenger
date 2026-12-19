// Tests for runtime validation of API response values (#1842).
// Responses are parsed with zod instead of being cast to their TypeScript type.
import { describe, it, expect } from 'vitest'
import { z } from 'zod'

import { coordinatesSchema, stellarAddressSchema, wasteWeightSchema } from '../lib/schemas/shared'

const VALID_ADDRESS = 'G' + 'A'.repeat(55)

const participantResponseSchema = z.object({
  address: stellarAddressSchema,
  location: coordinatesSchema
})

describe('API response parsing', () => {
  it('returns typed data for a well-formed participant response', () => {
    const payload = {
      address: VALID_ADDRESS,
      location: { latitude: 6.5, longitude: 3.4 }
    }

    const result = participantResponseSchema.safeParse(payload)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.location.latitude).toBe(6.5)
      expect(result.data.address).toBe(VALID_ADDRESS)
    }
  })

  it('rejects a response whose address is not a Stellar public key', () => {
    const result = participantResponseSchema.safeParse({
      address: 'not-an-address',
      location: { latitude: 0, longitude: 0 }
    })

    expect(result.success).toBe(false)
  })

  it('rejects coordinates outside the valid geographic range', () => {
    const result = coordinatesSchema.safeParse({ latitude: 91, longitude: 0 })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Latitude must not exceed 90.')
    }
  })

  it('rejects a numeric field that arrives as a string', () => {
    const result = wasteWeightSchema.safeParse('12.5')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Weight must be a number.')
    }
  })

  it('strips fields the schema does not declare instead of passing them through', () => {
    const result = participantResponseSchema.parse({
      address: VALID_ADDRESS,
      location: { latitude: 1, longitude: 2, extra: 'ignored' },
      unexpected: true
    })

    expect(result).not.toHaveProperty('unexpected')
    expect(result.location).not.toHaveProperty('extra')
  })
})
