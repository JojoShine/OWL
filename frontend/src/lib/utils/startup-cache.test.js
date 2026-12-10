import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getStorageKey } from './storage-key';
import { clearStartupCache, invalidateStartupDataAfter, loadStartupData, refreshStartupCache, subscribeToStartupData } from './startup-cache';

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto);
  localStorage.setItem(getStorageKey('token'), 'first-session');
});

afterEach(() => {
  clearStartupCache();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('reuses data before expiry and fetches again after expiry or an account change', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1_000);
  const fetchMenus = vi.fn().mockResolvedValue({ businessMenus: ['example'] });

  await Promise.all([loadStartupData('menus', fetchMenus), loadStartupData('menus', fetchMenus)]);
  expect(await loadStartupData('menus', fetchMenus)).toEqual({ businessMenus: ['example'] });
  expect(fetchMenus).toHaveBeenCalledTimes(1);
  expect(sessionStorage.getItem(getStorageKey('startup-cache:v1'))).not.toContain('first-session');

  now.mockReturnValue(121_000);
  await loadStartupData('menus', fetchMenus);
  expect(fetchMenus).toHaveBeenCalledTimes(2);

  localStorage.setItem(getStorageKey('token'), 'second-session');
  fetchMenus.mockResolvedValue({ businessMenus: ['other'] });
  expect(await loadStartupData('menus', fetchMenus)).toEqual({ businessMenus: ['other'] });
  expect(fetchMenus).toHaveBeenCalledTimes(3);
});

it('refreshes mounted resources after a write or a manual cache refresh', async () => {
  const fetchConfig = vi.fn().mockResolvedValue({ enable_theme_switch: true });
  const refresh = vi.fn(async () => {
    await loadStartupData('system-config', fetchConfig, { refresh: true });
    return true;
  });
  const unsubscribe = subscribeToStartupData('system-config', refresh);
  try {
    await loadStartupData('system-config', fetchConfig);
    await invalidateStartupDataAfter(Promise.resolve({ success: true }), 'system-config');
    await refresh.mock.results[0].value;
    expect(fetchConfig).toHaveBeenCalledTimes(2);
    expect(await refreshStartupCache()).toBe(true);
    expect(fetchConfig).toHaveBeenCalledTimes(3);
    await loadStartupData('system-config', fetchConfig);
    expect(fetchConfig).toHaveBeenCalledTimes(3);
  } finally {
    unsubscribe();
  }
});

it('discards a response that settles after the current session changes', async () => {
  let finishOldRequest;
  const firstRequest = loadStartupData('menus', () => new Promise(resolve => { finishOldRequest = resolve; }));
  const stale = expect(firstRequest).rejects.toMatchObject({ name: 'AbortError' });
  await vi.waitFor(() => expect(finishOldRequest).toBeTypeOf('function'));

  localStorage.setItem(getStorageKey('token'), 'second-session');
  await loadStartupData('menus', () => Promise.resolve(['new']));
  finishOldRequest(['old']);
  await stale;
  expect(await loadStartupData('menus', vi.fn())).toEqual(['new']);
});
