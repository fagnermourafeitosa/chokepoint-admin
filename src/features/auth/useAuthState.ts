import { usePendingChangesGuard } from "./pending/PendingChanges";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { httpClient, HttpError, setCSRFToken } from "../../api/http-client";
import type {
  AuthState,
  Session,
  Workspace,
  EnvironmentRecord,
} from "./AuthContext";

// Admin bug-002: the environment of a screen is in its address (?environment=production), so a reload
// and a shared link open it; without it, the last environment chosen in this browser for the person and
// the workspace opens, then the Sandbox.
export const environmentParam = "environment";
const storedKey = (userId: string, tenantId: string) => `admin.environment:${userId}:${tenantId}`;
function storedEnvironment(userId?: string, tenantId?: string) {
  if (!userId || !tenantId) return undefined;
  try { return window.localStorage.getItem(storedKey(userId, tenantId)) ?? undefined; } catch { return undefined; }
}
function storeEnvironment(userId: string | undefined, tenantId: string | undefined, name: string) {
  if (!userId || !tenantId) return;
  try { window.localStorage.setItem(storedKey(userId, tenantId), name); } catch { /* the address still carries it */ }
}

type CachedQuery = { queryKey: readonly unknown[]; meta?: Record<string, unknown> };
// Admin 074: a query marked public (the invitation of an /invite link) holds no data of the person,
// so a sign-out or another person's session keeps it.
const isPublic = (q: CachedQuery) => q.meta?.public === true;
// Every query of the person: all but the session itself and the public ones.
const privateQuery = (q: CachedQuery) => !isPublic(q) && (q.queryKey[0] !== "auth" || q.queryKey[1] !== "session");
// The data of the chosen workspace: all but the auth queries and the public ones.
const workspaceQuery = (q: CachedQuery) => !isPublic(q) && q.queryKey[0] !== "auth";

export function useAuthState(): AuthState {
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { confirmSwitch } = usePendingChangesGuard();
  const [workspaceId, setWorkspaceId] = useState<string>();
  const [environmentId, setEnvironmentId] = useState<string>();
  const [logoutFailed, setLogoutFailed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const session = useQuery({
    queryKey: ["auth", "session"],
    queryFn: async ({ signal }) => {
      try {
        const next = await httpClient<Session>("/v1/auth/session", { signal });
        const previous = client.getQueryData<Session | null>([
          "auth",
          "session",
        ]);
        if (previous && previous.user.id !== next.user.id) {
          await client.cancelQueries({ predicate: privateQuery });
          client.removeQueries({ predicate: privateQuery });
          setWorkspaceId(undefined);
          setEnvironmentId(undefined);
        }
        return next;
      } catch (error) {
        if (error instanceof HttpError && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
    refetchOnWindowFocus: true,
  });
  const userId = session.data?.user.id;
  const workspaces = useQuery({
    queryKey: ["auth", "workspaces", userId],
    enabled: !!userId && !session.isFetching && !signingOut && !logoutFailed,
    queryFn: ({ signal }) =>
      httpClient<{ items: Workspace[] }>("/v1/workspaces", { signal }),
    retry: false,
  });
  // Admin 067: with no chosen workspace, or one that is no longer listed, the first listed one opens.
  const workspace =
    workspaces.data?.items.find((item) => item.tenant_id === workspaceId) ??
    workspaces.data?.items[0];
  const environments = useQuery({
    queryKey: ["auth", "environments", userId, workspace?.tenant_id],
    enabled: !!workspace && !session.isFetching && !signingOut && !logoutFailed,
    queryFn: ({ signal }) =>
      httpClient<{ items: EnvironmentRecord[] }>(
        `/v1/workspaces/${workspace!.tenant_id}/environments`,
        { signal },
      ),
    retry: false,
  });
  // Admin 067 and Admin bug-002: the environment of the address, else the chosen one, else the last one
  // chosen in this browser, else the Sandbox.
  const byName = (name?: string | null) => (name ? environments.data?.items.find((item) => item.name === name) : undefined);
  const environment =
    byName(searchParams.get(environmentParam)) ??
    environments.data?.items.find((item) => item.id === environmentId) ??
    byName(storedEnvironment(userId, workspace?.tenant_id)) ??
    byName("sandbox");
  useEffect(() => {
    setCSRFToken(session.data?.csrf_token);
  }, [session.data]);
  useEffect(() => {
    const clear = () => {
      // Keep the observed session query so its null result unmounts private routes.
      // Removing it first leaves mounted observers attached to an obsolete query.
      void client.cancelQueries({ predicate: privateQuery });
      setCSRFToken(undefined);
      setWorkspaceId(undefined);
      setEnvironmentId(undefined);
      client.setQueryData(["auth", "session"], null);
    };
    window.addEventListener("auth-expired", clear);
    return () => window.removeEventListener("auth-expired", clear);
  }, [client]);
  useEffect(() => {
    if (session.data === null) {
      void client.cancelQueries({ predicate: privateQuery });
      client.removeQueries({ predicate: privateQuery });
      setWorkspaceId(undefined);
      setEnvironmentId(undefined);
    }
  }, [session.data, client]);
  const clearPrivate = () => {
    void client.cancelQueries({ predicate: workspaceQuery });
    client.removeQueries({ predicate: workspaceQuery });
  };
  function chooseWorkspace(value: Workspace) {
    if (value.tenant_id === workspace?.tenant_id) return;
    if (!confirmSwitch("workspace")) return;
    clearPrivate();
    void client.cancelQueries({ queryKey: ["auth", "environments"] });
    client.removeQueries({ queryKey: ["auth", "environments"] });
    setEnvironmentId(undefined);
    setWorkspaceId(value.tenant_id);
  }
  function openWorkspace(value: Workspace, id?: string) {
    const switching = value.tenant_id !== workspace?.tenant_id || (!!id && id !== environment?.id);
    if (!switching) return true;
    if (!confirmSwitch(value.tenant_id !== workspace?.tenant_id ? "workspace" : "environment")) return false;
    clearPrivate();
    if (value.tenant_id !== workspace?.tenant_id) {
      void client.cancelQueries({ queryKey: ["auth", "environments"] });
      client.removeQueries({ queryKey: ["auth", "environments"] });
    }
    setWorkspaceId(value.tenant_id);
    setEnvironmentId(id);
    // The caller opens another screen; the address of the old environment must not win over this choice.
    if (searchParams.has(environmentParam)) setSearchParams((params) => { params.delete(environmentParam); return params; }, { replace: true });
    return true;
  }
  function chooseEnvironment(id: string) {
    if (id === environment?.id) return;
    if (!confirmSwitch("environment")) return;
    clearPrivate();
    setEnvironmentId(id);
    const name = environments.data?.items.find((item) => item.id === id)?.name;
    if (name) {
      storeEnvironment(userId, workspace?.tenant_id, name);
      setSearchParams((params) => { params.set(environmentParam, name); return params; }, { replace: true });
    }
  }
  async function logout(options?: { returnTo?: 'invite' }) {
    setSigningOut(true);
    setLogoutFailed(false);
    clearPrivate();
    await client.cancelQueries({ predicate: privateQuery });
    client.removeQueries({ predicate: privateQuery });
    let logoutUrl: string;
    try {
      ({ logout_url: logoutUrl } = await httpClient<{ logout_url: string }>("/v1/auth/logout", {
        method: "POST",
        // Admin 074: Sign out and continue returns to /invite instead of the site (Backend 129 decision 10).
        ...(options?.returnTo ? { json: { return_to: options.returnTo } } : {}),
      }));
    } catch {
      setLogoutFailed(true);
      setSigningOut(false);
      return;
    }
    // Admin 067: a confirmed sign-out opens the end-session page of Keycloak, which ends its session
    // and returns to the site (Backend 108). The page stays on "Signing out…" until it unloads, so
    // /login never starts a new sign-in in between.
    setCSRFToken(undefined);
    window.location.assign(logoutUrl);
  }
  async function refreshWorkspaces() {
    await client.invalidateQueries({ queryKey: ["auth", "workspaces"] });
  }
  return {
    session: session.data,
    // Only the first session load blocks the routes. A background refetch keeps
    // mounted pages and their unsaved state; its result still redirects to
    // sign-in (no session) or clears private data (different user).
    loading: session.isPending,
    failed: session.isError,
    retry: () => {
      void session.refetch();
      void workspaces.refetch();
      if (workspace) void environments.refetch();
    },
    workspaces: workspaces.data?.items ?? [],
    workspace,
    chooseWorkspace,
    openWorkspace,
    environments: environments.data?.items ?? [],
    environment,
    chooseEnvironment,
    contextLoading:
      !!userId &&
      (workspaces.isPending || (!!workspace && environments.isPending)),
    contextFailed: workspaces.isError || environments.isError,
    logout,
    logoutFailed,
    signingOut,
    refreshWorkspaces,
  };
}
