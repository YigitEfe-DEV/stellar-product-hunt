import { getUserVotedProjectIds } from "@/lib/votes/queries";
import { VoteHydrator } from "./VoteHydrator";

export async function VoteHydratorServer() {
  const state = await getUserVotedProjectIds();
  return (
    <VoteHydrator
      votingEnabled={state.votingEnabled}
      isAuthenticated={state.isAuthenticated}
      votedIds={state.votedIds}
    />
  );
}
