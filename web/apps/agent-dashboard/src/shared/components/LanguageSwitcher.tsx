/**
 * Accessible Language Switcher (English LTR <-> Arabic RTL).
 */

import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { isRtlLocale } from '@/shared/i18n';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const isArabic = isRtlLocale(i18n.language);
  const nextLocale = isArabic ? 'en' : 'ar';

  return (
    <button
      type="button"
      onClick={() => void i18n.changeLanguage(nextLocale)}
      aria-label={`${t('app.language')}: ${isArabic ? t('app.switchToEnglish') : t('app.switchToArabic')}`}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-card-border bg-input text-xs font-medium text-white hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
    >
      <Languages className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
      <span>{isArabic ? t('app.switchToEnglish') : t('app.switchToArabic')}</span>
    </button>
  );
}
