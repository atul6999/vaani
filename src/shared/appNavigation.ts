export type AppPage =
  | 'home'
  | 'modes'
  | 'models'
  | 'vocabulary'
  | 'history'
  | 'settings'
  | 'tests'

export interface AppNavItem {
  id: AppPage
  label: string
  description: string
}

export const APP_NAV_ITEMS: AppNavItem[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'Status, usage, and next steps'
  },
  {
    id: 'modes',
    label: 'Modes',
    description: 'Task-specific voice behavior'
  },
  {
    id: 'models',
    label: 'Models',
    description: 'Cloud and local voice models'
  },
  {
    id: 'vocabulary',
    label: 'Vocabulary',
    description: 'Corrections and snippets'
  },
  {
    id: 'history',
    label: 'History',
    description: 'Past prompts and cost details'
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Account, shortcuts, and app preferences'
  },
  {
    id: 'tests',
    label: 'Health',
    description: 'Check recording, models, and paste'
  }
]

export function defaultAppPage(): AppPage {
  return 'home'
}

export function isKnownAppPage(value: string): value is AppPage {
  return APP_NAV_ITEMS.some((item) => item.id === value)
}

export function appPageLabel(value: string): string {
  return (
    APP_NAV_ITEMS.find((item) => item.id === value)?.label ??
    value
      .split('-')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')
  )
}
