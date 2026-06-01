import type { Report } from "@/store/interview";

interface SharePayload {
  jobRole: string;
  userName?: string;
  report: Report;
}

// URL-safe base64 of UTF-8 JSON. No backend needed — link is fully self-contained.
export function buildShareLink(payload: SharePayload): string {
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `${window.location.origin}/shared#${b64}`;
}

export function parseShareHash(hash: string): SharePayload | null {
  try {
    const raw = hash.replace(/^#/, "");
    if (!raw) return null;
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "===".slice((b64.length + 3) % 4);
    const json = decodeURIComponent(escape(atob(padded)));
    return JSON.parse(json);
  } catch {
    return null;
  }
}
