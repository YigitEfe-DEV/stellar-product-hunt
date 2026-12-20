"use client";

import { useCallback, useSyncExternalStore } from "react";
import { setProjectVote } from "./actions";

export type VotableProject = {
  id?: string;
  slug: string;
  voteCount?: number;
};

export type ToggleOutcome =
  | { ok: true; mode: "server" | "local"; voted: boolean }
  | { ok: false; reason: "auth_required" | "pending" | "failed" };

type VoteSnapshot = {
  hydrated: boolean;
  votingEnabled: boolean;
  isAuthenticated: boolean;
  sessionVotedSlugs: string[];
  serverVotedIds: ReadonlySet<string>;
  countOverrides: ReadonlyMap<string, number>;
  pendingIds: ReadonlySet<string>;
};

const STORAGE_KEY = "sph:upvotes";
const listeners = new Set<() => void>();
const hydrationWaiters = new Set<() => void>();

const SERVER_SNAPSHOT: VoteSnapshot = {
  hydrated: false,
  votingEnabled: false,
  isAuthenticated: false,
  sessionVotedSlugs: [],
  serverVotedIds: new Set<string>(),
  countOverrides: new Map<string, number>(),
  pendingIds: new Set<string>(),
};

let sessionLoaded = false;
let snapshot: VoteSnapshot = SERVER_SNAPSHOT;

function emit(next: VoteSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function loadSessionSlugs(): string[] {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function saveSessionSlugs(slugs: string[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Private browsing or quota errors: keep in-memory state.
  }
}

function getClientSnapshot(): VoteSnapshot {
  if (!sessionLoaded) {
    sessionLoaded = true;
    const slugs = loadSessionSlugs();
    if (slugs.length > 0) {
      snapshot = { ...snapshot, sessionVotedSlugs: slugs };
    }
  }
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function waitForHydration(timeoutMs = 2000): Promise<void> {
  if (getClientSnapshot().hydrated) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      hydrationWaiters.delete(done);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    hydrationWaiters.add(done);
  });
}

export function hydrateVoteStore(data: {
  votingEnabled: boolean;
  isAuthenticated: boolean;
  votedIds: string[];
}) {
  const current = getClientSnapshot();
  const nextServerVoted = new Set(data.votedIds);

  // Preserve optimistic state for any in-flight mutations.
  for (const id of current.pendingIds) {
    if (current.serverVotedIds.has(id)) {
      nextServerVoted.add(id);
    } else {
      nextServerVoted.delete(id);
    }
  }

  const nextOverrides = new Map<string, number>();
  for (const [id, count] of current.countOverrides) {
    if (current.pendingIds.has(id)) {
      nextOverrides.set(id, count);
    }
  }

  emit({
    ...current,
    hydrated: true,
    votingEnabled: data.votingEnabled,
    isAuthenticated: data.isAuthenticated,
    serverVotedIds: nextServerVoted,
    countOverrides: nextOverrides,
  });

  for (const waiter of Array.from(hydrationWaiters)) {
    waiter();
  }
}

function rollbackVote(
  projectId: string,
  wasVoted: boolean,
  hadPrevOverride: boolean,
  prevCount: number,
  patch?: Partial<Pick<VoteSnapshot, "isAuthenticated" | "votingEnabled">>,
) {
  const latest = getClientSnapshot();
  const clearedPending = new Set(latest.pendingIds);
  clearedPending.delete(projectId);

  const rolledBackVoted = new Set(latest.serverVotedIds);
  if (wasVoted) rolledBackVoted.add(projectId);
  else rolledBackVoted.delete(projectId);

  const rolledBackCounts = new Map(latest.countOverrides);
  if (hadPrevOverride) rolledBackCounts.set(projectId, prevCount);
  else rolledBackCounts.delete(projectId);

  emit({
    ...latest,
    ...patch,
    serverVotedIds: rolledBackVoted,
    countOverrides: rolledBackCounts,
    pendingIds: clearedPending,
  });
}

export function useUpvotes() {
  const state = useSyncExternalStore(subscribe, getClientSnapshot, () => SERVER_SNAPSHOT);

  const usesServerVoting = useCallback(
    (project: VotableProject) =>
      Boolean(project.id) && (!state.hydrated || state.votingEnabled),
    [state.hydrated, state.votingEnabled],
  );

  const hasVoted = useCallback(
    (project: VotableProject) => {
      if (usesServerVoting(project) && project.id) {
        return state.serverVotedIds.has(project.id);
      }
      return state.sessionVotedSlugs.includes(project.slug);
    },
    [usesServerVoting, state.serverVotedIds, state.sessionVotedSlugs],
  );

  const votesFor = useCallback(
    (project: VotableProject) => {
      if (usesServerVoting(project) && project.id) {
        return state.countOverrides.get(project.id) ?? project.voteCount ?? 0;
      }
      return state.sessionVotedSlugs.includes(project.slug) ? 1 : 0;
    },
    [usesServerVoting, state.countOverrides, state.sessionVotedSlugs],
  );

  const isPending = useCallback(
    (projectId?: string) => (projectId ? state.pendingIds.has(projectId) : false),
    [state.pendingIds],
  );

  const toggle = useCallback(async (project: VotableProject): Promise<ToggleOutcome> => {
    // Wait briefly if a visitor clicks a submitted project before VoteHydrator streams in.
    if (project.id && !getClientSnapshot().hydrated) {
      await waitForHydration();
    }

    const current = getClientSnapshot();

    // Seed listings (no database id) or unconfigured environments keep session-only toggles.
    if (!project.id || (current.hydrated && !current.votingEnabled)) {
      const exists = current.sessionVotedSlugs.includes(project.slug);
      const nextSlugs = exists
        ? current.sessionVotedSlugs.filter((slug) => slug !== project.slug)
        : [...current.sessionVotedSlugs, project.slug];
      saveSessionSlugs(nextSlugs);
      emit({ ...current, sessionVotedSlugs: nextSlugs });
      return { ok: true, mode: "local", voted: !exists };
    }

    if (current.hydrated && !current.isAuthenticated) {
      return { ok: false, reason: "auth_required" };
    }

    const projectId = project.id;
    if (current.pendingIds.has(projectId)) {
      return { ok: false, reason: "pending" };
    }

    const wasVoted = current.serverVotedIds.has(projectId);
    const hadPrevOverride = current.countOverrides.has(projectId);
    const prevCount = current.countOverrides.get(projectId) ?? project.voteCount ?? 0;
    const desiredVoted = !wasVoted;
    const optimisticCount = Math.max(0, prevCount + (desiredVoted ? 1 : -1));

    const optimisticVotedIds = new Set(current.serverVotedIds);
    if (desiredVoted) optimisticVotedIds.add(projectId);
    else optimisticVotedIds.delete(projectId);

    const optimisticCounts = new Map(current.countOverrides);
    optimisticCounts.set(projectId, optimisticCount);

    const nextPending = new Set(current.pendingIds);
    nextPending.add(projectId);

    emit({
      ...current,
      serverVotedIds: optimisticVotedIds,
      countOverrides: optimisticCounts,
      pendingIds: nextPending,
    });

    try {
      const result = await setProjectVote(projectId, desiredVoted);

      if (result.ok) {
        const latest = getClientSnapshot();
        const clearedPending = new Set(latest.pendingIds);
        clearedPending.delete(projectId);

        const reconciledVoted = new Set(latest.serverVotedIds);
        if (result.voted) reconciledVoted.add(projectId);
        else reconciledVoted.delete(projectId);

        const reconciledCounts = new Map(latest.countOverrides);
        reconciledCounts.set(projectId, result.voteCount);

        emit({
          ...latest,
          serverVotedIds: reconciledVoted,
          countOverrides: reconciledCounts,
          pendingIds: clearedPending,
        });
        return { ok: true, mode: "server", voted: result.voted };
      }

      rollbackVote(projectId, wasVoted, hadPrevOverride, prevCount, {
        ...(result.reason === "auth_required" ? { isAuthenticated: false } : {}),
        ...(result.reason === "unconfigured" ? { votingEnabled: false } : {}),
      });

      return {
        ok: false,
        reason: result.reason === "auth_required" ? "auth_required" : "failed",
      };
    } catch {
      rollbackVote(projectId, wasVoted, hadPrevOverride, prevCount);
      return { ok: false, reason: "failed" };
    }
  }, []);

  return {
    hydrated: state.hydrated,
    votingEnabled: state.votingEnabled,
    isAuthenticated: state.isAuthenticated,
    usesServerVoting,
    hasVoted,
    votesFor,
    isPending,
    toggle,
  };
}
