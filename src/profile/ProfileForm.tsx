import { useState } from 'react'
import { useFetcher } from 'react-router'
import type { ApiError, ApiFieldError } from '../api/ApiError.ts'
import { ChoiceField } from '../components/ChoiceField.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Field } from '../components/Field.tsx'
import page from '../components/Page.module.css'
import { SaveButton } from '../components/SaveButton.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import { UnsavedChanges } from '../components/UnsavedChanges.tsx'
import { useFocusError } from '../components/useFocusError.ts'
import { translateError } from '../i18n/errors.ts'
import { t } from '../i18n/t.ts'
import type { profileAction } from './profileRoute.ts'
import type { Profile } from './types.ts'

type Values = Record<'heightCm' | 'birthDate' | 'sex' | 'activityLevel', string>

const SEXES = [
  { value: 'FEMALE', label: t('profile.sex.FEMALE') },
  { value: 'MALE', label: t('profile.sex.MALE') },
]

const ACTIVITY_LEVELS = (['MOSTLY_SITTING', 'LIGHT_MOVEMENT', 'ON_YOUR_FEET', 'PHYSICAL_WORK'] as const).map(
  (level) => ({
    value: level,
    label: t(`profile.activity.${level}`),
    example: t(`profile.activity.${level}.example`),
  }),
)

function savedValues(profile: Profile | null): Values {
  return {
    heightCm: String(profile?.heightCm ?? ''),
    birthDate: profile?.birthDate ?? '',
    sex: profile?.sex ?? '',
    activityLevel: profile?.activityLevel ?? '',
  }
}

/** "80,5" is the same as "80.5". */
function toKey(values: Values): string {
  return JSON.stringify({ ...values, heightCm: values.heightCm.trim().replace(',', '.') })
}

/** The API's errors by field. The one of the age comes without a field, but it is the birth date's. */
function readFieldErrors(error: ApiError | undefined): Partial<Record<string, ApiFieldError>> {
  return error?.code === 'profile.age'
    ? { birthDate: { code: error.code, message: error.detail ?? '', args: error.args } }
    : (error?.fieldErrors ?? {})
}

function errorText(error: ApiError, changed: boolean): string {
  if (error.code === 'profile.age') {
    // The reason is next to the birth date.
    return t('api.request.validation')
  }
  if (error.status === 409 || error.code === 'profile.exists') {
    // The profile was created or changed somewhere else, or by an earlier try that ended in an error. The
    // page has just loaded it.
    return changed ? `${translateError(error)} ${t('form.conflict')}` : t('form.alreadySaved')
  }
  return translateError(error)
}

export function ProfileForm({ profile }: { profile: Profile | null }) {
  const fetcher = useFetcher<typeof profileAction>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const errors = readFieldErrors(error)
  const formRef = useFocusError(result, saving)

  // Only what the user changed: the other fields always show the saved profile, also when it is loaded
  // again because someone changed it somewhere else.
  const [edits, setEdits] = useState<Partial<Values>>({})
  const [seenResult, setSeenResult] = useState(result)
  if (!saving && result !== seenResult) {
    setSeenResult(result)
    if (result?.status === 'saved') {
      setEdits({})
    }
  }

  const saved = savedValues(profile)
  const values = { ...saved, ...edits }
  const changed = toKey(values) !== toKey(saved)
  const edit = (name: keyof Values, value: string) => setEdits((previous) => ({ ...previous, [name]: value }))

  return (
    <>
      <UnsavedChanges changed={changed} />
      {!saving && result?.status === 'saved' && <SavedMessage text={t('profile.saved')} />}
      <fetcher.Form method="post" ref={formRef} className={page.form}>
        <input type="hidden" name="loaded" value={JSON.stringify(profile)} />
        <Field
          name="heightCm"
          label={t('profile.height')}
          hint={t('profile.height.hint')}
          inputMode="decimal"
          autoComplete="off"
          required
          pattern="[0-9]+([.,][0-9]+)?"
          title={t('profile.height.hint')}
          value={values.heightCm}
          onChange={(event) => edit('heightCm', event.target.value)}
          error={errors.heightCm}
        />
        <Field
          name="birthDate"
          label={t('profile.birthDate')}
          type="date"
          autoComplete="bday"
          required
          value={values.birthDate}
          onChange={(event) => edit('birthDate', event.target.value)}
          error={errors.birthDate}
        />
        <ChoiceField
          name="sex"
          label={t('profile.sex')}
          hint={t('profile.sex.hint')}
          options={SEXES}
          value={values.sex}
          onChange={(value) => edit('sex', value)}
          error={errors.sex}
        />
        <ChoiceField
          name="activityLevel"
          label={t('profile.activity')}
          hint={t('profile.activity.hint')}
          options={ACTIVITY_LEVELS}
          value={values.activityLevel}
          onChange={(value) => edit('activityLevel', value)}
          error={errors.activityLevel}
        />
        {!saving && error && <ErrorMessage error={error} text={errorText(error, changed)} />}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
