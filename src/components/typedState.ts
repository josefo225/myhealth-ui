/**
 * What the user typed in a form, in the `state` of a link to another form that starts with it. Never in the
 * address: it can be health data.
 */
export function typedFrom(state: unknown): Record<string, string> | undefined {
  if (
    typeof state !== 'object' ||
    state === null ||
    !('typed' in state) ||
    typeof state.typed !== 'object' ||
    state.typed === null
  ) {
    return undefined
  }
  return Object.fromEntries(
    Object.entries(state.typed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  )
}
