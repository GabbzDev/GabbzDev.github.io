export type Locale = 'pt' | 'en';

export const LOCALE_STORAGE_KEY = 'gabbz-locale';

const PORTUGUESE_TIMEZONES = new Set([
  'America/Sao_Paulo',
  'America/Fortaleza',
  'America/Belem',
  'America/Manaus',
  'America/Recife',
  'America/Bahia',
  'America/Cuiaba',
  'America/Campo_Grande',
  'America/Porto_Velho',
  'America/Boa_Vista',
  'America/Rio_Branco',
  'America/Maceio',
  'America/Araguaina',
  'America/Santarem',
  'America/Noronha',
  'Europe/Lisbon',
]);

function readStoredLocale(): Locale | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return stored === 'pt' || stored === 'en' ? stored : null;
  } catch {
    return null;
  }
}

export function persistLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions).
  }
}

export function detectLocale(): Locale {
  // Priority 1: explicit saved choice in localStorage
  const stored = readStoredLocale();
  if (stored) return stored;

  if (typeof navigator === 'undefined') return 'pt';

  // Priority 2: primary browser language
  const languages = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : navigator.language
      ? [navigator.language]
      : [];

  const primary = (languages[0] ?? '').toLowerCase();
  if (primary.startsWith('pt')) return 'pt';

  // Priority 3: Lusophone timezone + 'pt' present in navigator.languages
  let timeZone = '';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    timeZone = '';
  }

  const hasPortugueseInLanguages = languages.some((lang) => lang.toLowerCase().startsWith('pt'));
  if (PORTUGUESE_TIMEZONES.has(timeZone) && hasPortugueseInLanguages) {
    return 'pt';
  }

  return 'en';
}

export function syncDocumentLocale(
  locale: Locale,
  meta: { title: string; description: string },
): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en';
  document.title = meta.title;
  const descriptionTag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (descriptionTag) {
    descriptionTag.content = meta.description;
  }
}
