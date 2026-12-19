"use client";

import { useCallback, useSyncExternalStore } from "react";

// Upvotes in this browser session only. Votes are saved to accounts in the
// voting phase (Phase 6). One store keeps the list and detail pages in sync.
const STORAGE_KEY = "sph:upvotes";
const listeners = new Set<() => void>();
let cache: string[] | null = null;
const EMPTY: string[] = [];

function read(): string[] {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    cache = Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: string[]) {
  cache = next;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be unavailable (private mode). Keep the in-memory value.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUpvotes() {
  const voted = useSyncExternalStore(subscribe, read, () => EMPTY);

  const toggle = useCallback((slug: string) => {
    const current = read();
    write(current.includes(slug) ? current.filter((id) => id !== slug) : [...current, slug]);
  }, []);

  const hasVoted = useCallback((slug: string) => voted.includes(slug), [voted]);
  const votesFor = useCallback((slug: string) => (voted.includes(slug) ? 1 : 0), [voted]);

  return { hasVoted, votesFor, toggle };
}
