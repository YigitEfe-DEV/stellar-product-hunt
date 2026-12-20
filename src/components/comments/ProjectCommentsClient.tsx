"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { format, plural } from "@/i18n/format";
import { createComment, deleteComment } from "@/lib/comments/actions";
import type { ProjectComment } from "@/lib/comments/types";
import {
  COMMENT_MAX_LENGTH,
  sanitizeCommentBody,
  validateCommentBody,
} from "@/lib/comments/validation";

type ProjectCommentsClientProps = {
  projectId: string;
  projectSlug: string;
  projectOwnerId?: string;
  initialComments: ProjectComment[];
  currentUserId: string | null;
  supabaseEnabled: boolean;
};

function formatCommentDate(iso: string, lang: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export function ProjectCommentsClient({
  projectId,
  projectSlug,
  projectOwnerId,
  initialComments,
  currentUserId,
  supabaseEnabled,
}: ProjectCommentsClientProps) {
  const { lang, dict } = useI18n();
  const copy = dict.comments;

  const [addedComments, setAddedComments] = useState<ProjectComment[]>([]);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const comments = useMemo(() => {
    const serverIds = new Set(initialComments.map((item) => item.id));
    const localOnly = addedComments.filter((item) => !serverIds.has(item.id));
    return [...localOnly, ...initialComments].filter((item) => !deletedIds.has(item.id));
  }, [addedComments, initialComments, deletedIds]);

  const sanitizedLength = sanitizeCommentBody(draft).length;
  const loginHref = `${localizePath(lang, "/login")}?next=${encodeURIComponent(
    localizePath(lang, `/projects/${projectSlug}#comments`),
  )}`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const checked = validateCommentBody(draft);
    if (!checked.ok) {
      setFormError(
        checked.error === "empty"
          ? copy.errorEmpty
          : format(copy.errorTooLong, { max: COMMENT_MAX_LENGTH }),
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await createComment(projectId, checked.body);
      if (result.ok) {
        setAddedComments((prev) => [result.comment, ...prev]);
        setDraft("");
        return;
      }
      if (result.reason === "empty") setFormError(copy.errorEmpty);
      else if (result.reason === "too_long")
        setFormError(format(copy.errorTooLong, { max: COMMENT_MAX_LENGTH }));
      else if (result.reason === "auth_required") setFormError(copy.errorAuth);
      else if (result.reason === "unconfigured") setFormError(copy.unconfiguredNote);
      else setFormError(copy.errorFailed);
    } catch {
      setFormError(copy.errorFailed);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string) {
    if (deletingIds.has(commentId)) return;
    setDeleteError(null);
    setDeletingIds((prev) => {
      const next = new Set(prev);
      next.add(commentId);
      return next;
    });

    try {
      const result = await deleteComment(commentId);
      if (result.ok) {
        setDeletedIds((prev) => {
          const next = new Set(prev);
          next.add(commentId);
          return next;
        });
        headingRef.current?.focus();
      } else if (result.reason === "auth_required") {
        setDeleteError(copy.errorAuth);
      } else if (result.reason === "unconfigured") {
        setDeleteError(copy.unconfiguredNote);
      } else {
        setDeleteError(copy.errorDeleteFailed);
      }
    } catch {
      setDeleteError(copy.errorDeleteFailed);
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(commentId);
        return next;
      });
    }
  }

  return (
    <section className="comments-section" id="comments" aria-labelledby="comments-heading">
      <div className="comments-head">
        <h2
          id="comments-heading"
          ref={headingRef}
          tabIndex={-1}
          className="showcase-heading"
        >
          {copy.heading}
        </h2>
        <span className="comments-count">{plural(lang, comments.length, copy.count)}</span>
      </div>

      {!supabaseEnabled ? (
        <p className="comments-note">{copy.unconfiguredNote}</p>
      ) : currentUserId ? (
        <form className="comment-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="comment-body" className="visually-hidden">
            {copy.fieldLabel}
          </label>
          <textarea
            id="comment-body"
            name="body"
            rows={3}
            maxLength={COMMENT_MAX_LENGTH}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (formError) setFormError(null);
            }}
            placeholder={copy.placeholder}
            aria-invalid={formError ? "true" : undefined}
            aria-describedby={formError ? "comment-error" : undefined}
            disabled={submitting}
          />
          <div className="comment-form-footer">
            <span className="comment-char-count" aria-live="off">
              {format(copy.charCount, {
                count: sanitizedLength,
                max: COMMENT_MAX_LENGTH,
              })}
            </span>
            <button
              type="submit"
              className="button"
              aria-disabled={submitting || undefined}
              aria-busy={submitting || undefined}
            >
              {submitting ? copy.submitting : copy.submit}
            </button>
          </div>
          {formError ? (
            <p id="comment-error" className="comment-error" role="alert">
              {formError}
            </p>
          ) : null}
        </form>
      ) : (
        <div className="comments-signin">
          <p>{copy.signInPrompt}</p>
          <Link href={loginHref} className="button-secondary">
            {copy.signInAction}
          </Link>
        </div>
      )}

      {deleteError ? (
        <p className="comment-error comment-delete-error" role="alert">
          {deleteError}
        </p>
      ) : null}

      {comments.length === 0 ? (
        <p className="comments-empty">{copy.empty}</p>
      ) : (
        <ol className="comments-list">
          {comments.map((comment) => {
            const hasDisplayName = Boolean(comment.author.displayName?.trim());
            const authorName = hasDisplayName
              ? comment.author.displayName!
              : `@${comment.author.username}`;
            const isOwner = Boolean(projectOwnerId && comment.authorId === projectOwnerId);
            const canDelete = currentUserId === comment.authorId;
            const isDeleting = deletingIds.has(comment.id);
            const formattedDate = formatCommentDate(comment.createdAt, lang);

            return (
              <li key={comment.id} className="comment-item">
                <div className="comment-header">
                  <Link
                    href={localizePath(lang, `/u/${comment.author.username}`)}
                    className="comment-author-link"
                  >
                    <UserAvatar
                      user={{
                        name: comment.author.displayName ?? comment.author.username,
                        avatarUrl: comment.author.avatarUrl,
                      }}
                      size={32}
                      lang={lang}
                    />
                    <span className="comment-author-names">
                      <span className="comment-author-name">{authorName}</span>
                      {hasDisplayName ? (
                        <span className="comment-author-handle">@{comment.author.username}</span>
                      ) : null}
                    </span>
                  </Link>
                  <div className="comment-meta">
                    {isOwner ? <span className="comment-badge">{copy.makerBadge}</span> : null}
                    {comment.author.isAmbassador ? (
                      <span className="comment-badge comment-badge-ambassador">
                        {copy.ambassadorBadge}
                      </span>
                    ) : null}
                    <time className="comment-time" dateTime={comment.createdAt}>
                      {formattedDate}
                    </time>
                    {canDelete ? (
                      <button
                        type="button"
                        className="comment-delete"
                        aria-label={format(copy.deleteLabel, { date: formattedDate })}
                        aria-disabled={isDeleting || undefined}
                        aria-busy={isDeleting || undefined}
                        onClick={() => handleDelete(comment.id)}
                      >
                        {isDeleting ? copy.deleting : copy.delete}
                      </button>
                    ) : null}
                  </div>
                </div>
                <p className="comment-body">{comment.body}</p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
