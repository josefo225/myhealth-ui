import { useFetcher } from 'react-router'
import type { ApiError } from '../api/ApiError.ts'
import { CheckboxesField } from '../components/CheckboxesField.tsx'
import { ChoiceField } from '../components/ChoiceField.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Field } from '../components/Field.tsx'
import { conflictText, formErrorText, readFieldErrors } from '../components/formErrors.ts'
import page from '../components/Page.module.css'
import { SaveButton } from '../components/SaveButton.tsx'
import { SavedMessage } from '../components/SavedMessage.tsx'
import { UnsavedChanges } from '../components/UnsavedChanges.tsx'
import { useEdits } from '../components/useEdits.ts'
import { useFocusError } from '../components/useFocusError.ts'
import { t } from '../i18n/t.ts'
import type { Machine } from '../machines/types.ts'
import { foldsOf } from '../skinfolds/methods.ts'
import type { MethodInfo } from '../skinfolds/types.ts'
import type { profileAction } from './profileRoute.ts'
import type { Profile } from './types.ts'

type Values = Record<
  'heightCm' | 'birthDate' | 'sex' | 'activityLevel' | 'machines' | 'skinfoldMethods' | 'tapeMeasures',
  string
>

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

function savedValues(profile: Profile | null, machines: Machine[], methods: MethodInfo[]): Values {
  return {
    heightCm: String(profile?.heightCm ?? ''),
    birthDate: profile?.birthDate ?? '',
    sex: profile?.sex ?? '',
    activityLevel: profile?.activityLevel ?? '',
    // Both in the order of their list, because the profile's can be another one.
    machines: machines.filter((machine) => profile?.machines.includes(machine)).join(' '),
    skinfoldMethods: methods
      .map(({ method }) => method)
      .filter((method) => profile?.skinfoldMethods.includes(method))
      .join(' '),
    tapeMeasures: profile?.tapeMeasures ? 'yes' : '',
  }
}

type ProfileFormProps = {
  profile: Profile | null
  /** The ones that exist. */
  machines: Machine[]
  methods: MethodInfo[]
}

const CODE_FIELDS = { 'profile.age': 'birthDate' }

export function ProfileForm({ profile, machines, methods }: ProfileFormProps) {
  const fetcher = useFetcher<typeof profileAction>()
  const saving = fetcher.state !== 'idle'
  const result = fetcher.data
  const error = result?.status === 'error' ? result.error : undefined
  const errors = readFieldErrors(error, CODE_FIELDS)
  const formRef = useFocusError(result, saving)

  const { values, changed, edit } = useEdits(savedValues(profile, machines, methods), result, saving)

  function errorText(shown: ApiError): string {
    // Created somewhere else, or by an earlier try that ended in an error: the page has just loaded it.
    return shown.code === 'profile.exists'
      ? conflictText(shown, changed)
      : formErrorText(shown, CODE_FIELDS, changed)
  }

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
        <CheckboxesField
          name="machines"
          label={t('profile.machines')}
          hint={t('profile.machines.hint')}
          options={machines.map((machine) => ({
            value: machine,
            label: t(`machine.${machine}`),
            example: machine === 'OTHER' ? t('machine.OTHER.example') : undefined,
          }))}
          values={values.machines.split(' ')}
          onChange={(chosen) => edit('machines', chosen.join(' '))}
          error={errors.machines}
        />
        <CheckboxesField
          name="skinfoldMethods"
          label={t('profile.skinfolds')}
          hint={t('profile.skinfolds.hint')}
          options={methods.map((info) => ({
            value: info.method,
            label: t(`skinfold.method.${info.method}`),
            // Which ones they are depends on the sex.
            example:
              values.sex === 'MALE' || values.sex === 'FEMALE'
                ? foldsOf(info, values.sex)
                    .map((fold) => t(`skinfold.fold.${fold}`))
                    .join(', ')
                : undefined,
          }))}
          values={values.skinfoldMethods.split(' ')}
          onChange={(chosen) => edit('skinfoldMethods', chosen.join(' '))}
          error={errors.skinfoldMethods}
        />
        <CheckboxesField
          name="tapeMeasures"
          label={t('profile.tape')}
          hint={t('profile.tape.hint')}
          options={[{ value: 'yes', label: t('profile.tape.use') }]}
          values={[values.tapeMeasures]}
          onChange={(chosen) => edit('tapeMeasures', chosen.join(' '))}
          error={errors.tapeMeasures}
        />
        {!saving && error && <ErrorMessage error={error} text={errorText(error)} />}
        <SaveButton changed={changed} saving={saving} />
      </fetcher.Form>
    </>
  )
}
