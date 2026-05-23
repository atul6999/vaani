import { describe, expect, it } from 'vitest'
import {
  APP_NAV_ITEMS,
  appPageLabel,
  defaultAppPage,
  isKnownAppPage
} from '../src/shared/appNavigation'

describe('app navigation', () => {
  it('keeps the foundational desktop pages in priority order', () => {
    expect(APP_NAV_ITEMS.map((item) => item.id)).toEqual([
      'home',
      'modes',
      'models',
      'vocabulary',
      'history',
      'settings',
      'tests'
    ])
  })

  it('uses Home as the default page', () => {
    expect(defaultAppPage()).toBe('home')
  })

  it('recognizes only known app pages', () => {
    expect(isKnownAppPage('models')).toBe(true)
    expect(isKnownAppPage('settings')).toBe(true)
    expect(isKnownAppPage('billing')).toBe(false)
    expect(isKnownAppPage('')).toBe(false)
  })

  it('provides readable labels for navigation and unknown fallback text', () => {
    expect(appPageLabel('models')).toBe('Models')
    expect(appPageLabel('tests')).toBe('Health')
    expect(appPageLabel('not-a-page')).toBe('Not A Page')
  })

  it('uses consumer-facing descriptions for primary pages', () => {
    expect(APP_NAV_ITEMS.find((item) => item.id === 'home')?.description).toBe(
      'Status, usage, and next steps'
    )
    expect(APP_NAV_ITEMS.find((item) => item.id === 'settings')?.description).toBe(
      'Account, shortcuts, and app preferences'
    )
    expect(APP_NAV_ITEMS.find((item) => item.id === 'tests')?.description).toBe(
      'Check recording, models, and paste'
    )
  })
})
