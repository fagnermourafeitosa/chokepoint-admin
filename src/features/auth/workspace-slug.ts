import { keyFormatError, validKey } from "../mcp/server-key";

// workspaceSlugError is the error text of a workspace slug, undefined when there is none: none while
// the slug is empty and pre-filled, "This slug is reserved." for demo (Backend 119 Implementation
// Decision 18), else the format text of the server key. Create workspace and the first workspace
// page share it (Admin 072 Implementation Decision 7, Admin bug-007).
export function workspaceSlugError(slug: string, edited: boolean) {
  if (!slug && !edited) return undefined;
  if (slug === "demo") return "This slug is reserved.";
  return validKey(slug) ? undefined : keyFormatError;
}
