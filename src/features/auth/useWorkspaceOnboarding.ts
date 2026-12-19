import { preparingDelay } from "../onboarding/PreparingSteps";
import { useState, type FormEvent } from "react";
import { httpClient, HttpError } from "../../api/http-client";
import { keyFromName } from "../mcp/server-key";
import { useAuth } from "./AuthContext";

// bug-007, Implementation Decision 2: a slug in use is sent again with a new suffix, at most this
// many times.
const slugAttempts = 3;

// slugOfName is the implicit slug of the first workspace (bug-007, Solution item 2): the pre-fill
// rule of Admin 072, `workspace` when the name has no letter, and a suffix for the reserved `demo`.
function slugOfName(name: string) {
  const slug = keyFromName(name) || "workspace";
  return slug === "demo" ? withSuffix(slug) : slug;
}

// withSuffix appends a hyphen and 4 random lowercase letters or digits, keeping the slug within 32
// characters (bug-007, Solution item 2).
function withSuffix(slug: string) {
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => (b % 36).toString(36)).join("");
  return `${slug.slice(0, 27).replace(/-+$/, "")}-${suffix}`;
}

type Attempt = { name: string; slug: string; key: string };

const attemptFor = (name: string): Attempt => ({ name, slug: slugOfName(name), key: crypto.randomUUID() });

// The first workspace of a new account (Admin 005, Admin 052). bug-007: the slug comes from the name
// and is never typed. The attempt holds the slug of the current name, drawn once, so the help shows
// the slug that is sent; its idempotency key changes with each slug sent and when the name changes,
// and a new submit with the same name reuses the last slug and key.
export function useWorkspaceOnboarding() {
  const auth = useAuth();
  const [name, setName] = useState("");
  const [attempt, setAttempt] = useState<Attempt>(() => attemptFor(""));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const normalized = name.trim();
  // A new name gets its slug during render (React: adjusting state when a prop changes).
  if (attempt.name !== normalized) setAttempt(attemptFor(normalized));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !normalized || attempt.name !== normalized) return;
    setPending(true);
    setError("");
    let current = attempt;
    // Admin 052: the loading screen shows its steps for at least this long, also when the creation is faster.
    const shown = preparingDelay();
    try {
      for (let tries = 1; ; tries++) {
        try {
          await httpClient("/v1/workspaces", {
            method: "POST",
            json: { name: normalized, slug: current.slug },
            headers: { "Idempotency-Key": current.key },
          });
          break;
        } catch (error) {
          // bug-007, Implementation Decision 2: a slug in use gets a new suffix and a new key.
          if (!(error instanceof HttpError && error.code === "slug_in_use") || tries === slugAttempts) throw error;
          current = { name: normalized, slug: withSuffix(keyFromName(normalized) || "workspace"), key: crypto.randomUUID() };
          setAttempt(current);
        }
      }
      await shown;
      await auth.refreshWorkspaces();
    } catch (error) {
      // Any other 409 refreshes the workspaces, as in Admin 005.
      if (error instanceof HttpError && error.status === 409 && error.code !== "slug_in_use")
        await auth.refreshWorkspaces();
      setError(
        "The workspace could not be created. Check your access and try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return { name, setName, slug: attempt.slug, error, pending, submit };
}
