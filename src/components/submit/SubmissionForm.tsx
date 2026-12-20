"use client";
import { useEffect, useRef, useState } from "react";
import { projectCategories, projectStatuses, stellarTechnologies } from "@/lib/projects/catalog";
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

type Props = { existingSlugs: string[] };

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
type Upload = { file: File; url: string } | null;
const blank: SubmissionValues = {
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
  team: [{ name: "", role: "", username: "", url: "" }],
};
export function SubmissionForm({ existingSlugs }: Props) {
  const [values, setValues] = useState(blank),
    [manualSlug, setManualSlug] = useState(false),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [touched, setTouched] = useState<Record<string, boolean>>({}),
    [tags, setTags] = useState(""),
    [logo, setLogo] = useState<Upload>(null),
    [cover, setCover] = useState<Upload>(null),
    [preview, setPreview] = useState<Project | null>(null),
    [buildError, setBuildError] = useState("");
  const firstInvalid = useRef<HTMLDivElement>(null),
    previewHeading = useRef<HTMLHeadingElement>(null);
  useEffect(
    () => () => {
      if (logo) URL.revokeObjectURL(logo.url);
    },
    [logo],
  );
  useEffect(
    () => () => {
      if (cover) URL.revokeObjectURL(cover.url);
    },
    [cover],
  );
  useEffect(() => {
    if (preview) previewHeading.current?.focus();
  }, [preview]);
  const set = (key: keyof SubmissionValues, value: SubmissionValues[keyof SubmissionValues]) =>
    setValues((v) => ({ ...v, [key]: value }));
  const check = (key: string) => {
    const next = validateSubmission(values, existingSlugs);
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
    const current = kind === "logo" ? logo : cover;
    if (current) URL.revokeObjectURL(current.url);
    if (!file) {
      const input = document.getElementById(`${kind}-file`) as HTMLInputElement | null;
      if (input) input.value = "";
      setter(null);
      return;
    }
    const limit = kind === "logo" ? 1024 * 1024 : 4 * 1024 * 1024;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > limit) {
      setErrors((e) => ({
        ...e,
        [kind]: `Choose a PNG, JPEG or WebP under ${kind === "logo" ? "1 MB" : "4 MB"}.`,
      }));
      return;
    }
    setter({ file, url: URL.createObjectURL(file) });
    setErrors((e) => ({ ...e, [kind]: "" }));
  };
  const addTag = () => {
    const tag = tags.trim().replace(/,+$/, "");
    if (!tag || values.tags.length >= 8) return;
    if (!values.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      set("tags", [...values.tags, tag]);
    }
    setTags("");
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next = validateSubmission(values, existingSlugs);
    setErrors(next as Record<string, string>);
    setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])));
    if (Object.values(next).some(Boolean)) {
      requestAnimationFrame(() => firstInvalid.current?.focus());
      return;
    }
    try {
      const image = (u: Upload): ProjectImage | undefined =>
        u ? { src: u.url, alt: `${values.name} ${u === logo ? "logo" : "cover"}` } : undefined;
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
      setBuildError("");
    } catch {
      setBuildError("We couldn’t build the preview. Please try again.");
    }
  };
  if (preview)
    return (
      <div className="submit-preview">
        <div className="notice" role="status">
          <b>Preview only</b> — this listing has not been sent or saved. Closing this tab discards
          it.
        </div>
        <h2 ref={previewHeading} tabIndex={-1}>
          Your project listing preview
        </h2>
        <ProjectShowcase project={preview} related={[]} preview />
        <div className="submit-preview-actions">
          <button className="button-secondary" type="button" onClick={() => setPreview(null)}>
            Edit details
          </button>
          <button
            className="button"
            type="button"
            onClick={() => {
              if (confirm("Start over and clear all details and images?")) {
                if (logo) URL.revokeObjectURL(logo.url);
                if (cover) URL.revokeObjectURL(cover.url);
                setLogo(null);
                setCover(null);
                setValues(blank);
                setErrors({});
                setTouched({});
                setTags("");
                setManualSlug(false);
                setPreview(null);
              }
            }}
          >
            Start over
          </button>
        </div>
      </div>
    );
  return (
    <div className="submit-layout">
      <form className="submission-form" noValidate onSubmit={submit}>
        <div className="notice submit-preview-notice">
          <b>Preview mode:</b> nothing is uploaded or saved. Publishing opens when the database is
          connected.
        </div>
        {Object.values(errors).some(Boolean) && Object.values(touched).some(Boolean) ? (
          <div className="form-error submit-summary" role="alert" ref={firstInvalid} tabIndex={-1}>
            <b>Check these fields before previewing:</b>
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
          <h2>Basics</h2>
          {field(
            "name",
            "Project name",
            "Use the name people know, such as StellarX.",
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
            "Unique slug",
            <>
              Listing URL: /projects/{values.slug || "your-project"}. Availability is checked
              against current listings only.
            </>,
            <input
              {...attrs("slug")}
              value={values.slug}
              minLength={3}
              maxLength={60}
              onChange={(e) => {
                setManualSlug(true);
                set("slug", slugify(e.target.value));
              }}
            />,
          )}
          {manualSlug ? (
            <button
              className="field-link"
              type="button"
              onClick={() => {
                setManualSlug(false);
                set("slug", slugify(values.name));
              }}
            >
              Reset to suggestion
            </button>
          ) : null}
          {field(
            "shortDescription",
            "Short description",
            `One clear sentence; ${values.shortDescription.length}/${SHORT_DESCRIPTION_MAX} characters.`,
            <input
              {...attrs("shortDescription")}
              value={values.shortDescription}
              maxLength={SHORT_DESCRIPTION_MAX}
              onChange={(e) => set("shortDescription", e.target.value)}
            />,
          )}
          {field(
            "description",
            "Full description",
            `Plain text with paragraph breaks; ${values.description.length}/${FULL_DESCRIPTION_MAX}.`,
            <textarea
              {...attrs("description")}
              value={values.description}
              maxLength={FULL_DESCRIPTION_MAX}
              rows={6}
              onChange={(e) => set("description", e.target.value)}
            />,
          )}
          {field(
            "category",
            "Category",
            "Choose the category that best fits the project.",
            <select
              {...attrs("category")}
              value={values.category}
              onChange={(e) => set("category", e.target.value)}
            >
              <option value="">Choose a category</option>
              {projectCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>,
          )}
          <fieldset className="submit-choice">
            <legend>Project status</legend>
            <p className="submit-hint">Choose the current stage. This is required.</p>
            {projectStatuses.map((s) => (
              <label key={s.id} className="submit-radio">
                <input
                  id={`status-${s.id}`}
                  type="radio"
                  name="status"
                  value={s.id}
                  checked={values.status === s.id}
                  onBlur={() => {
                    setTouched((t) => ({ ...t, status: true }));
                    setErrors((e) => ({
                      ...e,
                      status: validateSubmission(values, existingSlugs).status ?? "",
                    }));
                  }}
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
          <h2>Media</h2>
          {(["logo", "cover"] as const).map((kind) => {
            const item = kind === "logo" ? logo : cover;
            return (
              <div className="field" key={kind}>
                <label htmlFor={`${kind}-file`}>
                  {kind === "logo" ? "Project logo" : "Cover image"}
                </label>
                <small id={`${kind}-file-hint`}>
                  {kind === "logo"
                    ? "PNG, JPEG or WebP, up to 1 MB. Square recommended."
                    : "PNG, JPEG or WebP, up to 4 MB. Recommend 1600 × 900; at least 1200 px wide."}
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
                    <img src={item.url} alt={`${values.name || "Project"} ${kind} preview`} />
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => upload(kind, null)}
                    >
                      Remove
                    </button>
                    <label className="button-secondary" htmlFor={`${kind}-file`}>
                      Replace
                    </label>
                  </div>
                ) : null}
                {errors[kind] ? <small className="field-error">{errors[kind]}</small> : null}
              </div>
            );
          })}
        </section>
        <section className="submit-section">
          <h2>Details</h2>
          <fieldset className="submit-choice">
            <legend>Stellar technologies</legend>
            <p className="submit-hint">Select the Stellar features your project uses. Optional.</p>
            <div className="submit-tech-grid">
              {stellarTechnologies.map((t) => (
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
            <label htmlFor="tag-entry">Technology tags</label>
            <div className="submit-tag-entry">
              <input
                id="tag-entry"
                value={tags}
                maxLength={24}
                placeholder="TypeScript"
                onChange={(e) => setTags(e.target.value)}
                aria-describedby="tags-hint"
                onKeyDown={(e) => {
                  if (e.key === "," || e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
              />
              <button
                type="button"
                className="button-secondary"
                disabled={values.tags.length >= 8}
                onClick={addTag}
              >
                Add tag
              </button>
            </div>
            <small id="tags-hint">
              Up to 8 tags, 24 characters each. Press Enter or comma to add. Example: TypeScript.
            </small>
            <div className="submit-tags">
              {values.tags.map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                  <button
                    type="button"
                    aria-label={`Remove ${tag}`}
                    onClick={() =>
                      set(
                        "tags",
                        values.tags.filter((t) => t !== tag),
                      )
                    }
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            {errors.tags ? <small className="field-error">{errors.tags}</small> : null}
          </div>
        </section>
        <section className="submit-section">
          <h2>Links</h2>
          {(
            [
              ["website", "Official website", "example.com", "Your project’s main website."],
              [
                "github",
                "GitHub repository",
                "github.com/owner/repo",
                "Use the repository URL, for example github.com/stellar/example.",
              ],
              [
                "demo",
                "Demo URL",
                "demo.example.com",
                "Optional live demo or product walkthrough.",
              ],
            ] as const
          ).map(([key, label, placeholder, hint]) =>
            field(
              key,
              label,
              hint,
              <input
                {...attrs(key)}
                type="url"
                inputMode="url"
                placeholder={placeholder}
                value={values[key]}
                onChange={(e) => set(key, e.target.value)}
              />,
            ),
          )}
        </section>
        <section className="submit-section">
          <h2>Team</h2>
          <p className="submit-hint">
            Add at least one team member. Up to eight people can be listed.
          </p>
          {values.team.map((member, i) => (
            <div className="submit-member" key={i}>
              <h3>Member {i + 1}</h3>
              {(["name", "role", "username", "url"] as const).map((k) => (
                <div className="field" key={k}>
                  <label htmlFor={`member-${i}-${k}`}>
                    {k === "name"
                      ? "Name"
                      : k === "role"
                        ? "Role"
                        : k === "username"
                          ? `${productName} username`
                          : "Profile URL"}
                  </label>
                  <input
                    id={`member-${i}-${k}`}
                    value={member[k]}
                    aria-invalid={Boolean(errors[`team.${i}.${k}`])}
                    aria-describedby={`member-${i}-${k}-hint${errors[`team.${i}.${k}`] ? ` member-${i}-${k}-error` : ""}`}
                    required={k === "name" && i === 0}
                    placeholder={
                      k === "role"
                        ? "Founder"
                        : k === "username"
                          ? "username"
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
                        ? "Required; use their display name."
                        : "Use their display name."
                      : k === "role"
                        ? "Optional, such as Founder or Engineer."
                        : k === "username"
                          ? `Optional ${productName} account name.`
                          : "Optional public profile URL, such as example.com."}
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
                  Remove member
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
              <Icon name="plus" /> Add team member
            </button>
          ) : null}
          {errors.team && touched.team ? <p className="field-error">{errors.team}</p> : null}
        </section>
        {buildError ? (
          <p className="form-message form-error" role="alert">
            {buildError}
          </p>
        ) : null}
        <button className="button submit-preview-button" type="submit">
          Preview listing <Icon name="arrowRight" />
        </button>
      </form>
      <aside className="submit-guidance">
        <h2>Listing checklist</h2>
        <p>Clear details help people understand what you’re building and how to try it.</p>
        <ul>
          <li>Describe the project in one sentence</li>
          <li>Add a working website, GitHub repository or demo</li>
          <li>Include a logo and wide cover image</li>
          <li>Share the people behind the project</li>
        </ul>
        <p className="submit-guidance-note">
          Your preview stays in this tab. No images or details are sent or saved.
        </p>
        <p className="submit-guidance-note">
          Listings are for projects built on, or for, the Stellar network.
        </p>
        <BuiltOnStellar className="submit-built-on" />
      </aside>
    </div>
  );
}
