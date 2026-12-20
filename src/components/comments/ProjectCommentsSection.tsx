import { Suspense } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { getCurrentUser } from "@/lib/auth/user";
import { listProjectComments } from "@/lib/comments/queries";
import type { ProjectComment } from "@/lib/comments/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ProjectCommentsClient } from "./ProjectCommentsClient";

type ProjectCommentsSectionProps = {
  projectId?: string;
  projectSlug: string;
  projectOwnerId?: string;
  dict: Dictionary;
};

async function CommentsWithViewer({
  projectId,
  projectSlug,
  projectOwnerId,
  initialComments,
  supabaseEnabled,
}: {
  projectId: string;
  projectSlug: string;
  projectOwnerId?: string;
  initialComments: ProjectComment[];
  supabaseEnabled: boolean;
}) {
  const user = await getCurrentUser();
  return (
    <ProjectCommentsClient
      projectId={projectId}
      projectSlug={projectSlug}
      projectOwnerId={projectOwnerId}
      initialComments={initialComments}
      currentUserId={user?.id ?? null}
      supabaseEnabled={supabaseEnabled}
    />
  );
}

export async function ProjectCommentsSection({
  projectId,
  projectSlug,
  projectOwnerId,
  dict,
}: ProjectCommentsSectionProps) {
  // No database id: either no database is connected, or this seed listing's
  // directory row has not been created yet (directory_listings migration).
  if (!projectId) {
    return (
      <section className="comments-section" id="comments" aria-labelledby="comments-heading">
        <div className="comments-head">
          <h2 id="comments-heading" className="showcase-heading">
            {dict.comments.heading}
          </h2>
        </div>
        <p className="comments-note">
          {isSupabaseConfigured() ? dict.comments.seedNote : dict.comments.unconfiguredNote}
        </p>
      </section>
    );
  }

  const supabaseEnabled = isSupabaseConfigured();
  const initialComments = await listProjectComments(projectId);

  if (!supabaseEnabled) {
    return (
      <ProjectCommentsClient
        projectId={projectId}
        projectSlug={projectSlug}
        projectOwnerId={projectOwnerId}
        initialComments={initialComments}
        currentUserId={null}
        supabaseEnabled={false}
      />
    );
  }

  return (
    <Suspense
      fallback={
        <ProjectCommentsClient
          projectId={projectId}
          projectSlug={projectSlug}
          projectOwnerId={projectOwnerId}
          initialComments={initialComments}
          currentUserId={null}
          supabaseEnabled
        />
      }
    >
      <CommentsWithViewer
        projectId={projectId}
        projectSlug={projectSlug}
        projectOwnerId={projectOwnerId}
        initialComments={initialComments}
        supabaseEnabled
      />
    </Suspense>
  );
}
