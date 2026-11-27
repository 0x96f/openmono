import { TRANSLATED } from "~/lib/language"
import type { Translation } from "./index"

// Server only (entry-server.tsx): every language's translations, each from src/i18n/locales/<code>.ts. A language
// that is in the list (lib/language.ts) needs its file here and nothing else.
const files = import.meta.glob<{ default: Translation }>("./locales/*.ts", { eager: true })

export const translations = Object.fromEntries(TRANSLATED.map((locale) => [locale, files[`./locales/${locale}.ts`]?.default ?? {}]))
