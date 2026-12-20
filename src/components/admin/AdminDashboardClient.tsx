"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AmbassadorBadge } from "@/components/ambassador/AmbassadorBadge";
import { FormMessage } from "@/components/auth/FormMessage";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import {
  adminDeleteComment,
  adminDeleteProject,
  reviewAmbassadorApplication,
  setMemberAmbassadorStatus,
  setProjectFeatured,
  type AdminActionError,
} from "@/lib/admin/actions";
import type {
  AdminApplication,
  AdminComment,
  AdminMember,
  AdminProject,
} from "@/lib/admin/types";
import type { ProjectCategoryId } from "@/lib/projects/types";

type AdminTab = "applications" | "projects" | "comments" | "members";
const TAB_ORDER: AdminTab[] = ["applications", "projects", "comments", "members"];

type AdminDashboardClientProps = {
  initialApplications: AdminApplication[];
  initialProjects: AdminProject[];
  initialComments: AdminComment[];
  initialMembers: AdminMember[];
  loadError?: boolean;
};

function formatUtcDate(iso: string | null, lang: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export function AdminDashboardClient({
  initialApplications,
  initialProjects,
  initialComments,
  initialMembers,
  loadError,
}: AdminDashboardClientProps) {
  const { lang, dict } = useI18n();
  const copy = dict.admin;

  const [activeTab, setActiveTab] = useState<AdminTab>("applications");
  const [applications, setApplications] = useState<AdminApplication[]>(initialApplications);
  const [projects, setProjects] = useState<AdminProject[]>(initialProjects);
  const [comments, setComments] = useState<AdminComment[]>(initialComments);
  const [members, setMembers] = useState<AdminMember[]>(initialMembers);

  const [notesByApp, setNotesByApp] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(
    loadError ? copy.loadError : null,
  );
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const tabRefs = useRef<Partial<Record<AdminTab, HTMLButtonElement | null>>>({});
  const cancelProjectDeleteRef = useRef<HTMLButtonElement | null>(null);
  const cancelCommentDeleteRef = useRef<HTMLButtonElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (confirmDeleteProjectId) {
      cancelProjectDeleteRef.current?.focus();
    }
  }, [confirmDeleteProjectId]);

  useEffect(() => {
    if (confirmDeleteCommentId) {
      cancelCommentDeleteRef.current?.focus();
    }
  }, [confirmDeleteCommentId]);

  const pendingApplications = applications.filter((app) => app.status === "pending");
  const reviewedApplications = applications.filter((app) => app.status !== "pending");

  function mapError(reason: AdminActionError): string {
    if (reason === "forbidden") return copy.errors.forbidden;
    if (reason === "already_reviewed") return copy.errors.alreadyReviewed;
    if (reason === "migration_required") return copy.errors.migrationRequired;
    return copy.errors.failed;
  }

  function resetConfirmStates() {
    setConfirmDeleteProjectId(null);
    setConfirmDeleteCommentId(null);
  }

  function clearFeedback() {
    setActionError(null);
    setActionSuccess(null);
  }

  function selectTab(next: AdminTab) {
    resetConfirmStates();
    setActiveTab(next);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: AdminTab) {
    const idx = TAB_ORDER.indexOf(current);
    let next: AdminTab | null = null;
    if (event.key === "ArrowRight") next = TAB_ORDER[(idx + 1) % TAB_ORDER.length];
    else if (event.key === "ArrowLeft")
      next = TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length];
    else if (event.key === "Home") next = TAB_ORDER[0];
    else if (event.key === "End") next = TAB_ORDER[TAB_ORDER.length - 1];
    if (!next) return;
    event.preventDefault();
    selectTab(next);
    tabRefs.current[next]?.focus();
  }

  async function handleReview(applicationId: string, decision: "approved" | "rejected") {
    const key = `app:${applicationId}:${decision}`;
    if (busyKey) return;
    resetConfirmStates();
    clearFeedback();
    setBusyKey(key);
    try {
      const result = await reviewAmbassadorApplication({
        applicationId,
        decision,
        reviewerNotes: notesByApp[applicationId],
      });
      if (!result.ok) {
        setActionError(mapError(result.reason));
        return;
      }
      const updated = result.application;
      setApplications((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                status: updated.status,
                reviewedBy: updated.reviewedBy,
                reviewedAt: updated.reviewedAt,
                reviewerNotes: updated.reviewerNotes,
                updatedAt: updated.updatedAt,
                reviewer: updated.reviewerUsername
                  ? {
                      username: updated.reviewerUsername,
                      displayName: updated.reviewerDisplayName,
                    }
                  : item.reviewer,
              }
            : item,
        ),
      );
      if (updated.status === "approved") {
        setMembers((prev) =>
          prev.map((member) =>
            member.id === updated.userId ? { ...member, isAmbassador: true } : member,
          ),
        );
        setComments((prev) =>
          prev.map((comment) =>
            comment.authorId === updated.userId
              ? { ...comment, authorIsAmbassador: true }
              : comment,
          ),
        );
      }
      setActionSuccess(
        decision === "approved"
          ? copy.feedback.applicationApproved
          : copy.feedback.applicationRejected,
      );
      feedbackRef.current?.focus();
    } catch {
      setActionError(copy.errors.failed);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleFeatured(project: AdminProject) {
    const key = `proj-feat:${project.id}`;
    if (busyKey) return;
    resetConfirmStates();
    clearFeedback();
    setBusyKey(key);
    try {
      const result = await setProjectFeatured({
        projectId: project.id,
        featured: !project.isFeatured,
      });
      if (!result.ok) {
        setActionError(mapError(result.reason));
        return;
      }
      setProjects((prev) =>
        prev.map((item) =>
          item.id === result.projectId ? { ...item, isFeatured: result.isFeatured } : item,
        ),
      );
      setActionSuccess(
        result.isFeatured ? copy.feedback.projectFeatured : copy.feedback.projectUnfeatured,
      );
    } catch {
      setActionError(copy.errors.failed);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteProject(projectId: string) {
    const key = `proj-del:${projectId}`;
    if (busyKey) return;
    clearFeedback();
    setBusyKey(key);
    try {
      const result = await adminDeleteProject({ projectId });
      if (!result.ok) {
        setActionError(mapError(result.reason));
        return;
      }
      setProjects((prev) => prev.filter((item) => item.id !== projectId));
      setComments((prev) => prev.filter((item) => item.projectId !== projectId));
      setConfirmDeleteProjectId(null);
      setActionSuccess(copy.feedback.projectDeleted);
      feedbackRef.current?.focus();
    } catch {
      setActionError(copy.errors.failed);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteComment(commentId: string) {
    const key = `cmt-del:${commentId}`;
    if (busyKey) return;
    clearFeedback();
    setBusyKey(key);
    try {
      const result = await adminDeleteComment({ commentId });
      if (!result.ok) {
        setActionError(mapError(result.reason));
        return;
      }
      setComments((prev) => prev.filter((item) => item.id !== commentId));
      setConfirmDeleteCommentId(null);
      setActionSuccess(copy.feedback.commentDeleted);
      feedbackRef.current?.focus();
    } catch {
      setActionError(copy.errors.failed);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleAmbassador(member: AdminMember) {
    const key = `amb:${member.id}`;
    if (busyKey) return;
    resetConfirmStates();
    clearFeedback();
    setBusyKey(key);
    try {
      const result = await setMemberAmbassadorStatus({
        userId: member.id,
        isAmbassador: !member.isAmbassador,
      });
      if (!result.ok) {
        setActionError(mapError(result.reason));
        return;
      }
      setMembers((prev) =>
        prev.map((item) =>
          item.id === result.userId ? { ...item, isAmbassador: result.isAmbassador } : item,
        ),
      );
      setComments((prev) =>
        prev.map((comment) =>
          comment.authorId === result.userId
            ? { ...comment, authorIsAmbassador: result.isAmbassador }
            : comment,
        ),
      );
      setActionSuccess(
        format(
          result.isAmbassador
            ? copy.feedback.ambassadorGranted
            : copy.feedback.ambassadorRevoked,
          { username: member.username },
        ),
      );
    } catch {
      setActionError(copy.errors.failed);
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-stats">
        <div className="admin-stat">
          <span className="admin-stat-value">{pendingApplications.length}</span>
          <span className="admin-stat-label">{copy.stats.pendingApplications}</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-value">{projects.length}</span>
          <span className="admin-stat-label">{copy.stats.projects}</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-value">{comments.length}</span>
          <span className="admin-stat-label">{copy.stats.comments}</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat-value">{members.length}</span>
          <span className="admin-stat-label">{copy.stats.members}</span>
        </div>
      </div>

      <div className="admin-tabs" role="tablist" aria-label={copy.tabsLabel}>
        {TAB_ORDER.map((tab) => {
          const selected = activeTab === tab;
          const count =
            tab === "applications"
              ? pendingApplications.length
              : tab === "projects"
                ? projects.length
                : tab === "comments"
                  ? comments.length
                  : members.length;
          return (
            <button
              key={tab}
              ref={(el) => {
                tabRefs.current[tab] = el;
              }}
              id={`admin-tab-${tab}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`admin-panel-${tab}`}
              tabIndex={selected ? 0 : -1}
              className={`admin-tab${selected ? " is-active" : ""}`}
              onClick={() => selectTab(tab)}
              onKeyDown={(event) => handleTabKeyDown(event, tab)}
            >
              <span>{copy.tabs[tab]}</span>
              <span className="admin-tab-count">{count}</span>
            </button>
          );
        })}
      </div>

      <div
        ref={feedbackRef}
        tabIndex={-1}
        aria-live="polite"
        aria-atomic="true"
        className="admin-feedback"
      >
        <FormMessage error={actionError ?? undefined} success={actionSuccess ?? undefined} />
      </div>

      {activeTab === "applications" ? (
        <section
          id="admin-panel-applications"
          role="tabpanel"
          aria-labelledby="admin-tab-applications"
          tabIndex={0}
          className="admin-panel"
        >
          {applications.length === 0 ? (
            <p className="admin-empty">{copy.applications.empty}</p>
          ) : (
            <>
              <div className="admin-group">
                <h2>{copy.applications.pendingHeading}</h2>
                {pendingApplications.length === 0 ? (
                  <p className="admin-empty">{copy.applications.noPending}</p>
                ) : (
                  <ul className="admin-list">
                    {pendingApplications.map((app) => {
                      const isApproving = busyKey === `app:${app.id}:approved`;
                      const isRejecting = busyKey === `app:${app.id}:rejected`;
                      const isBusy = busyKey !== null;
                      const applicantTag = `@${app.applicant.username}`;
                      return (
                        <li key={app.id} className="admin-card">
                          <div className="admin-card-head">
                            <div className="admin-identity">
                              <Link
                                href={localizePath(lang, `/u/${app.applicant.username}`)}
                                className="admin-link"
                              >
                                {app.applicant.displayName || applicantTag}
                              </Link>
                              <span className="admin-muted">{applicantTag}</span>
                            </div>
                            <div className="admin-meta-pills">
                              <span className="status-pill status-pill-pending">
                                {copy.applications.statusLabels.pending}
                              </span>
                              <span className="admin-muted">
                                {format(copy.applications.submittedOn, {
                                  date: formatUtcDate(app.createdAt, lang),
                                })}
                              </span>
                            </div>
                          </div>

                          <p className="admin-body-text">{app.contributionSummary}</p>

                          <dl className="admin-kv">
                            <div>
                              <dt>{copy.applications.proofLink}</dt>
                              <dd>
                                <a
                                  href={app.proofUrl}
                                  target="_blank"
                                  rel="noopener noreferrer nofollow ugc"
                                >
                                  {app.proofUrl}
                                </a>
                              </dd>
                            </div>
                            {app.stellarProfileUrl ? (
                              <div>
                                <dt>{copy.applications.stellarLink}</dt>
                                <dd>
                                  <a
                                    href={app.stellarProfileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer nofollow ugc"
                                  >
                                    {app.stellarProfileUrl}
                                  </a>
                                </dd>
                              </div>
                            ) : null}
                            {app.region ? (
                              <div>
                                <dt>{copy.applications.region}</dt>
                                <dd>{app.region}</dd>
                              </div>
                            ) : null}
                          </dl>

                          <div className="field">
                            <label htmlFor={`notes-${app.id}`}>
                              {copy.applications.notesLabel}
                            </label>
                            <textarea
                              id={`notes-${app.id}`}
                              rows={2}
                              maxLength={1000}
                              value={notesByApp[app.id] ?? ""}
                              onChange={(event) =>
                                setNotesByApp((prev) => ({
                                  ...prev,
                                  [app.id]: event.target.value,
                                }))
                              }
                              placeholder={copy.applications.notesPlaceholder}
                              disabled={isBusy}
                            />
                          </div>

                          <div className="admin-actions">
                            <button
                              type="button"
                              className="button button-small"
                              disabled={isBusy}
                              aria-label={`${copy.applications.approve} (${applicantTag})`}
                              onClick={() => handleReview(app.id, "approved")}
                            >
                              {isApproving
                                ? copy.applications.approving
                                : copy.applications.approve}
                            </button>
                            <button
                              type="button"
                              className="button-danger button-small"
                              disabled={isBusy}
                              aria-label={`${copy.applications.reject} (${applicantTag})`}
                              onClick={() => handleReview(app.id, "rejected")}
                            >
                              {isRejecting
                                ? copy.applications.rejecting
                                : copy.applications.reject}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {reviewedApplications.length > 0 ? (
                <div className="admin-group">
                  <h2>{copy.applications.reviewedHeading}</h2>
                  <ul className="admin-list">
                    {reviewedApplications.map((app) => (
                      <li key={app.id} className="admin-card admin-card-compact">
                        <div className="admin-card-head">
                          <div className="admin-identity">
                            <Link
                              href={localizePath(lang, `/u/${app.applicant.username}`)}
                              className="admin-link"
                            >
                              {app.applicant.displayName || `@${app.applicant.username}`}
                            </Link>
                            <span className="admin-muted">@{app.applicant.username}</span>
                          </div>
                          <div className="admin-meta-pills">
                            <span className={`status-pill status-pill-${app.status}`}>
                              {copy.applications.statusLabels[app.status]}
                            </span>
                            {app.reviewedAt ? (
                              <span className="admin-muted">
                                {format(copy.applications.reviewedOn, {
                                  date: formatUtcDate(app.reviewedAt, lang),
                                })}
                              </span>
                            ) : null}
                            {app.reviewer ? (
                              <span className="admin-muted">
                                {format(copy.applications.reviewedBy, {
                                  username: app.reviewer.username,
                                })}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <p className="admin-body-text">{app.contributionSummary}</p>
                        {app.reviewerNotes ? (
                          <p className="admin-note-inline">{app.reviewerNotes}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {activeTab === "projects" ? (
        <section
          id="admin-panel-projects"
          role="tabpanel"
          aria-labelledby="admin-tab-projects"
          tabIndex={0}
          className="admin-panel"
        >
          {projects.length === 0 ? (
            <p className="admin-empty">{copy.projects.empty}</p>
          ) : (
            <ul className="admin-list">
              {projects.map((project) => {
                const isConfirming = confirmDeleteProjectId === project.id;
                const isBusy = busyKey !== null;
                const categoryLabel =
                  dict.catalog.categories[project.category as ProjectCategoryId] ??
                  project.category;
                const featureText = project.isFeatured
                  ? copy.projects.unfeatureAction
                  : copy.projects.featureAction;
                return (
                  <li key={project.id} className="admin-card admin-card-compact">
                    <div className="admin-card-head">
                      <div className="admin-identity">
                        <Link
                          href={localizePath(lang, `/projects/${project.slug}`)}
                          className="admin-link"
                        >
                          {project.name}
                        </Link>
                        {project.ownerUsername ? (
                          <Link
                            href={localizePath(lang, `/u/${project.ownerUsername}`)}
                            className="admin-muted"
                          >
                            {format(copy.projects.byOwner, { username: project.ownerUsername })}
                          </Link>
                        ) : null}
                      </div>
                      <div className="admin-meta-pills">
                        {project.isFeatured ? (
                          <span className="status-pill status-pill-approved">
                            {copy.projects.featured}
                          </span>
                        ) : null}
                        <span className="status-pill">{categoryLabel}</span>
                        <span className="admin-muted">
                          {format(copy.projects.votes, { count: project.voteCount })}
                        </span>
                      </div>
                    </div>

                    <div className="admin-actions">
                      <button
                        type="button"
                        className="button-secondary button-small"
                        disabled={isBusy}
                        aria-label={`${featureText}: ${project.name}`}
                        onClick={() => handleToggleFeatured(project)}
                      >
                        {featureText}
                      </button>
                      {isConfirming ? (
                        <>
                          <button
                            ref={cancelProjectDeleteRef}
                            type="button"
                            className="button-secondary button-small"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteProjectId(null)}
                          >
                            {copy.projects.cancelDelete}
                          </button>
                          <button
                            type="button"
                            className="button-danger button-small"
                            disabled={isBusy}
                            aria-label={`${copy.projects.confirmDelete}: ${project.name}`}
                            onClick={() => handleDeleteProject(project.id)}
                          >
                            {copy.projects.confirmDelete}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="button-danger button-small"
                          disabled={isBusy}
                          aria-label={`${copy.projects.deleteAction}: ${project.name}`}
                          onClick={() => {
                            setConfirmDeleteCommentId(null);
                            setConfirmDeleteProjectId(project.id);
                          }}
                        >
                          {copy.projects.deleteAction}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      {activeTab === "comments" ? (
        <section
          id="admin-panel-comments"
          role="tabpanel"
          aria-labelledby="admin-tab-comments"
          tabIndex={0}
          className="admin-panel"
        >
          {comments.length === 0 ? (
            <p className="admin-empty">{copy.comments.empty}</p>
          ) : (
            <ul className="admin-list">
              {comments.map((comment) => {
                const isConfirming = confirmDeleteCommentId === comment.id;
                const isBusy = busyKey !== null;
                const authorLabel = comment.authorUsername
                  ? `@${comment.authorUsername}`
                  : comment.projectName ?? comment.id;
                return (
                  <li key={comment.id} className="admin-card admin-card-compact">
                    <div className="admin-card-head">
                      <div className="admin-identity">
                        {comment.authorUsername ? (
                          <Link
                            href={localizePath(lang, `/u/${comment.authorUsername}`)}
                            className="admin-link"
                          >
                            {comment.authorDisplayName || `@${comment.authorUsername}`}
                          </Link>
                        ) : (
                          <span>—</span>
                        )}
                        {comment.authorIsAmbassador ? (
                          <AmbassadorBadge label={dict.comments.ambassadorBadge} size="sm" />
                        ) : null}
                        {comment.projectSlug && comment.projectName ? (
                          <Link
                            href={localizePath(lang, `/projects/${comment.projectSlug}`)}
                            className="admin-muted"
                          >
                            {format(copy.comments.onProject, { project: comment.projectName })}
                          </Link>
                        ) : null}
                      </div>
                      <span className="admin-muted">
                        {formatUtcDate(comment.createdAt, lang)}
                      </span>
                    </div>

                    <p className="admin-body-text">{comment.body}</p>

                    <div className="admin-actions">
                      {isConfirming ? (
                        <>
                          <button
                            ref={cancelCommentDeleteRef}
                            type="button"
                            className="button-secondary button-small"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteCommentId(null)}
                          >
                            {copy.comments.cancelDelete}
                          </button>
                          <button
                            type="button"
                            className="button-danger button-small"
                            disabled={isBusy}
                            aria-label={`${copy.comments.confirmDelete} (${authorLabel})`}
                            onClick={() => handleDeleteComment(comment.id)}
                          >
                            {copy.comments.confirmDelete}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="button-danger button-small"
                          disabled={isBusy}
                          aria-label={`${copy.comments.deleteAction} (${authorLabel})`}
                          onClick={() => {
                            setConfirmDeleteProjectId(null);
                            setConfirmDeleteCommentId(comment.id);
                          }}
                        >
                          {copy.comments.deleteAction}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      {activeTab === "members" ? (
        <section
          id="admin-panel-members"
          role="tabpanel"
          aria-labelledby="admin-tab-members"
          tabIndex={0}
          className="admin-panel"
        >
          {members.length === 0 ? (
            <p className="admin-empty">{copy.members.empty}</p>
          ) : (
            <ul className="admin-list">
              {members.map((member) => {
                const isBusy = busyKey !== null;
                const badgeActionText = member.isAmbassador
                  ? copy.members.revokeAmbassador
                  : copy.members.grantAmbassador;
                return (
                  <li key={member.id} className="admin-card admin-card-compact">
                    <div className="admin-card-head">
                      <div className="admin-identity">
                        <Link
                          href={localizePath(lang, `/u/${member.username}`)}
                          className="admin-link"
                        >
                          {member.displayName || `@${member.username}`}
                        </Link>
                        <span className="admin-muted">@{member.username}</span>
                        {member.isAmbassador ? (
                          <AmbassadorBadge label={dict.ambassador.badgeLabel} size="sm" />
                        ) : null}
                      </div>
                      <div className="admin-meta-pills">
                        <span
                          className={`status-pill${member.role === "admin" ? " status-pill-approved" : ""}`}
                        >
                          {member.role === "admin"
                            ? copy.members.roleAdmin
                            : copy.members.roleMember}
                        </span>
                        <span className="admin-muted">
                          {format(copy.members.joinedOn, {
                            date: formatUtcDate(member.createdAt, lang),
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="admin-actions">
                      <button
                        type="button"
                        className="button-secondary button-small"
                        disabled={isBusy}
                        aria-label={`${badgeActionText} (@${member.username})`}
                        onClick={() => handleToggleAmbassador(member)}
                      >
                        {badgeActionText}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
