/**
 * Returns the URL only if it uses a safe scheme (http/https or a relative path).
 * Blocks javascript:, data:, vbscript: etc. so server/user-supplied values
 * can't be turned into XSS when rendered into href/src attributes.
 */
export const safeUrl = (raw: unknown): string | undefined => {
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (!value) return undefined;
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
};
