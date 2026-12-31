/** The number typed in a form, with a decimal point or comma; null when it is empty or not a number. */
export function toNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? '')
    .trim()
    .replace(',', '.')
  return text === '' || Number.isNaN(Number(text)) ? null : Number(text)
}
