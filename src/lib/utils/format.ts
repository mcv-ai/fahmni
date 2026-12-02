/** أدوات تنسيق عربية */

const AR_DATE = new Intl.DateTimeFormat("ar-EG", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

const AR_DATETIME = new Intl.DateTimeFormat("ar-EG", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatArabicDate(iso: string): string {
  try {
    return AR_DATE.format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatArabicDateTime(iso: string): string {
  try {
    return AR_DATETIME.format(new Date(iso));
  } catch {
    return formatArabicDate(iso);
  }
}

/** عدد الكلمات في نص عربي/لاتيني */
export function countWords(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).filter(Boolean).length;
}

/** القراءة الزمنية التقديرية بالدقائق (180 كلمة/دقيقة) */
export function readingMinutes(text: string): number {
  return Math.max(1, Math.round(countWords(text) / 180));
}
