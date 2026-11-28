import type { WillFormData, StepId } from './_types'
import { STEP_IDS } from './_types'
import { firstIncompleteStep } from './_resume'

// Content steps shown in the progress reminder email, in wizard order, with a rough
// per-step time estimate. Eligibility (age/state gate) and Review are not content steps.
// "Your partner" only applies when the testator has a partner.
const PROGRESS_STEP_META: { id: StepId; label: string; minutes: number }[] = [
  { id: 'personal', label: 'About you', minutes: 3 },
  { id: 'spouse', label: 'Your partner', minutes: 2 },
  { id: 'children', label: 'Children', minutes: 2 },
  { id: 'executors', label: 'Executors', minutes: 3 },
  { id: 'assets', label: 'Your assets', minutes: 4 },
  { id: 'beneficiaries', label: 'Beneficiaries', minutes: 3 },
  { id: 'gifts', label: 'Specific gifts', minutes: 2 },
  { id: 'wishes', label: 'Wishes & trusts', minutes: 1 },
]

export interface StepProgress {
  id: StepId
  label: string
  minutes: number
  complete: boolean
}

export interface WillProgress {
  steps: StepProgress[]
  completedCount: number
  remainingCount: number
  remainingMinutes: number
  /** The step the "Finish my Will" deep-link opens — the first step still needing input. */
  firstIncomplete: StepId
  /** True when every required step is done (firstIncompleteStep === 'review') — ready to unlock. */
  done: boolean
}

/**
 * Compute the testator's progress through the wizard from their saved answers. A step is
 * "complete" once the user has moved past it — derived from firstIncompleteStep(), the
 * same source of truth the resume/deep-link uses, so the email and the wizard agree.
 */
export function willStepProgress(form: WillFormData): WillProgress {
  const marital = form.personalDetails.maritalStatus
  const partnered = marital === 'married' || marital === 'domestic_partner'
  const first = firstIncompleteStep(form)
  const firstIdx = STEP_IDS.indexOf(first)

  const steps: StepProgress[] = PROGRESS_STEP_META
    .filter((s) => s.id !== 'spouse' || partnered)
    .map((s) => ({ ...s, complete: STEP_IDS.indexOf(s.id) < firstIdx }))

  const remaining = steps.filter((s) => !s.complete)
  return {
    steps,
    completedCount: steps.length - remaining.length,
    remainingCount: remaining.length,
    remainingMinutes: remaining.reduce((sum, s) => sum + s.minutes, 0),
    firstIncomplete: first,
    done: first === 'review',
  }
}
