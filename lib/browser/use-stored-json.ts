"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// The snapshot is a string, so unchanged storage returns a stable value.
export function useStoredJson<T>(key: string, fallback: T, changeEvent: string) {
  const subscribe = useCallback((notify: () => void) => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) notify();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(changeEvent, notify);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(changeEvent, notify);
    };
  }, [key, changeEvent]);
  const getSnapshot = useCallback(() => {
    try {
      return localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  }, [key]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const value = useMemo(() => {
    if (!snapshot) return fallback;
    try {
      const parsed: unknown = JSON.parse(snapshot);
      if (parsed === null || typeof parsed !== typeof fallback || Array.isArray(parsed) !== Array.isArray(fallback)) {
        return fallback;
      }
      return parsed as T;
    } catch {
      return fallback;
    }
  }, [snapshot, fallback]);
  return { value, hydrated: snapshot !== null };
}
