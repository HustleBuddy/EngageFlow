/**
 * Accessible Language Switcher (English LTR <-> Arabic RTL).
 */

import { useTranslation } from 'react-i18next';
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
      className="px-2.5 py-1 rounded-lg border border-card-border bg-input text-xs font-medium text-primary-foreground hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
    >
      {isArabic ? t('app.switchToEnglish') : t('app.switchToArabic')}
    </button>
  );
}
