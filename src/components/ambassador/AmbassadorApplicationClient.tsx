"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FormMessage } from "@/components/auth/FormMessage";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { submitAmbassadorApplication } from "@/lib/ambassador/actions";
import type { AmbassadorApplication } from "@/lib/ambassador/types";
import {
  REGION_MAX_LENGTH,
  SUMMARY_MAX_LENGTH,
  SUMMARY_MIN_LENGTH,
  URL_MAX_LENGTH,
  codePointLength,
  validateAmbassadorApplication,
  type AmbassadorApplicationErrors,
} from "@/lib/ambassador/validation";
import { AmbassadorBadge } from "./AmbassadorBadge";

type AmbassadorApplicationClientProps = {
  isAmbassador: boolean;
  username: string | null;
  initialApplications: AmbassadorApplication[];
};

function formatUtcDate(iso: string, lang: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export function AmbassadorApplicationClient({
  isAmbassador,
  username,
  initialApplications,
}: AmbassadorApplicationClientProps) {
  const { lang, dict } = useI18n();
  const copy = dict.ambassador;

  const [applications, setApplications] = useState<AmbassadorApplication[]>(initialApplications);
  const [contributionSummary, setContributionSummary] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [stellarProfileUrl, setStellarProfileUrl] = useState("");
  const [region, setRegion] = useState("");
  const [fieldErrors, setFieldErrors] = useState<AmbassadorApplicationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const summaryRef = useRef<HTMLTextAreaElement>(null);
  const proofRef = useRef<HTMLInputElement>(null);
  const stellarRef = useRef<HTMLInputElement>(null);
  const regionRef = useRef<HTMLInputElement>(null);
  const pendingHeadingRef = useRef<HTMLHeadingElement>(null);

  const pendingApp = applications.find((item) => item.status === "pending") ?? null;
  const latestRejected =
    !pendingApp && applications[0]?.status === "rejected" ? applications[0] : null;

  useEffect(() => {
    if (justSubmitted && pendingApp) {
      pendingHeadingRef.current?.focus();
    }
  }, [justSubmitted, pendingApp]);

  function focusFirstInvalid(errors: AmbassadorApplicationErrors) {
    if (errors.contributionSummary) summaryRef.current?.focus();
    else if (errors.proofUrl) proofRef.current?.focus();
    else if (errors.stellarProfileUrl) stellarRef.current?.focus();
    else if (errors.region) regionRef.current?.focus();
  }

  function errorText(
    field: keyof AmbassadorApplicationErrors,
    code?: AmbassadorApplicationErrors[keyof AmbassadorApplicationErrors],
  ) {
    if (!code) return null;
    if (code === "required") return copy.errorRequired;
    if (code === "invalid_url") return copy.errorInvalidUrl;
    if (field === "contributionSummary") {
      return code === "too_short"
        ? format(copy.errorSummaryShort, { min: SUMMARY_MIN_LENGTH })
        : format(copy.errorSummaryLong, { max: SUMMARY_MAX_LENGTH });
    }
    if (field === "region") {
      return code === "too_short"
        ? copy.errorRegionShort
        : format(copy.errorRegionLong, { max: REGION_MAX_LENGTH });
    }
    return copy.errorFailed;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const checked = validateAmbassadorApplication({
      contributionSummary,
      proofUrl,
      stellarProfileUrl,
      region,
    });
    if (!checked.ok) {
      setFieldErrors(checked.errors);
      focusFirstInvalid(checked.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await submitAmbassadorApplication({
        contributionSummary,
        proofUrl,
        stellarProfileUrl,
        region,
      });

      if (result.ok) {
        setApplications((prev) => [result.application, ...prev]);
        setJustSubmitted(true);
        setContributionSummary("");
        setProofUrl("");
        setStellarProfileUrl("");
        setRegion("");
        return;
      }

      if (result.reason === "validation" && result.errors) {
        setFieldErrors(result.errors);
        focusFirstInvalid(result.errors);
      } else if (result.reason === "already_pending") {
        setFormError(copy.errorAlreadyPending);
      } else if (result.reason === "already_ambassador") {
        setFormError(copy.errorAlreadyAmbassador);
      } else if (result.reason === "auth_required") {
        setFormError(copy.errorAuth);
      } else if (result.reason === "unconfigured") {
        setFormError(copy.unconfiguredBody);
      } else {
        setFormError(copy.errorFailed);
      }
    } catch {
      setFormError(copy.errorFailed);
    } finally {
      setSubmitting(false);
    }
  }

  const summaryDescribedBy = fieldErrors.contributionSummary
    ? "ambassador-summary-hint ambassador-summary-error"
    : "ambassador-summary-hint";
  const proofDescribedBy = fieldErrors.proofUrl
    ? "ambassador-proof-hint ambassador-proof-error"
    : "ambassador-proof-hint";
  const stellarDescribedBy = fieldErrors.stellarProfileUrl
    ? "ambassador-stellar-hint ambassador-stellar-error"
    : "ambassador-stellar-hint";
  const regionDescribedBy = fieldErrors.region
    ? "ambassador-region-hint ambassador-region-error"
    : "ambassador-region-hint";

  return (
    <div className="ambassador-flow">
      {isAmbassador ? (
        <section className="ambassador-card ambassador-card-verified">
          <AmbassadorBadge label={copy.badgeLabel} />
          <h2>{copy.verifiedTitle}</h2>
          <p>{copy.verifiedBody}</p>
          {username ? (
            <Link href={localizePath(lang, `/u/${username}`)} className="button-secondary">
              {copy.viewProfile}
            </Link>
          ) : null}
        </section>
      ) : pendingApp ? (
        <section
          className="ambassador-card"
          aria-labelledby="ambassador-pending-heading"
        >
          {justSubmitted ? <FormMessage success={copy.pendingTitle} /> : null}
          <span className="status-pill status-pill-pending">{copy.statusLabels.pending}</span>
          <h2 id="ambassador-pending-heading" ref={pendingHeadingRef} tabIndex={-1}>
            {copy.pendingTitle}
          </h2>
          <p>{copy.pendingBody}</p>
          <dl className="ambassador-summary-list">
            <div>
              <dt>{copy.summaryLabel}</dt>
              <dd className="ambassador-summary-text">{pendingApp.contributionSummary}</dd>
            </div>
            <div>
              <dt>{copy.proofLabel}</dt>
              <dd>
                <a
                  href={pendingApp.proofUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                >
                  {pendingApp.proofUrl}
                </a>
              </dd>
            </div>
            {pendingApp.region ? (
              <div>
                <dt>{copy.regionLabel}</dt>
                <dd>{pendingApp.region}</dd>
              </div>
            ) : null}
          </dl>
          <p className="ambassador-date">
            {format(copy.submittedOn, { date: formatUtcDate(pendingApp.createdAt, lang) })}
          </p>
        </section>
      ) : (
        <>
          {latestRejected ? (
            <section className="ambassador-card ambassador-card-rejected">
              <span className="status-pill status-pill-rejected">
                {copy.statusLabels.rejected}
              </span>
              <h2>{copy.rejectedTitle}</h2>
              <p>{copy.rejectedBody}</p>
              {latestRejected.reviewerNotes ? (
                <div className="ambassador-notes">
                  <strong>{copy.reviewerNotesLabel}</strong>
                  <p>{latestRejected.reviewerNotes}</p>
                </div>
              ) : null}
              {latestRejected.reviewedAt ? (
                <p className="ambassador-date">
                  {format(copy.reviewedOn, {
                    date: formatUtcDate(latestRejected.reviewedAt, lang),
                  })}
                </p>
              ) : null}
            </section>
          ) : null}

          <form className="ambassador-form" onSubmit={handleSubmit} noValidate>
            <h2>{latestRejected ? copy.reapplyHeading : copy.formHeading}</h2>

            <FormMessage error={formError ?? undefined} />

            <div className="field">
              <label htmlFor="ambassador-summary">{copy.summaryLabel}</label>
              <textarea
                ref={summaryRef}
                id="ambassador-summary"
                name="contributionSummary"
                rows={5}
                maxLength={SUMMARY_MAX_LENGTH}
                value={contributionSummary}
                onChange={(event) => {
                  setContributionSummary(event.target.value);
                  if (fieldErrors.contributionSummary) {
                    setFieldErrors((prev) => ({ ...prev, contributionSummary: undefined }));
                  }
                }}
                placeholder={copy.summaryPlaceholder}
                aria-invalid={fieldErrors.contributionSummary ? "true" : undefined}
                aria-describedby={summaryDescribedBy}
                disabled={submitting}
                required
              />
              <small id="ambassador-summary-hint">
                {format(copy.summaryHint, {
                  count: codePointLength(contributionSummary.trim()),
                  max: SUMMARY_MAX_LENGTH,
                })}
              </small>
              {fieldErrors.contributionSummary ? (
                <small id="ambassador-summary-error" className="field-error">
                  {errorText("contributionSummary", fieldErrors.contributionSummary)}
                </small>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="ambassador-proof">{copy.proofLabel}</label>
              <input
                ref={proofRef}
                id="ambassador-proof"
                name="proofUrl"
                type="url"
                maxLength={URL_MAX_LENGTH}
                value={proofUrl}
                onChange={(event) => {
                  setProofUrl(event.target.value);
                  if (fieldErrors.proofUrl) {
                    setFieldErrors((prev) => ({ ...prev, proofUrl: undefined }));
                  }
                }}
                placeholder={copy.proofPlaceholder}
                aria-invalid={fieldErrors.proofUrl ? "true" : undefined}
                aria-describedby={proofDescribedBy}
                disabled={submitting}
                required
              />
              <small id="ambassador-proof-hint">{copy.proofHint}</small>
              {fieldErrors.proofUrl ? (
                <small id="ambassador-proof-error" className="field-error">
                  {errorText("proofUrl", fieldErrors.proofUrl)}
                </small>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="ambassador-stellar-url">{copy.stellarProfileLabel}</label>
              <input
                ref={stellarRef}
                id="ambassador-stellar-url"
                name="stellarProfileUrl"
                type="url"
                maxLength={URL_MAX_LENGTH}
                value={stellarProfileUrl}
                onChange={(event) => {
                  setStellarProfileUrl(event.target.value);
                  if (fieldErrors.stellarProfileUrl) {
                    setFieldErrors((prev) => ({ ...prev, stellarProfileUrl: undefined }));
                  }
                }}
                placeholder={copy.stellarProfilePlaceholder}
                aria-invalid={fieldErrors.stellarProfileUrl ? "true" : undefined}
                aria-describedby={stellarDescribedBy}
                disabled={submitting}
              />
              <small id="ambassador-stellar-hint">{copy.stellarProfileHint}</small>
              {fieldErrors.stellarProfileUrl ? (
                <small id="ambassador-stellar-error" className="field-error">
                  {errorText("stellarProfileUrl", fieldErrors.stellarProfileUrl)}
                </small>
              ) : null}
            </div>

            <div className="field">
              <label htmlFor="ambassador-region">{copy.regionLabel}</label>
              <input
                ref={regionRef}
                id="ambassador-region"
                name="region"
                type="text"
                maxLength={REGION_MAX_LENGTH}
                value={region}
                onChange={(event) => {
                  setRegion(event.target.value);
                  if (fieldErrors.region) {
                    setFieldErrors((prev) => ({ ...prev, region: undefined }));
                  }
                }}
                placeholder={copy.regionPlaceholder}
                aria-invalid={fieldErrors.region ? "true" : undefined}
                aria-describedby={regionDescribedBy}
                disabled={submitting}
              />
              <small id="ambassador-region-hint">{copy.regionHint}</small>
              {fieldErrors.region ? (
                <small id="ambassador-region-error" className="field-error">
                  {errorText("region", fieldErrors.region)}
                </small>
              ) : null}
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="button auth-submit"
                aria-disabled={submitting || undefined}
                aria-busy={submitting || undefined}
              >
                {submitting ? copy.submitting : copy.submit}
              </button>
            </div>
          </form>
        </>
      )}

      {applications.length > 0 ? (
        <section className="ambassador-history" aria-labelledby="ambassador-history-heading">
          <h3 id="ambassador-history-heading">{copy.historyHeading}</h3>
          <ol className="ambassador-history-list">
            {applications.map((item) => (
              <li key={item.id} className="ambassador-history-item">
                <div className="ambassador-history-top">
                  <span className={`status-pill status-pill-${item.status}`}>
                    {copy.statusLabels[item.status]}
                  </span>
                  <span className="ambassador-date">
                    {format(copy.submittedOn, { date: formatUtcDate(item.createdAt, lang) })}
                  </span>
                </div>
                <p className="ambassador-summary-text">{item.contributionSummary}</p>
                {item.reviewerNotes ? (
                  <p className="ambassador-history-note">
                    <strong>{copy.reviewerNotesLabel}:</strong> {item.reviewerNotes}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
