import { format, isValid, parseISO } from "date-fns";
import { enUS, fr } from "date-fns/locale";

export type AppLocale = "fr" | "en";

const LOCALES = { fr, en: enUS } as const;

export function formatDate(date: Date, pattern: string, locale: AppLocale): string {
  return format(date, pattern, { locale: LOCALES[locale] });
}

export function parseApiDate(iso: string): Date {
  const date = parseISO(iso);
  if (!isValid(date)) throw new RangeError(`Invalid API date: ${iso}`);
  return date;
}
