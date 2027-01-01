import { waitFor } from '@testing-library/react'
import { expect } from 'vitest'

/** The app moves the focus just after showing what it goes to, so a test that looks at once can be too early. */
export async function expectFocus(find: () => HTMLElement | Promise<HTMLElement>) {
  await waitFor(async () => expect(await find()).toHaveFocus())
}
