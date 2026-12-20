export const COMMENT_MAX_LENGTH = 1500;

// Strip ASCII control chars (keeping tabs and newlines), normalize line breaks,
// collapse excessive blank lines, and trim outer whitespace. Comments render as
// plain React text nodes (never HTML), so markup cannot execute.
export function sanitizeCommentBody(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type CommentValidationResult =
  | { ok: true; body: string }
  | { ok: false; error: "empty" | "too_long" };

export function validateCommentBody(raw: string): CommentValidationResult {
  const body = sanitizeCommentBody(raw);
  if (body.length === 0) {
    return { ok: false, error: "empty" };
  }
  if (body.length > COMMENT_MAX_LENGTH) {
    return { ok: false, error: "too_long" };
  }
  return { ok: true, body };
}
