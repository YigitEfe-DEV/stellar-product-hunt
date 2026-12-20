"use client";

import { useI18n } from "@/i18n/client";
import { statusLabel } from "@/lib/projects/catalog";
import type { ProjectStatus } from "@/lib/projects/types";

// Shape plus text, so status never depends on color alone:
// filled dot = Live, ring = In development, dashed ring = Building.
export function StatusBadge({ status }: { status: ProjectStatus }) {
  const { dict } = useI18n();
  return (
    <span className={`status status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {statusLabel(dict, status)}
    </span>
  );
}
