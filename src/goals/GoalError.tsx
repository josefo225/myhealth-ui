import type { ApiError } from '../api/ApiError.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { AddFirst } from './AddFirst.tsx'
import { isMissingCode } from './missing.ts'

/** An error of the goal's form, with the way to solve it when something is missing. */
export function GoalError({ error, text }: { error: ApiError; text: string }) {
  return (
    <>
      <ErrorMessage error={error} text={text} />
      {isMissingCode(error.code) && <AddFirst code={error.code} />}
    </>
  )
}
