import React from 'react';

const RELOAD_STORAGE_KEY = 'ainance_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 10_000;

export const isChunkLoadError = (error: unknown): boolean => {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error);
  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /Loading chunk [\d]+ failed/i.test(message) ||
    /ChunkLoadError/i.test(message) ||
    /error loading dynamically imported module/i.test(message)
  );
};

export const tryReloadForChunkError = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const lastReload = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || '0');
    const now = Date.now();
    if (now - lastReload < RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
  } catch {
    // sessionStorage が使えない環境でも 1 回リロードを試みる
  }
  window.location.reload();
  return true;
};

export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      const module = await factory();
      return module;
    } catch (error) {
      if (isChunkLoadError(error) && tryReloadForChunkError()) {
        // リロード完了まで Suspense のローディング表示を維持
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}
