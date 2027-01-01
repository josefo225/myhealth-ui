import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Page } from '../api/types.ts'
import { today } from '../components/days.ts'
import { toNumber } from '../components/toNumber.ts'
import { loadProfile } from '../profile/loadProfile.ts'
import { countWeights, loadCurrentGoal } from './loadGoal.ts'
import type { Goal, Suggestion } from './types.ts'

/** The current goal, a page of all of them, and what the user must add before choosing one. */
export async function goalLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const page = new URL(request.url).searchParams.get('page')
  const [profile, weights, goal, list] = await Promise.all([
    loadProfile(signal),
    countWeights(signal),
    loadCurrentGoal(signal),
    api.get<Page<Goal>>('/goals', { query: { page }, signal }),
  ])
  const missing = !profile
    ? ('goal.profileMissing' as const)
    : weights === 0
      ? ('goal.weightMissing' as const)
      : null
  return { missing, goal, list }
}

/** The form's "Suggest the calories". Returns the errors too, and for which type and speed the answer is. */
export async function suggestionLoader({ request }: LoaderFunctionArgs) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const gramsPerWeek = searchParams.get('gramsPerWeek')
  const result = await runAction(() =>
    api.get<Suggestion>('/goals/suggestion', { query: { type, gramsPerWeek }, signal: request.signal }),
  )
  return { type, gramsPerWeek, result }
}

/** Saves a goal that starts today; the API replaces the one of today, if there is one. */
export async function goalAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  return runAction(() =>
    api.post<Goal>('/goals', {
      type: form.get('type'),
      // The form has no speed when the goal is to maintain.
      gramsPerWeek: toNumber(form.get('gramsPerWeek')),
      targetKcal: toNumber(form.get('targetKcal')),
      // Now, not when the page opened.
      startDate: today(),
    }),
  )
}
