import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { createI18nService, I18nUtils, resetDeprecationWarnings } from '../i18n-service';
import enUS from '../translations/en-US.json';
import fr from '../translations/fr.json';

describe('createI18nService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('translation resolution order', () => {
    it('should use user translations for currentLanguage first', async () => {
      const userTranslations = {
        'en-US': {
          common: { copy: 'User Copy' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'en-US',
        translations: userTranslations,
      });

      const t = service.translator('common');
      expect(t('copy')).toBe('User Copy');
    });

    it('should merge user translations with bundled translations (partial override)', async () => {
      const userTranslations = {
        'en-US': {
          common: { copy: 'User Copy Override' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'en-US',
        translations: userTranslations,
      });

      const t = service.translator('common');
      expect(t('copy')).toBe('User Copy Override');
      expect(t('copied')).toBe('Copied!');
    });

    it('should fall back to user translations for fallbackLanguage', async () => {
      const userTranslations = {
        'es-ES': {
          common: { copy: 'Copiar del usuario' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'fr-FR',
        fallbackLanguage: 'es-ES',
        translations: userTranslations,
      });

      const t = service.translator('common');
      expect(t('copy')).toBe('Copiar del usuario');
    });

    it('should fall back to bundled translations when no user translations provided', async () => {
      const service = await createI18nService({
        currentLanguage: 'en-US',
      });

      const t = service.translator('common');
      expect(t('copy')).toBe('Copy');
    });

    it('should fall back to bundled translations when user translations do not have current or fallback language', async () => {
      const userTranslations = {
        'de-DE': {
          common: { copy: 'Kopieren' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'en-US',
        fallbackLanguage: 'en-US',
        translations: userTranslations,
      });

      const t = service.translator('common');
      expect(t('copy')).toBe('Copy');
    });
  });

  describe('changeLanguage', () => {
    it('should use user translations after language change', async () => {
      const userTranslations = {
        'en-US': {
          common: { copy: 'Copy EN' },
        },
        'es-ES': {
          common: { copy: 'Copiar ES' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'en-US',
        translations: userTranslations,
      });

      expect(service.translator('common')('copy')).toBe('Copy EN');

      await service.changeLanguage('es-ES');
      expect(service.translator('common')('copy')).toBe('Copiar ES');
    });

    it('should merge user translations with bundled after changeLanguage (partial override)', async () => {
      const userTranslations = {
        'es-ES': {
          common: { copy: 'Copiar Override' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'en-US',
        translations: userTranslations,
      });

      expect(service.translator('common')('copy')).toBe('Copy');
      expect(service.translator('common')('copied')).toBe('Copied!');

      await service.changeLanguage('es-ES');
      expect(service.translator('common')('copy')).toBe('Copiar Override');
      expect(service.translator('common')('copied')).toBe('Copied!');
    });

    it('should fall back to user fallback language translations if user translations missing for new language', async () => {
      const userTranslations = {
        'en-US': {
          common: { copy: 'User Copy EN' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'en-US',
        fallbackLanguage: 'en-US',
        translations: userTranslations,
      });

      expect(service.translator('common')('copy')).toBe('User Copy EN');

      await service.changeLanguage('fr-FR');
      expect(service.translator('common')('copy')).toBe('User Copy EN');
    });

    it('should fall back to bundled translations when no user translations for current or fallback language', async () => {
      const userTranslations = {
        'de-DE': {
          common: { copy: 'Kopieren' },
        },
      };

      const service = await createI18nService({
        currentLanguage: 'de-DE',
        fallbackLanguage: 'de-DE',
        translations: userTranslations,
      });

      expect(service.translator('common')('copy')).toBe('Kopieren');

      await service.changeLanguage('fr-FR', 'es-ES');
      expect(service.translator('common')('copy')).toBe('Copy');
    });
  });
});

describe('bundled non-en-US backfill', () => {
  const getPath = (obj: unknown, path: string) =>
    path.split('.').reduce<unknown>((acc, k) => (acc as Record<string, unknown>)?.[k], obj);

  // Find a key present in en-US but missing from fr, so the test tracks bundled data.
  const findMissingKey = (): string => {
    const walk = (node: unknown, prefix: string): string | undefined => {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        const path = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === 'object') {
          const found = walk(v, path);
          if (found) return found;
        } else if (getPath(fr, path) === undefined) {
          return path;
        }
      }
      return undefined;
    };
    return walk(enUS, '')!;
  };

  beforeEach(() => {
    resetDeprecationWarnings();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the en-US string for a key missing from the bundled fr translations', async () => {
    const missing = findMissingKey();
    const [namespace = '', ...rest] = missing.split('.');
    const service = await createI18nService({ currentLanguage: 'fr' });
    expect(service.translator(namespace)(rest.join('.'))).toBe(getPath(enUS, missing));
  });

  it('keeps bundled fr strings where they exist', async () => {
    const service = await createI18nService({ currentLanguage: 'fr' });
    expect(service.translator('common')('copy')).toBe(getPath(fr, 'common.copy'));
  });

  it('lets user overrides win over bundled and en-US', async () => {
    const service = await createI18nService({
      currentLanguage: 'fr',
      translations: { fr: { common: { copy: 'Mon override' } } },
    });
    expect(service.translator('common')('copy')).toBe('Mon override');
  });

  it('backfills en-US after changeLanguage to fr', async () => {
    const missing = findMissingKey();
    const [namespace = '', ...rest] = missing.split('.');
    const service = await createI18nService({ currentLanguage: 'en-US' });
    await service.changeLanguage('fr');
    expect(service.translator(namespace)(rest.join('.'))).toBe(getPath(enUS, missing));
  });

  it('leaves the en-US path unchanged', async () => {
    const service = await createI18nService({ currentLanguage: 'en-US' });
    expect(service.getCurrentTranslations()).toEqual(enUS);
  });

  it('gives a non-bundled language (fr-CA) the en-US strings', async () => {
    const service = await createI18nService({ currentLanguage: 'fr-CA' });
    expect(service.getCurrentTranslations()).toEqual(enUS);
  });
});

describe('bundled fr/ja deprecation warning', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  const message = () => String(warn.mock.calls[0]?.[0]);

  beforeEach(() => {
    resetDeprecationWarnings();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('warns once when fr is used without user translations', async () => {
    await createI18nService({ currentLanguage: 'fr' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(message()).toContain('[Auth0 Universal Components]');
    expect(message()).toContain('"fr"');
    expect(message()).toContain('i18n.translations');
    expect(message()).toContain(
      'https://auth0.com/docs/get-started/universal-components/web/auth0-component-provider',
    );
  });

  it('warns once when ja is used without user translations', async () => {
    await createI18nService({ currentLanguage: 'ja' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(message()).toContain('"ja"');
  });

  it('does not warn again for the same language on re-initialization', async () => {
    await createI18nService({ currentLanguage: 'fr' });
    await createI18nService({ currentLanguage: 'fr' });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('warns separately per language', async () => {
    await createI18nService({ currentLanguage: 'fr' });
    await createI18nService({ currentLanguage: 'ja' });
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('does not warn when translations.fr is provided', async () => {
    await createI18nService({
      currentLanguage: 'fr',
      translations: { fr: { common: { copy: 'Copier' } } },
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn for en-US', async () => {
    await createI18nService({ currentLanguage: 'en-US' });
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn for fr-CA', async () => {
    await createI18nService({ currentLanguage: 'fr-CA' });
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns when changeLanguage switches to ja', async () => {
    const service = await createI18nService({ currentLanguage: 'en-US' });
    expect(warn).not.toHaveBeenCalled();
    await service.changeLanguage('ja');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(message()).toContain('"ja"');
  });
});

describe('I18nUtils', () => {
  describe('loadTranslationsWithFallback', () => {
    it('should return current language translations if available', async () => {
      const cache = new Map();
      const result = await I18nUtils.loadTranslationsWithFallback('en-US', 'en-US', cache);
      expect(result).toBeDefined();
      expect((result as Record<string, Record<string, string>>)?.common?.copy).toBe('Copy');
    });

    it('should fall back to en-US if current language not available', async () => {
      const cache = new Map();
      const result = await I18nUtils.loadTranslationsWithFallback('fr-FR', 'en-US', cache);
      expect(result).toBeDefined();
      expect((result as Record<string, Record<string, string>>)?.common?.copy).toBe('Copy');
    });

    it('should fall back to en-US if neither current nor fallback available', async () => {
      const cache = new Map();
      const result = await I18nUtils.loadTranslationsWithFallback('fr-FR', 'de-DE', cache);
      expect(result).toBeDefined();
      expect((result as Record<string, Record<string, string>>)?.common?.copy).toBe('Copy');
    });
  });

  describe('deepMerge', () => {
    it('should return target when source is null/undefined', () => {
      const target = { common: { copy: 'Copy' } };
      expect(I18nUtils.deepMerge(target, null)).toBe(target);
      expect(I18nUtils.deepMerge(target, undefined)).toBe(target);
    });

    it('should return source when target is null', () => {
      const source = { common: { copy: 'User Copy' } };
      expect(I18nUtils.deepMerge(null, source)).toBe(source);
    });

    it('should deep merge nested objects', () => {
      const target = {
        common: { copy: 'Copy', copied: 'Copied!', refresh: 'Refresh' },
        mfa: { title: 'MFA' },
      };
      const source = {
        common: { copy: 'User Copy' },
      };
      const result = I18nUtils.deepMerge(target, source) as Record<string, Record<string, string>>;
      expect(result?.common?.copy).toBe('User Copy');
      expect(result?.common?.copied).toBe('Copied!');
      expect(result?.common?.refresh).toBe('Refresh');
      expect(result?.mfa?.title).toBe('MFA');
    });

    it('should not mutate original objects', () => {
      const target = { common: { copy: 'Copy' } };
      const source = { common: { copy: 'User Copy' } };
      const result = I18nUtils.deepMerge(target, source) as Record<string, Record<string, string>>;
      expect(target.common.copy).toBe('Copy');
      expect(result?.common?.copy).toBe('User Copy');
    });
  });
});
