import { expect, it } from 'vitest'
import { en } from './en.ts'
import { es } from './es.ts'

const placeholders = (texts: Record<string, string>) =>
  Object.entries(texts)
    .map(([key, text]) =>
      [key, ...(text.match(/\{\w+\}/g) ?? []).toSorted((a, b) => a.localeCompare(b))].join(' '),
    )
    .toSorted((a, b) => a.localeCompare(b))

// TypeScript checks that both have the same keys.
it('the texts have the same placeholders in both languages, and none is empty', () => {
  expect(placeholders(es)).toEqual(placeholders(en))
  expect(Object.entries(es).filter(([, text]) => !text.trim())).toEqual([])
})
