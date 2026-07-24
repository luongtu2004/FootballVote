import vi from '@/locales/vi.json';
import en from '@/locales/en.json';

type Locale = 'vi' | 'en';

type NestedKeyOf<T> = T extends object
  ? { [K in keyof T]: K extends string
    ? T[K] extends object
      ? `${K}.${NestedKeyOf<T[K]>}`
      : K
    : never
  }[keyof T]
  : never;

const locales: Record<Locale, typeof vi> = { vi, en };

function getNestedValue(obj: Record<string, unknown>, path: string): string {
  const keys = path.split('.');
  let current: unknown = obj;
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return path; // fallback: return the key path itself
    }
  }
  return typeof current === 'string' ? current : path;
}

export function getTranslations(locale: string = 'vi') {
  const lang = (locale === 'en' ? 'en' : 'vi') as Locale;
  const dict = locales[lang] || locales.vi;

  return function t(key: string, vars?: Record<string, string | number>): string {
    let text = getNestedValue(dict as unknown as Record<string, unknown>, key);
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        text = text.replace(new RegExp(`{${k}}`, 'g'), String(v));
      });
    }
    return text;
  };
}

export const supportedLocales: { code: string; label: string }[] = [
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'en', label: 'English' },
];
