/**
 * One fixed date locale for the whole app (audit Q7/GĐ5).
 *
 * Decision: en-US everywhere. NOVA is sold internationally with an English
 * UI, so dates must not flip language/format with the OS locale (Dashboard
 * used to follow the system while Calendar was fixed English). Week start
 * is the one deliberate exception: Calendar derives it from the user's
 * locale (see calendar-view.tsx) because that is a layout convention, not
 * display language.
 */
export const DATE_LOCALE = "en-US"

export function formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  return date.toLocaleDateString(DATE_LOCALE, options)
}

export function formatDateTime(date: Date, options: Intl.DateTimeFormatOptions): string {
  return date.toLocaleString(DATE_LOCALE, options)
}
