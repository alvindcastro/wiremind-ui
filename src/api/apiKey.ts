import { useSyncExternalStore } from 'react';

// sessionStorage belongs to one tab and is cleared when that tab closes.
const STORAGE_NAME = 'wiremind.apiKey';

interface ApiKeyState {
  key: string | null;
  asking: boolean;
  /** Why the API refused the last key. Empty if there was none. */
  reason: string;
}

let state: ApiKeyState = { key: sessionStorage.getItem(STORAGE_NAME), asking: false, reason: '' };
const listeners = new Set<() => void>();

function update(change: Partial<ApiKeyState>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

/** After set or forget, reset the queries too, so no evidence from another key stays. */
export const apiKey = {
  get: () => state.key,
  set(key: string) {
    sessionStorage.setItem(STORAGE_NAME, key);
    update({ key, asking: false, reason: '' });
  },
  forget() {
    sessionStorage.removeItem(STORAGE_NAME);
    update({ key: null, asking: false, reason: '' });
  },
  ask: (reason = '') => update({ asking: true, reason }),
  dismiss: () => update({ asking: false }),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useApiKey() {
  return useSyncExternalStore(subscribe, () => state);
}
