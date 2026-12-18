import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import i18n from '@/shared/i18n';
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher';

describe('i18n, RTL & Accessibility (Customer Widget)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('en');
  });

  it('defaults to English LTR and switches document dir/lang to Arabic RTL', async () => {
    render(<LanguageSwitcher />);
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');

    const btn = screen.getByRole('button', { name: /Language/i });
    fireEvent.click(btn);

    expect(i18n.language).toBe('ar');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(window.localStorage.getItem('engageflow_lang')).toBe('ar');
  });
});
