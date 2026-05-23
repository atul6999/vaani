import type { AppPage } from '../shared/appNavigation'
import { appPageLabel } from '../shared/appNavigation'
import { APP_NAME } from '../shared/brand'

export function pageTitle(page: AppPage): string {
  if (page === 'home') return APP_NAME
  if (page === 'history') return 'Your Prompts'
  return appPageLabel(page)
}

export function pageSubtitle(page: AppPage): string {
  switch (page) {
    case 'home':
      return 'Your voice-to-text workspace for Mac.'
    case 'modes':
      return 'Save shortcuts, models, and paste behavior for each writing style.'
    case 'models':
      return 'Choose fast cloud transcription or private local models.'
    case 'vocabulary':
      return `Teach ${APP_NAME} your names, terms, and reusable phrases.`
    case 'history':
      return 'Find, copy, and reuse what you dictated before.'
    case 'settings':
      return 'Account, permissions, shortcut behavior, and app preferences.'
    case 'tests':
      return 'Check recording, voice models, and paste access in one place.'
  }
}

export function navGlyph(page: AppPage): string {
  switch (page) {
    case 'home':
      return 'HM'
    case 'modes':
      return 'MO'
    case 'models':
      return 'AI'
    case 'vocabulary':
      return 'VO'
    case 'history':
      return 'HI'
    case 'settings':
      return 'SE'
    case 'tests':
      return 'CK'
  }
}
