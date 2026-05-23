import type { SetupStatus } from './ipc'
import type { TranscriptHistoryRecord } from './transcriptHistory'

export type OnboardingStepId = 'permissions' | 'openai' | 'model' | 'shortcut'

export interface OnboardingStep {
  id: OnboardingStepId
  title: string
  detail: string
  complete: boolean
}

export interface OnboardingFlow {
  shouldShow: boolean
  activeStep?: OnboardingStep
  steps: OnboardingStep[]
}

export interface OnboardingState {
  completed: boolean
  dismissed: boolean
  modelSelected: boolean
  version: number
  completedAt?: string
}

interface OnboardingInput {
  status: SetupStatus | null
  history: TranscriptHistoryRecord[]
  state?: Partial<OnboardingState> | null
}

export const ONBOARDING_FLOW_VERSION = 1

export function normalizeOnboardingState(
  state: Partial<OnboardingState> | null | undefined
): OnboardingState {
  return {
    completed: Boolean(state?.completed),
    dismissed: Boolean(state?.dismissed),
    modelSelected: Boolean(state?.modelSelected),
    version: ONBOARDING_FLOW_VERSION,
    completedAt: typeof state?.completedAt === 'string' ? state.completedAt : undefined
  }
}

export function createOnboardingFlow({ status, history, state }: OnboardingInput): OnboardingFlow {
  const onboardingState = normalizeOnboardingState(state)
  const permissionsComplete =
    status?.microphoneStatus === 'granted' && Boolean(status?.accessibilityTrusted)
  const openAIComplete = Boolean(status?.openAISettings.apiKeyConfigured && status.speechConfigured)
  const modelComplete = onboardingState.modelSelected
  const shortcutComplete = history.length > 0

  const steps: OnboardingStep[] = [
    {
      id: 'permissions',
      title: 'Give Vaani access',
      detail: 'Turn on microphone and paste access so dictation works wherever you type.',
      complete: permissionsComplete
    },
    {
      id: 'openai',
      title: 'Connect cloud transcription',
      detail: 'Save your OpenAI key locally; Vaani uses it only for cloud models.',
      complete: openAIComplete
    },
    {
      id: 'model',
      title: 'Pick your first voice model',
      detail: 'Start with a fast cloud model, or switch to local models later.',
      complete: modelComplete
    },
    {
      id: 'shortcut',
      title: 'Try your shortcut',
      detail: 'Focus a text field, speak once, and watch Vaani paste the result.',
      complete: shortcutComplete
    }
  ]

  const activeStep = steps.find((step) => !step.complete)

  return {
    shouldShow: !onboardingState.completed && !onboardingState.dismissed && Boolean(activeStep),
    activeStep,
    steps
  }
}
