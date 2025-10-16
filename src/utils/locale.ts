// src/utils/locale.ts
export type AppLocale = 'en-US' | 'en-GB' | 'ko-KR' | string;

export const normalizeToBaseLang = (locale: string): string => {
  if (!locale) return 'en';
  return locale.split('-')[0].toLowerCase(); // 'en-US' -> 'en', 'ko-KR' -> 'ko'
};

export const getDefaultLocale = (): AppLocale => {
  try {
    const nav = (globalThis as any).navigator;
    const l = (nav?.language || nav?.userLanguage || 'en-US') as string;
    // Map generic 'en' to 'en-US' for default; map 'ko' to 'ko-KR'
    if (l.toLowerCase() === 'en') return 'en-US';
    if (l.toLowerCase() === 'ko') return 'ko-KR';
    return l as AppLocale;
  } catch {
    return 'en-US';
  }
};

export const formatDate = (
  date: Date | number | string,
  options?: Intl.DateTimeFormatOptions,
  locale?: AppLocale
): string => {
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  const loc = locale || getDefaultLocale();
  // Example defaults: medium date; honor en-GB vs en-US ordering automatically
  const fmt = new Intl.DateTimeFormat(loc, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    ...options
  });
  return fmt.format(d);
};

export const formatCurrency = (
  amount: number,
  currency: string = 'USD',
  locale?: AppLocale
): string => {
  const loc = locale || getDefaultLocale();
  try {
    return new Intl.NumberFormat(loc, {
      style: 'currency',
      currency: currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

export const formatNumber = (
  amount: number,
  options?: Intl.NumberFormatOptions,
  locale?: AppLocale
): string => {
  const loc = locale || getDefaultLocale();
  try {
    return new Intl.NumberFormat(loc, options).format(amount);
  } catch {
    return amount.toString();
  }
};
