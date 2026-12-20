"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { createProject, deleteProject, updateProject } from "@/lib/projects/actions";
import {
  categoryLabel,
  projectCategoryIds,
  projectStatusIds,
  stellarTechnologyIds,
} from "@/lib/projects/catalog";
import {
  normalizeUrl,
  validateSubmission,
  SHORT_DESCRIPTION_MAX,
  FULL_DESCRIPTION_MAX,
} from "@/lib/projects/validation";
import type { SubmissionValues } from "@/lib/projects/validation";
import { slugify } from "@/lib/projects/slug";
import type { Project, ProjectImage } from "@/lib/projects/types";
import { BuiltOnStellar } from "@/components/brand/BuiltOnStellar";
import { Icon } from "@/components/ui/Icon";
import { ProjectShowcase } from "@/components/projects/ProjectShowcase";
import { productName } from "@/lib/brand";

type Props = {
  existingSlugs: string[];
  canPublish?: boolean;
  mode?: "create" | "edit";
  initialProject?: Project;
  defaultMember?: { name?: string | null; username?: string | null };
};

// Where each error-summary link should take the reader: the control to fix.
function fieldTarget(key: string) {
  if (key.startsWith("team.")) {
    const [, index, part] = key.split(".");
    return `member-${index}-${part}`;
  }
  const targets: Record<string, string> = {
    status: "status-building",
    logo: "logo-file",
    cover: "cover-file",
    tags: "tag-entry",
    stellarTechnologies: "tech-soroban",
    team: "member-0-name",
  };
  return targets[key] ?? key;
}

type Upload = { file: File | null; url: string; existing?: boolean } | null;

function initialValuesFrom(
  project?: Project,
  defaultMember?: { name?: string | null; username?: string | null },
): SubmissionValues {
  if (project) {
    return {
      name: project.name,
      slug: project.slug,
      shortDescription: project.shortDescription,
      description: project.description ?? "",
      category: project.category,
      status: project.status,
      tags: [...project.tags],
      stellarTechnologies: [...project.stellarTechnologies],
      website: project.links.website ?? "",
      github: project.links.github ?? "",
      demo: project.links.demo ?? "",
      team:
        project.team.length > 0
          ? project.team.map((m) => ({
              name: m.name,
              role: m.role ?? "",
              username: m.username ?? "",
              url: m.url ?? "",
            }))
          : [{ name: "", role: "", username: "", url: "" }],
    };
  }
  return {
    name: "",
    slug: "",
    shortDescription: "",
    description: "",
    category: "",
    status: "",
    tags: [],
    stellarTechnologies: [],
    website: "",
    github: "",
    demo: "",
    team: [
      {
        name: defaultMember?.name ?? "",
        role: "",
        username: defaultMember?.username ?? "",
        url: "",
      },
    ],
  };
}

export function SubmissionForm({
  existingSlugs,
  canPublish = false,
  mode = "create",
  initialProject,
  defaultMember,
}: Props) {
  const isEdit = mode === "edit" && Boolean(initialProject?.id);
  const canPersist = isEdit || canPublish;
  const i18n = useI18n();
  const { lang, dict } = i18n;
  const copy = dict.submitForm;
  const messages = dict.submitErrors;

  // In edit mode, the project's own current slug stays available.
  const takenSlugs = isEdit
    ? existingSlugs.filter((slug) => slug !== initialProject?.slug)
    : existingSlugs;
  const validate = (v: SubmissionValues) => validateSubmission(v, takenSlugs, messages);

  const [values, setValues] = useState<SubmissionValues>(() =>
    initialValuesFrom(initialProject, defaultMember),
  );
  const [manualSlug, setManualSlug] = useState(isEdit);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [announcement, setAnnouncement] = useState({ key: "", text: "" });
  // The error summary appears after a submit/preview attempt; until then each
  // field shows its own error when the reader leaves it.
  const [attempted, setAttempted] = useState(false);
  const [tags, setTags] = useState("");
  const [logo, setLogo] = useState<Upload>(() =>
    initialProject?.logo ? { file: null, url: initialProject.logo.src, existing: true } : null,
  );
  const [cover, setCover] = useState<Upload>(() =>
    initialProject?.cover ? { file: null, url: initialProject.cover.src, existing: true } : null,
  );
  const [removeLogo, setRemoveLogo] = useState(false);
  const [removeCover, setRemoveCover] = useState(false);
  const [preview, setPreview] = useState<Project | null>(null);
  const [actionError, setActionError] = useState("");
  const [isSaving, startSaving] = useTransition();
  const [isDeleting, startDeleting] = useTransition();

  const firstInvalid = useRef<HTMLDivElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(
    () => () => {
      if (logo && !logo.existing) URL.revokeObjectURL(logo.url);
    },
    [logo],
  );
  useEffect(
    () => () => {
      if (cover && !cover.existing) URL.revokeObjectURL(cover.url);
    },
    [cover],
  );
  useEffect(() => {
    if (preview) previewHeading.current?.focus();
  }, [preview]);

  const set = (key: keyof SubmissionValues, value: SubmissionValues[keyof SubmissionValues]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const check = (key: string) => {
    const next = validate(values);
    // Before a submit/preview attempt there is no role=alert summary, so a field
    // that becomes invalid on blur is announced through the polite live
    // region. After an attempt the summary does the announcing.
    const message = next[key] ?? "";
    if (!attempted && message && message !== errors[key]) {
      setAnnouncement({ key, text: message });
    } else if (!message) {
      setAnnouncement((a) => (a.key === key ? { key: "", text: "" } : a));
    }
    setErrors((e) => ({ ...e, [key]: next[key] ?? "" }));
    setTouched((t) => ({ ...t, [key]: true }));
  };

  const field = (
    id: string,
    label: string,
    hint: React.ReactNode,
    control: React.ReactNode,
    error = errors[id],
  ) => (
    <div className="field" id={`wrap-${id}`}>
      <label htmlFor={id}>{label}</label>
      {control}
      <small id={`${id}-hint`}>{hint}</small>
      {error ? (
        <small id={`${id}-error`} className="field-error">
          {error}
        </small>
      ) : null}
    </div>
  );

  const attrs = (id: string) => ({
    id,
    "aria-invalid": Boolean(touched[id] && errors[id]),
    "aria-describedby": `${id}-hint${touched[id] && errors[id] ? ` ${id}-error` : ""}`,
    onBlur: () => check(id),
  });

  const upload = (kind: "logo" | "cover", file: File | null) => {
    const setter = kind === "logo" ? setLogo : setCover;
    const setRemoved = kind === "logo" ? setRemoveLogo : setRemoveCover;
    const current = kind === "logo" ? logo : cover;
    if (current && !current.existing) URL.revokeObjectURL(current.url);
    if (!file) {
      const input = document.getElementById(`${kind}-file`) as HTMLInputElement | null;
      if (input) input.value = "";
      setter(null);
      setRemoved(true);
      setErrors((e) => ({ ...e, [kind]: "" }));
      return;
    }
    const limit = kind === "logo" ? 1024 * 1024 : 4 * 1024 * 1024;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > limit) {
      setErrors((e) => ({
        ...e,
        [kind]: format(copy.uploadError, { limit: kind === "logo" ? "1 MB" : "4 MB" }),
      }));
      return;
    }
    setErrors((e) => ({ ...e, [kind]: "" }));
    setRemoved(false);
    setter({ file, url: URL.createObjectURL(file) });
  };

  const addTag = () => {
    const tag = tags.trim().replace(/,+$/, "");
    if (!tag || values.tags.length >= 8) return;
    if (!values.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      set("tags", [...values.tags, tag]);
    }
    setTags("");
  };

  const validateAll = () => {
    const next = validate(values);
    setAttempted(true);
    setAnnouncement({ key: "", text: "" });
    setErrors(next as Record<string, string>);
    setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])));
    if (Object.values(next).some(Boolean)) {
      requestAnimationFrame(() => firstInvalid.current?.focus());
      return false;
    }
    return true;
  };

  const openPreview = () => {
    if (!validateAll()) return;
    try {
      const image = (u: Upload): ProjectImage | undefined =>
        u
          ? {
              src: u.url,
              alt: format(u === logo ? copy.logoAlt : copy.coverAlt, { name: values.name.trim() }),
            }
          : undefined;
      setPreview({
        name: values.name.trim(),
        slug: values.slug,
        shortDescription: values.shortDescription.trim(),
        description: values.description.trim(),
        category: values.category as Project["category"],
        status: values.status as Project["status"],
        tags: values.tags,
        stellarTechnologies: values.stellarTechnologies as Project["stellarTechnologies"],
        links: {
          website: normalizeUrl(values.website) || undefined,
          github: normalizeUrl(values.github) || undefined,
          demo: normalizeUrl(values.demo) || undefined,
        },
        team: values.team
          .filter((m) => m.name.trim())
          .map((m) => ({
            name: m.name.trim(),
            role: m.role.trim() || undefined,
            username: m.username.trim().toLowerCase() || undefined,
            url: normalizeUrl(m.url) || undefined,
          })),
        logo: image(logo),
        cover: image(cover),
        source: "preview",
      });
      setActionError("");
    } catch {
      setActionError(copy.buildError);
    }
  };

  const persist = () => {
    if (!validateAll()) return;
    setActionError("");
    const fd = new FormData();
    fd.set("lang", lang);
    fd.set("payload", JSON.stringify(values));
    if (logo?.file) fd.set("logo", logo.file);
    if (cover?.file) fd.set("cover", cover.file);
    if (isEdit && initialProject?.id) {
      fd.set("projectId", initialProject.id);
      fd.set("removeLogo", String(removeLogo));
      fd.set("removeCover", String(removeCover));
    }

    startSaving(async () => {
      const result = isEdit ? await updateProject(fd) : await createProject(fd);
      if (!result) return;
      if (result.errors && Object.keys(result.errors).length > 0) {
        setPreview(null);
        setAttempted(true);
        setErrors(result.errors as Record<string, string>);
        setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])));
        requestAnimationFrame(() => firstInvalid.current?.focus());
      }
      if (result.error) {
        setActionError(result.error);
      }
    });
  };

  const handleDelete = () => {
    if (!isEdit || !initialProject?.id) return;
    if (!confirm(copy.confirmDelete)) return;
    setActionError("");
    const fd = new FormData();
    fd.set("lang", lang);
    fd.set("projectId", initialProject.id);
    startDeleting(async () => {
      const result = await deleteProject(fd);
      if (result?.error) setActionError(result.error);
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (canPersist) {
      persist();
    } else {
      openPreview();
    }
  };

  const busy = isSaving || isDeleting;

  if (preview) {
    return (
      <div className="submit-preview">
        <div className="notice" role="status">
          <b>{canPersist ? copy.previewReadyTitle : copy.previewOnlyTitle}</b>
          {canPersist ? copy.previewReadyBody : copy.previewOnlyBody}
        </div>
        <h2 ref={previewHeading} tabIndex={-1}>
          {copy.previewHeading}
        </h2>
        <ProjectShowcase project={preview} related={[]} preview i18n={i18n} />
        {actionError ? (
          <p className="form-message form-error" role="alert">
            {actionError}
          </p>
        ) : null}
        <div className="submit-preview-actions">
          {canPersist ? (
            <button className="button" type="button" disabled={busy} onClick={persist}>
              {isSaving
                ? isEdit
                  ? copy.saving
                  : copy.publishing
                : isEdit
                  ? copy.saveChanges
                  : copy.publishButton}{" "}
              <Icon name="arrowRight" />
            </button>
          ) : null}
          <button
            className="button-secondary"
            type="button"
            disabled={busy}
            onClick={() => setPreview(null)}
          >
            {copy.editDetails}
          </button>
          {!isEdit ? (
            <button
              className={canPersist ? "button-secondary" : "button"}
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirm(copy.confirmStartOver)) {
                  if (logo && !logo.existing) URL.revokeObjectURL(logo.url);
                  if (cover && !cover.existing) URL.revokeObjectURL(cover.url);
                  setLogo(null);
                  setCover(null);
                  setRemoveLogo(false);
                  setRemoveCover(false);
                  setValues(initialValuesFrom(undefined, defaultMember));
                  setErrors({});
                  setTouched({});
                  setAttempted(false);
                  setAnnouncement({ key: "", text: "" });
                  setTags("");
                  setManualSlug(false);
                  setPreview(null);
                  setActionError("");
                }
              }}
            >
              {copy.startOver}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="submit-layout">
      <form className="submission-form" noValidate onSubmit={submit}>
        <div className="visually-hidden" aria-live="polite">
          {announcement.text}
        </div>
        {!canPersist ? (
          <div className="notice submit-preview-notice">
            <b>{copy.previewModeTitle}</b>
            {copy.previewModeBody}
          </div>
        ) : null}
        {attempted && Object.values(errors).some(Boolean) ? (
          <div className="form-error submit-summary" role="alert" ref={firstInvalid} tabIndex={-1}>
            <b>{canPersist ? copy.publishSummaryTitle : copy.summaryTitle}</b>
            <ul>
              {Object.entries(errors)
                .filter(([, e]) => e)
                .map(([key, error]) => (
                  <li key={key}>
                    <a href={`#${fieldTarget(key)}`}>{error}</a>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
        <section className="submit-section">
          <h2>{copy.basics}</h2>
          {field(
            "name",
            copy.nameLabel,
            copy.nameHint,
            <input
              {...attrs("name")}
              value={values.name}
              maxLength={80}
              onChange={(e) => {
                const name = e.target.value;
                setValues((v) => ({ ...v, name, slug: manualSlug ? v.slug : slugify(name) }));
              }}
            />,
          )}
          {field(
            "slug",
            copy.slugLabel,
            format(copy.slugHint, {
              path: localizePath(lang, `/projects/${values.slug || copy.slugPlaceholder}`),
            }),
            <input
              {...attrs("slug")}
              value={values.slug}
              maxLength={60}
              onChange={(e) => {
                setManualSlug(true);
                set("slug", e.target.value.toLowerCase());
              }}
            />,
          )}
          {manualSlug && !isEdit ? (
            <button
              className="field-link"
              type="button"
              onClick={() => {
                setManualSlug(false);
                set("slug", slugify(values.name));
              }}
            >
              {copy.resetSlug}
            </button>
          ) : null}
          {field(
            "shortDescription",
            copy.shortDescriptionLabel,
            format(copy.shortDescriptionHint, {
              count: values.shortDescription.length,
              max: SHORT_DESCRIPTION_MAX,
            }),
            <input
              {...attrs("shortDescription")}
              value={values.shortDescription}
              maxLength={SHORT_DESCRIPTION_MAX}
              onChange={(e) => set("shortDescription", e.target.value)}
            />,
          )}
          {field(
            "description",
            copy.descriptionLabel,
            format(copy.descriptionHint, {
              count: values.description.length,
              max: FULL_DESCRIPTION_MAX,
            }),
            <textarea
              {...attrs("description")}
              rows={6}
              value={values.description}
              maxLength={FULL_DESCRIPTION_MAX}
              onChange={(e) => set("description", e.target.value)}
            />,
          )}
          {field(
            "category",
            copy.categoryLabel,
            copy.categoryHint,
            <select
              {...attrs("category")}
              value={values.category}
              onChange={(e) => set("category", e.target.value)}
            >
              <option value="">{copy.categoryPlaceholder}</option>
              {projectCategoryIds.map((id) => (
                <option key={id} value={id}>
                  {categoryLabel(dict, id)}
                </option>
              ))}
            </select>,
          )}
          <fieldset className="submit-choice">
            <legend>{copy.statusLegend}</legend>
            <p className="submit-hint">{copy.statusHint}</p>
            {projectStatusIds.map((id) => ({ id, ...dict.catalog.statuses[id] })).map((s) => (
              <label key={s.id} className="submit-radio">
                <input
                  id={`status-${s.id}`}
                  type="radio"
                  name="status"
                  value={s.id}
                  checked={values.status === s.id}
                  onBlur={() => check("status")}
                  onChange={() => set("status", s.id)}
                />
                <span>
                  <b>{s.label}</b>
                  <small>{s.description}</small>
                </span>
              </label>
            ))}
            {errors.status && touched.status ? (
              <small className="field-error">{errors.status}</small>
            ) : null}
          </fieldset>
        </section>
        <section className="submit-section">
          <h2>{copy.media}</h2>
          {(["logo", "cover"] as const).map((kind) => {
            const item = kind === "logo" ? logo : cover;
            return (
              <div className="field" key={kind}>
                <label htmlFor={`${kind}-file`}>
                  {kind === "logo" ? copy.logoLabel : copy.coverLabel}
                </label>
                <small id={`${kind}-file-hint`}>
                  {kind === "logo" ? copy.logoHint : copy.coverHint}
                </small>
                <input
                  id={`${kind}-file`}
                  type="file"
                  aria-describedby={`${kind}-file-hint`}
                  aria-invalid={Boolean(errors[kind])}
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => upload(kind, e.target.files?.[0] ?? null)}
                />
                {item ? (
                  <div className="submit-image-preview">
                    {/* Blob URLs are local previews and are not available to next/image optimization. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={format(kind === "logo" ? copy.logoPreviewAlt : copy.coverPreviewAlt, {
                        name: values.name.trim() || copy.imageNameFallback,
                      })}
                    />
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => upload(kind, null)}
                    >
                      {copy.remove}
                    </button>
                    <label className="button-secondary" htmlFor={`${kind}-file`}>
                      {copy.replace}
                    </label>
                  </div>
                ) : null}
                {errors[kind] ? <small className="field-error">{errors[kind]}</small> : null}
              </div>
            );
          })}
        </section>
        <section className="submit-section">
          <h2>{copy.details}</h2>
          <fieldset className="submit-choice">
            <legend>{copy.techLegend}</legend>
            <p className="submit-hint">{copy.techHint}</p>
            <div className="submit-tech-grid">
              {stellarTechnologyIds.map((id) => ({ id, ...dict.catalog.technologies[id] })).map((t) => (
                <label key={t.id} className="submit-check">
                  <input
                    id={`tech-${t.id}`}
                    type="checkbox"
                    checked={values.stellarTechnologies.includes(t.id)}
                    onChange={(e) =>
                      set(
                        "stellarTechnologies",
                        e.target.checked
                          ? [...values.stellarTechnologies, t.id]
                          : values.stellarTechnologies.filter((x) => x !== t.id),
                      )
                    }
                  />
                  <span>
                    <b>{t.label}</b>
                    <small>{t.description}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="tag-entry">{copy.tagsLabel}</label>
            <div className="submit-tag-entry">
              <input
                id="tag-entry"
                value={tags}
                maxLength={24}
                aria-describedby="tags-hint"
                onChange={(e) => setTags(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <button
                type="button"
                className="button-secondary"
                onClick={addTag}
                disabled={values.tags.length >= 8}
              >
                {copy.addTag}
              </button>
            </div>
            <small id="tags-hint">{copy.tagsHint}</small>
            {values.tags.length ? (
              <ul className="submit-tags">
                {values.tags.map((tag) => (
                  <li key={tag}>
                    <span>{tag}</span>
                    <button
                      type="button"
                      aria-label={format(copy.removeTag, { tag })}
                      onClick={() =>
                        set(
                          "tags",
                          values.tags.filter((x) => x !== tag),
                        )
                      }
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {errors.tags ? <small className="field-error">{errors.tags}</small> : null}
          </div>
        </section>
        <section className="submit-section">
          <h2>{copy.links}</h2>
          {field(
            "website",
            copy.websiteLabel,
            copy.websiteHint,
            <input
              {...attrs("website")}
              type="url"
              placeholder="example.com"
              value={values.website}
              onChange={(e) => set("website", e.target.value)}
            />,
          )}
          {field(
            "github",
            copy.githubLabel,
            copy.githubHint,
            <input
              {...attrs("github")}
              type="url"
              placeholder="github.com/owner/repo"
              value={values.github}
              onChange={(e) => set("github", e.target.value)}
            />,
          )}
          {field(
            "demo",
            copy.demoLabel,
            copy.demoHint,
            <input
              {...attrs("demo")}
              type="url"
              placeholder="demo.example.com"
              value={values.demo}
              onChange={(e) => set("demo", e.target.value)}
            />,
          )}
        </section>
        <section className="submit-section">
          <h2>{copy.team}</h2>
          <p className="submit-hint">{copy.teamHint}</p>
          {values.team.map((member, i) => (
            <div className="submit-member" key={i}>
              <h3>{format(copy.member, { number: i + 1 })}</h3>
              {(["name", "role", "username", "url"] as const).map((k) => (
                <div className="field" key={k}>
                  <label htmlFor={`member-${i}-${k}`}>
                    {k === "name"
                      ? copy.memberName
                      : k === "role"
                        ? copy.memberRole
                        : k === "username"
                          ? format(copy.memberUsername, { product: productName })
                          : copy.memberUrl}
                  </label>
                  <input
                    id={`member-${i}-${k}`}
                    value={member[k]}
                    aria-invalid={Boolean(errors[`team.${i}.${k}`])}
                    aria-describedby={`member-${i}-${k}-hint${errors[`team.${i}.${k}`] ? ` member-${i}-${k}-error` : ""}`}
                    required={k === "name" && i === 0}
                    placeholder={
                      k === "role"
                        ? copy.memberRolePlaceholder
                        : k === "username"
                          ? copy.memberUsernamePlaceholder
                          : k === "url"
                            ? "example.com"
                            : ""
                    }
                    onChange={(e) =>
                      set(
                        "team",
                        values.team.map((m, j) => (j === i ? { ...m, [k]: e.target.value } : m)),
                      )
                    }
                  />
                  <small id={`member-${i}-${k}-hint`}>
                    {k === "name"
                      ? i === 0
                        ? copy.memberNameHintFirst
                        : copy.memberNameHint
                      : k === "role"
                        ? copy.memberRoleHint
                        : k === "username"
                          ? format(copy.memberUsernameHint, { product: productName })
                          : copy.memberUrlHint}
                  </small>
                  {errors[`team.${i}.${k}`] ? (
                    <small id={`member-${i}-${k}-error`} className="field-error">
                      {errors[`team.${i}.${k}`]}
                    </small>
                  ) : null}
                </div>
              ))}
              {values.team.length > 1 ? (
                <button
                  className="field-link"
                  type="button"
                  onClick={() =>
                    set(
                      "team",
                      values.team.filter((_, j) => j !== i),
                    )
                  }
                >
                  {copy.removeMember}
                </button>
              ) : null}
            </div>
          ))}
          {values.team.length < 8 ? (
            <button
              className="button-secondary"
              type="button"
              onClick={() =>
                set("team", [...values.team, { name: "", role: "", username: "", url: "" }])
              }
            >
              <Icon name="plus" /> {copy.addMember}
            </button>
          ) : null}
          {errors.team && touched.team ? <p className="field-error">{errors.team}</p> : null}
        </section>
        {actionError ? (
          <p className="form-message form-error" role="alert">
            {actionError}
          </p>
        ) : null}
        <div className="submit-form-actions">
          <button className="button submit-preview-button" type="submit" disabled={busy}>
            {canPersist
              ? isSaving
                ? isEdit
                  ? copy.saving
                  : copy.publishing
                : isEdit
                  ? copy.saveChanges
                  : copy.publishButton
              : copy.previewButton}{" "}
            <Icon name="arrowRight" />
          </button>
          {canPersist ? (
            <button
              className="button-secondary"
              type="button"
              disabled={busy}
              onClick={openPreview}
            >
              {copy.previewButton}
            </button>
          ) : null}
        </div>
        {isEdit ? (
          <section className="submit-section submit-danger" aria-labelledby="delete-project-heading">
            <h2 id="delete-project-heading">{copy.dangerTitle}</h2>
            <p className="submit-hint">{copy.dangerBody}</p>
            <button
              className="button-secondary submit-delete-button"
              type="button"
              disabled={busy}
              onClick={handleDelete}
            >
              {isDeleting ? copy.deleting : copy.deleteProject}
            </button>
          </section>
        ) : null}
      </form>
      <aside className="submit-guidance">
        <h2>{copy.checklistTitle}</h2>
        <p>{copy.checklistIntro}</p>
        <ul>
          {copy.checklistItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="submit-guidance-note">
          {canPersist ? copy.checklistNotePublished : copy.checklistNoteLocal}
        </p>
        <p className="submit-guidance-note">{copy.checklistNoteScope}</p>
        <BuiltOnStellar className="submit-built-on" />
      </aside>
    </div>
  );
}
