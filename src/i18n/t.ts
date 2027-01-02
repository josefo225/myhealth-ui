import { en } from './en.ts'
import { es } from './es.ts'
import { language } from './language.ts'

export type MessageKey = keyof typeof en

const texts = language === 'es' ? es : en

/** The message for `key`, with each `{name}` replaced by `args.name` (left as is when missing). */
export function t(key: MessageKey, args: Record<string, string | number> = {}): string {
  return texts[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in args ? String(args[name]) : placeholder,
  )
}
