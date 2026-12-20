"use client";

import { useEffect } from "react";
import { hydrateVoteStore } from "@/lib/votes/client";

type VoteHydratorProps = {
  votingEnabled: boolean;
  isAuthenticated: boolean;
  votedIds: string[];
};

export function VoteHydrator({ votingEnabled, isAuthenticated, votedIds }: VoteHydratorProps) {
  useEffect(() => {
    hydrateVoteStore({ votingEnabled, isAuthenticated, votedIds });
  }, [votingEnabled, isAuthenticated, votedIds]);

  return null;
}
