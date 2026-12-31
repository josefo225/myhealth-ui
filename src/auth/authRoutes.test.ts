import { describe, expect, it } from 'vitest'
import { safeReturnPath } from './authRoutes.ts'

describe('safeReturnPath', () => {
  it('keeps a path of this app, with its query', () => {
    expect(safeReturnPath('/foods?name=rice')).toBe('/foods?name=rice')
  })

  it.each([
    ['another site', 'https://evil.example.com/'],
    ['a protocol-relative URL', '//evil.example.com/'],
    ['a backslash trick', '/\\evil.example.com/'],
    ['a hidden tab', '/\t/evil.example.com/'],
    ['a hidden line break', '/\n/evil.example.com/'],
    ['a script', 'javascript:alert(1)'],
    ['an invalid URL', '//'],
    ['the callback itself', '/callback?code=abc'],
    ['the callback in upper case', '/Callback?code=abc'],
    ['a relative path', 'foods'],
    ['no state', undefined],
    ['a non-string state', { path: '/' }],
  ])('goes home instead of %s', (_, state) => {
    expect(safeReturnPath(state)).toBe('/')
  })
})
