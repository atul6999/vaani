import { describe, expect, it } from 'vitest'
import { APP_INITIAL, APP_NAME } from '../src/shared/brand'

describe('app brand', () => {
  it('uses Vaani as the single product name', () => {
    expect(APP_NAME).toBe('Vaani')
    expect(APP_INITIAL).toBe('V')
  })
})
