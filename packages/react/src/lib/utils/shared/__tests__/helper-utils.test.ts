import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  formatNumber,
  getRelativeTimeLabel,
  openHttpsUrlInNewTab,
  resolveOrFalse,
  scrollToStart,
} from '../helper-utils';

const mockT = ((_key: string, vars?: Record<string, unknown>, fallback?: string): string => {
  const template = fallback ?? '';
  if (!vars) return template;
  return template.replace(/\$\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}) as unknown as Parameters<typeof getRelativeTimeLabel>[1];

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

const NOW = new Date('2026-05-18T12:00:00.000Z').getTime();
const ago = (elapsedMs: number): number => NOW - elapsedMs;

describe('helper-utils', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getRelativeTimeLabel', () => {
    beforeEach(() => {
      vi.spyOn(Date, 'now').mockReturnValue(NOW);
    });

    describe('missing or invalid input', () => {
      it('returns "Never" when the timestamp is 0 / falsy', () => {
        expect(getRelativeTimeLabel(0, mockT)).toBe('Never');
      });

      it('returns "Never" for NaN', () => {
        expect(getRelativeTimeLabel(Number.NaN, mockT)).toBe('Never');
      });
    });

    describe('just now', () => {
      it('returns "Just now" when under a minute has elapsed', () => {
        expect(getRelativeTimeLabel(ago(30 * SECOND), mockT)).toBe('Just now');
      });

      it('returns "Just now" at 59 seconds', () => {
        expect(getRelativeTimeLabel(ago(59 * SECOND), mockT)).toBe('Just now');
      });
    });

    describe('minutes', () => {
      it('uses the singular unit at exactly one minute', () => {
        expect(getRelativeTimeLabel(ago(MINUTE), mockT)).toBe('1 minute ago');
      });

      it('uses the plural unit for multiple minutes', () => {
        expect(getRelativeTimeLabel(ago(45 * MINUTE), mockT)).toBe('45 minutes ago');
      });

      it('formats 59 whole minutes as minutes', () => {
        expect(getRelativeTimeLabel(ago(59 * MINUTE), mockT)).toBe('59 minutes ago');
      });

      it('appends trailing seconds as a second unit', () => {
        expect(getRelativeTimeLabel(ago(5 * MINUTE + 30 * SECOND), mockT)).toBe(
          '5 minutes 30 sec ago',
        );
      });

      it('omits seconds when the minute is exact', () => {
        expect(getRelativeTimeLabel(ago(5 * MINUTE), mockT)).toBe('5 minutes ago');
      });
    });

    describe('hours', () => {
      it('uses the singular unit at exactly one hour', () => {
        expect(getRelativeTimeLabel(ago(HOUR), mockT)).toBe('1 hour ago');
      });

      it('uses the plural unit for multiple hours', () => {
        expect(getRelativeTimeLabel(ago(3 * HOUR), mockT)).toBe('3 hours ago');
      });

      it('formats 23 whole hours as hours', () => {
        expect(getRelativeTimeLabel(ago(23 * HOUR), mockT)).toBe('23 hours ago');
      });

      it('appends trailing minutes as a second unit', () => {
        expect(getRelativeTimeLabel(ago(2 * HOUR + 15 * MINUTE), mockT)).toBe(
          '2 hours 15 minutes ago',
        );
      });

      it('ignores seconds once the elapsed time reaches hours', () => {
        expect(getRelativeTimeLabel(ago(HOUR + 30 * SECOND), mockT)).toBe('1 hour ago');
      });
    });

    describe('days', () => {
      it('uses the singular unit at exactly one day', () => {
        expect(getRelativeTimeLabel(ago(DAY), mockT)).toBe('1 day ago');
      });

      it('uses the plural unit for multiple days', () => {
        expect(getRelativeTimeLabel(ago(2 * DAY), mockT)).toBe('2 days ago');
      });

      it('formats 6 whole days as days', () => {
        expect(getRelativeTimeLabel(ago(6 * DAY), mockT)).toBe('6 days ago');
      });

      it('appends trailing hours as a second unit', () => {
        expect(getRelativeTimeLabel(ago(3 * DAY + 4 * HOUR), mockT)).toBe('3 days 4 hours ago');
      });
    });

    describe('weeks', () => {
      it('uses the singular unit at exactly one week', () => {
        expect(getRelativeTimeLabel(ago(WEEK), mockT)).toBe('1 week ago');
      });

      it('uses the plural unit for multiple weeks', () => {
        expect(getRelativeTimeLabel(ago(2 * WEEK), mockT)).toBe('2 weeks ago');
      });

      it('stays in weeks through the 28-29 day gap rather than showing "0 months"', () => {
        expect(getRelativeTimeLabel(ago(28 * DAY), mockT)).toBe('4 weeks ago');
        expect(getRelativeTimeLabel(ago(29 * DAY), mockT)).toBe('4 weeks ago');
      });
    });

    describe('months', () => {
      it('uses the singular unit at roughly one month (30 days)', () => {
        expect(getRelativeTimeLabel(ago(30 * DAY), mockT)).toBe('1 month ago');
      });

      it('uses the plural unit for multiple months', () => {
        expect(getRelativeTimeLabel(ago(90 * DAY), mockT)).toBe('3 months ago');
      });

      it('stays in months through the 360-364 day gap rather than showing "0 years"', () => {
        expect(getRelativeTimeLabel(ago(360 * DAY), mockT)).toBe('12 months ago');
        expect(getRelativeTimeLabel(ago(364 * DAY), mockT)).toBe('12 months ago');
      });
    });

    describe('years', () => {
      it('uses the singular unit at roughly one year (365 days)', () => {
        expect(getRelativeTimeLabel(ago(365 * DAY), mockT)).toBe('1 year ago');
      });

      it('uses the plural unit for multiple years', () => {
        expect(getRelativeTimeLabel(ago(730 * DAY), mockT)).toBe('2 years ago');
      });
    });

    it('reads unit labels from the translator rather than the fallback', () => {
      const translate = ((
        key: string,
        vars?: Record<string, unknown>,
        fallback?: string,
      ): string => {
        const overrides: Record<string, string> = {
          'time.ago_template': 'il y a ${value}',
          'time.hours': 'heures',
        };
        const template = overrides[key] ?? fallback ?? '';
        if (!vars) return template;
        return template.replace(/\$\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
      }) as unknown as typeof mockT;

      expect(getRelativeTimeLabel(ago(3 * HOUR), translate)).toBe('il y a 3 heures');
    });
  });
});

describe('formatNumber', () => {
  it.each([
    { num: 0, expected: '0' },
    { num: 200, expected: '200' },
    { num: 1000, expected: '1,000' },
    { num: 5000, expected: '5,000' },
  ])('formats $num as $expected', ({ num, expected }) => {
    expect(formatNumber(num, 'en-US')).toBe(expected);
  });

  it.each([undefined, null, NaN])('falls back to 0 for %s', (num) => {
    expect(formatNumber(num, 'en-US')).toBe('0');
  });

  it('groups digits for the given locale', () => {
    expect(formatNumber(5000, 'de-DE')).toBe('5.000');
  });
});

describe('openHttpsUrlInNewTab', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('opens an https URL in a new tab without opener or referrer', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    expect(openHttpsUrlInNewTab('https://auth0.example.com/ticket?id=1')).toBe(true);
    expect(open).toHaveBeenCalledWith(
      'https://auth0.example.com/ticket?id=1',
      '_blank',
      'noopener,noreferrer',
    );
  });

  it.each([
    'javascript:alert(1)',
    'http://auth0.example.com',
    'data:text/html,hi',
    'not a url',
    '',
  ])('does not open %s', (url) => {
    const open = vi.spyOn(window, 'open');

    expect(openHttpsUrlInNewTab(url)).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });
});

describe('resolveOrFalse', () => {
  it.each([
    ['a sync result', () => true, true],
    ['an async result', async () => false, false],
    [
      'a sync throw',
      () => {
        throw new Error('boom');
      },
      false,
    ],
    ['an async rejection', () => Promise.reject(new Error('boom')), false],
  ])('returns the outcome of %s', async (_name, action, expected) => {
    await expect(resolveOrFalse(action)).resolves.toBe(expected);
  });
});

describe('scrollToStart', () => {
  const root = () => document.scrollingElement ?? document.documentElement;

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('resets only the nearest scrollable ancestor', () => {
    document.body.innerHTML =
      '<div id="scroller" style="overflow-y: auto"><h2 id="title"></h2></div>';
    const scroller = document.getElementById('scroller') as HTMLElement;
    Object.defineProperty(scroller, 'scrollHeight', { value: 500 });
    Object.defineProperty(scroller, 'clientHeight', { value: 100 });
    scroller.scrollTop = 200;
    root().scrollTop = 300;

    scrollToStart(document.getElementById('title'));

    expect(scroller.scrollTop).toBe(0);
    expect(root().scrollTop).toBe(300);
  });

  it('resets the page when body is the only overflow ancestor', () => {
    document.body.style.overflowX = 'hidden';
    document.body.innerHTML = '<h2 id="title"></h2>';
    Object.defineProperty(document.body, 'scrollHeight', { value: 500, configurable: true });
    Object.defineProperty(document.body, 'clientHeight', { value: 100, configurable: true });
    root().scrollTop = 300;

    scrollToStart(document.getElementById('title'));

    expect(root().scrollTop).toBe(0);
    document.body.style.overflowX = '';
  });

  it('resets the page when no ancestor scrolls', () => {
    document.body.innerHTML = '<div><h2 id="title"></h2></div>';
    root().scrollTop = 300;

    scrollToStart(document.getElementById('title'));

    expect(root().scrollTop).toBe(0);
  });
});
