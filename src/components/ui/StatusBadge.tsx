import type { ProjectStage } from "@/lib/types";

const variants: Record<ProjectStage, string> = {
  Mainnet: "status-live",
  Testnet: "status-test",
  "In development": "status-dev",
};

// Shape plus text, so status never depends on color alone.
export function StatusBadge({ stage }: { stage: ProjectStage }) {
  return (
    <span className={`status ${variants[stage]}`}>
      <span className="status-dot" aria-hidden="true" />
      {stage}
    </span>
  );
}
