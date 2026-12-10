import { getStorageKey } from './storage-key';

const CACHE_TTL = 120_000;
const requests = new Map();
const listeners = new Map();
const cacheKey = () => getStorageKey('startup-cache:v1');

function readToken() {
  try { return localStorage.getItem(getStorageKey('token')); } catch { return null; }
}

async function sessionFingerprint(token) {
  if (!token || token === 'preview-only' || !globalThis.crypto?.subtle) return null;
  try {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    return btoa(String.fromCharCode(...new Uint8Array(hash)));
  } catch {
    return null;
  }
}

function readEntries() {
  try { return JSON.parse(sessionStorage.getItem(cacheKey())) || {}; } catch { return {}; }
}

function writeEntry(name, entry) {
  try {
    const entries = readEntries();
    if (entry) entries[name] = entry;
    else delete entries[name];
    sessionStorage.setItem(cacheKey(), JSON.stringify(entries));
  } catch { /* Storage may be unavailable. The request still supplies the data. */ }
}

function forget(name) {
  requests.delete(name);
  writeEntry(name, null);
}

export function loadStartupData(name, fetchData, { refresh = false } = {}) {
  const token = readToken();
  const pending = requests.get(name);
  if (pending?.token === token && (!refresh || pending.refresh)) return pending.promise;
  if (refresh) forget(name);

  const request = { token, refresh };
  const ensureCurrent = () => {
    if (requests.get(name) !== request || readToken() !== token) {
      throw new DOMException('Startup request superseded', 'AbortError');
    }
  };
  request.promise = (async () => {
    const owner = await sessionFingerprint(token);
    ensureCurrent();
    const entry = owner && !refresh ? readEntries()[name] : null;
    if (entry?.owner === owner && entry?.expiresAt > Date.now()) return entry.data;

    const data = await fetchData();
    ensureCurrent();
    if (owner && data != null) writeEntry(name, { owner, expiresAt: Date.now() + CACHE_TTL, data });
    return data;
  })().finally(() => {
    if (requests.get(name) === request) requests.delete(name);
  });
  requests.set(name, request);
  return request.promise;
}

export function subscribeToStartupData(name, refresh) {
  const callbacks = listeners.get(name) || new Set();
  callbacks.add(refresh);
  listeners.set(name, callbacks);
  return () => {
    callbacks.delete(refresh);
    if (!callbacks.size) listeners.delete(name);
  };
}

export async function invalidateStartupDataAfter(request, name) {
  const response = await request;
  invalidateStartupData(name);
  return response;
}

export function invalidateStartupData(name) {
  forget(name);
  listeners.get(name)?.forEach(refresh => refresh());
}

export function clearStartupCache() {
  requests.clear();
  try { sessionStorage.removeItem(cacheKey()); } catch { /* Storage may be unavailable. */ }
}

export async function refreshStartupCache() {
  clearStartupCache();
  const refreshers = [...listeners.values()].flatMap(callbacks => [...callbacks]);
  const results = await Promise.all(refreshers.map(refresh => refresh()));
  return results.every(Boolean);
}
