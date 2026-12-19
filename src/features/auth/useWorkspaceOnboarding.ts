import { preparingDelay } from "../onboarding/PreparingSteps";
import { useRef, useState, type FormEvent } from "react";
import { httpClient, HttpError } from "../../api/http-client";
import { usePrefilledKey } from "../mcp/KeyField";
import { workspaceSlugError } from "./workspace-slug";
import { useAuth } from "./AuthContext";

// The first workspace of a new account (Admin 005, Admin 052). bug-007: it sends the workspace slug
// of Admin 072, Implementation Decision 7, with the rules of Create workspace; the idempotency key
// changes when the name or the slug changes.
export function useWorkspaceOnboarding() {
  const auth = useAuth();
  const [name, setName] = useState("");
  const slug = usePrefilledKey(name);
  const slugError = workspaceSlugError(slug.value, slug.edited);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const attempt = useRef({ name: "", slug: "", key: crypto.randomUUID() });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = name.trim();
    if (pending || !normalized || slugError || !slug.value) return;
    setPending(true);
    setError("");
    if (attempt.current.name !== normalized || attempt.current.slug !== slug.value)
      attempt.current = { name: normalized, slug: slug.value, key: crypto.randomUUID() };
    // Admin 052: the loading screen shows its steps for at least this long, also when the creation is faster.
    const shown = preparingDelay();
    try {
      await httpClient("/v1/workspaces", {
        method: "POST",
        json: { name: normalized, slug: slug.value },
        headers: { "Idempotency-Key": attempt.current.key },
      });
      await shown;
      await auth.refreshWorkspaces();
    } catch (error) {
      // bug-007, Implementation Decision 2: a slug in use keeps the page; any other 409 refreshes
      // the workspaces, as in Admin 005.
      if (error instanceof HttpError && error.code === "slug_in_use") {
        setError("Another workspace uses this slug.");
        return;
      }
      if (error instanceof HttpError && error.status === 409)
        await auth.refreshWorkspaces();
      setError(
        "The workspace could not be created. Check your access and try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return { name, setName, slug, slugError, error, pending, submit };
}
