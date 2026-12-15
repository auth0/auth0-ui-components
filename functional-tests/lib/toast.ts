import { expect, type Page } from '@playwright/test';

/**
 * Waits for toasts an action just produced, ignoring any already on screen. Toasts last a few
 * seconds and repeat the same text, so matching on text alone can pass on an older one.
 *
 * Create the watcher right before the action, then assert:
 *
 *   const toasts = await watchToasts(page);
 *   await memberManagement.inviteSubmitButton.click();
 *   await toasts.expectSuccess(t('member_management.invitation.create.success', { email }));
 */

const TOAST = '[data-sonner-toast]';
const SUCCESS_ATTR = 'success';
const ERROR_ATTR = 'error';

const DEFAULT_TIMEOUT_MS = 30_000;
const POLL_INTERVAL_MS = 100;
const SNAPSHOT_LIMIT = 1_500;

interface ToastRecord {
  type: string;
  text: string;
}

type ToastListener = (record: ToastRecord) => void;

const BINDING = '__ftToastAdded';
// One binding per page. Each watcher's observer reports under its own id, so watchers stay separate.
const watchersByPage = new WeakMap<Page, Map<number, ToastListener>>();
let nextWatcherId = 0;

// A MutationObserver catches toasts that appear and auto-dismiss before a poll tick, the main cause
// of flaky toast assertions under CI load. It reports each toast to Node as it is added, so a toast
// shown right before the app navigates away is still seen. A full page load drops the observer with
// the old document, so toasts shown after one are missed: create the watcher after any navigation.
async function startObserver(page: Page, listener: ToastListener): Promise<void> {
  let watchers = watchersByPage.get(page);
  if (!watchers) {
    const created = new Map<number, ToastListener>();
    watchersByPage.set(page, created);
    await page.exposeBinding(BINDING, (_source, id: number, record: ToastRecord) =>
      created.get(id)?.(record),
    );
    watchers = created;
  }
  nextWatcherId += 1;
  const id = nextWatcherId;
  watchers.set(id, listener);

  await page.evaluate(
    ({ selector, binding, watcherId }) => {
      const report = (window as unknown as Record<string, (id: number, record: unknown) => void>)[
        binding
      ];
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          for (const node of Array.from(mutation.addedNodes)) {
            if (!(node instanceof Element)) continue;
            const toasts = node.matches(selector)
              ? [node]
              : Array.from(node.querySelectorAll(selector));
            for (const toast of toasts) {
              void report(watcherId, {
                type: (toast as HTMLElement).dataset['type'] ?? '',
                text: (toast as HTMLElement).innerText ?? '',
              });
            }
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    },
    { selector: TOAST, binding: BINDING, watcherId: id },
  );
}

async function pageSnapshot(page: Page): Promise<string> {
  try {
    const snapshot = await page.locator('body').ariaSnapshot();
    return snapshot.length > SNAPSHOT_LIMIT ? `${snapshot.slice(0, SNAPSHOT_LIMIT)}\n…` : snapshot;
  } catch {
    return '<unavailable>';
  }
}

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function countContaining(texts: string[], message: string): number {
  const needle = normalize(message);
  return texts.filter((text) => normalize(text).includes(needle)).length;
}

export interface ToastWatcher {
  expectSuccess(message: string, options?: { timeout?: number }): Promise<void>;
  expectError(message: string, options?: { timeout?: number }): Promise<void>;
  expectAnyError(options?: { timeout?: number }): Promise<void>;
}

export async function watchToasts(page: Page): Promise<ToastWatcher> {
  // Records seen so far in this watcher's lifetime, split by type.
  const seen: Record<string, string[]> = { [SUCCESS_ATTR]: [], [ERROR_ATTR]: [] };

  // The observer only fires for nodes *added* after it attaches, so pre-existing toasts
  // are excluded by construction; no baseline snapshot is needed.
  await startObserver(page, ({ type, text }) => {
    if (!seen[type]) seen[type] = [];
    seen[type].push(text);
  });

  const waitFor = async (
    type: string,
    message: string,
    failOnError: boolean,
    timeout: number,
  ): Promise<void> => {
    let state = 'waiting' as 'found' | 'error' | 'waiting';

    const check = () => {
      if (countContaining(seen[type] ?? [], message) >= 1) state = 'found';
      else if (failOnError && (seen[ERROR_ATTR] ?? []).length > 0) state = 'error';
      else state = 'waiting';
      return state;
    };

    try {
      await expect.poll(check, { timeout, intervals: [POLL_INTERVAL_MS] }).not.toBe('waiting');
    } catch {
      const onScreen = await page.locator(TOAST).allInnerTexts();
      const allSeen = Object.values(seen).flat();
      let toastContext: string;
      if (allSeen.length > 0) {
        toastContext = `Toasts captured since watcher started: ${allSeen.join(' | ')}`;
      } else if (onScreen.length > 0) {
        toastContext = `Toasts on screen: ${onScreen.join(' | ')}`;
      } else {
        toastContext = 'No toasts seen or on screen.';
      }
      throw new Error(
        `Timed out after ${timeout}ms waiting for a new toast containing "${message}". ` +
          toastContext +
          `\nPage at timeout:\n${await pageSnapshot(page)}`,
      );
    }

    if (state === 'error') {
      throw new Error(
        `Expected a success toast "${message}", but the app reported an error: ${(seen[ERROR_ATTR] ?? []).join(' | ')}`,
      );
    }
  };

  return {
    expectSuccess: (message, options) =>
      waitFor(SUCCESS_ATTR, message, true, options?.timeout ?? DEFAULT_TIMEOUT_MS),
    expectError: (message, options) =>
      waitFor(ERROR_ATTR, message, false, options?.timeout ?? DEFAULT_TIMEOUT_MS),
    // An empty needle matches any text, so the first error toast counts.
    expectAnyError: (options) =>
      waitFor(ERROR_ATTR, '', false, options?.timeout ?? DEFAULT_TIMEOUT_MS),
  };
}
