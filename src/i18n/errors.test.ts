import { describe, expect, it } from 'vitest'
import contract from '../../docs/myhealth-api.md?raw'
import { ApiError } from '../api/ApiError.ts'
import { en } from './en.ts'
import { es } from './es.ts'
import { translateError, translateFieldError } from './errors.ts'

const files: [string, Record<string, string>][] = [
  ['en.ts', en],
  ['es.ts', es],
]

/** The codes of a table of the contract with the names of their args; `argsColumn` counts from 0. */
function readTable(header: string, argsColumn: number): { code: string; args: string[] }[] {
  const lines = contract.split(/\r?\n/)
  const start = lines.findIndex((line) => line.startsWith(header))
  // After the header and the line of dashes, until the first line that isn't a row.
  const rows = start < 0 ? [] : lines.slice(start + 2)
  const end = rows.findIndex((line) => !line.startsWith('|'))
  return rows.slice(0, end).flatMap((row) => {
    const cells = row.split('|').slice(1)
    return inBackticks(cells[0]).map((code) => ({ code, args: inBackticks(cells[argsColumn]) }))
  })
}

function inBackticks(cell: string): string[] {
  return Array.from(cell.matchAll(/`([^`]+)`/g), (match) => match[1])
}

const errorCodes = readTable('| Code |', 2)
const fieldRules = readTable('| Field rule |', 1)

describe('texts for the codes of docs/myhealth-api.md', () => {
  it('reads both tables of the contract', () => {
    expect(errorCodes).toContainEqual({ code: 'tapeMeasure.dateTooOld', args: ['date', 'min'] })
    expect(errorCodes.at(-1)?.code).toBe('server.error')
    expect(fieldRules).toContainEqual({ code: 'DecimalMax', args: ['value', 'inclusive'] })
    expect(fieldRules.at(-1)?.code).toBe('Digits')
  })

  it.each([
    ...errorCodes.map(({ code, args }) => ({ key: `api.${code}`, args })),
    ...fieldRules.map(({ code, args }) => ({ key: `field.${code}`, args })),
  ])('has a text for $key, only with args the API sends', ({ key, args }) => {
    for (const [file, texts] of files) {
      expect(texts[key], `Add '${key}' to src/i18n/${file}`).toBeTruthy()
      const used = Array.from(texts[key].matchAll(/\{(\w+)\}/g), (match) => match[1])
      expect(args).toEqual(expect.arrayContaining(used))
    }
  })
})

const apiError = (fields: { code: string; args?: Record<string, unknown>; detail?: string }) =>
  new ApiError({ status: 422, requestId: 'req-1', ...fields })

describe('translateError', () => {
  it('translates by code and fills the args, never using the English detail', () => {
    expect(
      translateError(apiError({ code: 'goal.targetTooLow', args: { min: 1200 }, detail: 'Target too low' })),
    ).toBe('The target is too low for you. Type 1200\u00a0kcal or more.')
  })

  it('shows the days as dd/mm/yy', () => {
    expect(translateError(apiError({ code: 'weight.futureDate', args: { date: '2027-01-02' } }))).toBe(
      'The date 02/01/27 is in the future. Choose today or a past day.',
    )
  })

  it('translates a network failure', () => {
    expect(translateError(apiError({ code: 'network.unavailable' }))).toMatch(/could not be reached/)
  })

  it("falls back to the backend's English text for an unknown code", () => {
    expect(translateError(apiError({ code: 'food.somethingNew', detail: 'Something new' }))).toBe(
      'Something new',
    )
  })

  it('falls back to the unexpected-error message for an unknown code without a text', () => {
    expect(translateError(apiError({ code: 'food.somethingNew' }))).toMatch(/unexpected error/)
  })
})

describe('translateFieldError', () => {
  it('translates by rule with its limits', () => {
    expect(
      translateFieldError({
        code: 'DecimalMax',
        message: 'English',
        args: { inclusive: true, value: '300' },
      }),
    ).toBe('Must be 300 or less.')
  })

  it("falls back to the backend's English text for an unknown rule", () => {
    expect(translateFieldError({ code: 'Email', message: 'must be an email', args: {} })).toBe(
      'must be an email',
    )
  })
})
