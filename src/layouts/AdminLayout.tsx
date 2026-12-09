import { ReportOnlyBanner } from '../components/report-only/ReportOnlyBanner';
import { FirstAccessTour } from '../features/onboarding/FirstAccessTour';
import { DemoNotice } from '../features/demo/DemoNotice';
import { useAuth } from "../features/auth/AuthContext";
import { Outlet, useSearchParams } from "react-router";
import { useEffect } from "react";
import { environmentParam } from "../features/auth/useAuthState";
import { AdminHeader } from "../components/header/AdminHeader";
import { AdminEnvironmentContext } from "../app/context/AdminEnvironmentContext";
import { useAdminLayout } from "./hooks/useAdminLayout";
import { navigation } from "../app/navigation";
import { canView } from "../features/auth/permissions";
import "./admin-layout.css";

export function AdminLayout() {
  const auth = useAuth();
  const { currentPage, environment, setEnvironment } = useAdminLayout();
  // Admin bug-002: every screen carries its environment in the address, also after a link that has none.
  const [searchParams, setSearchParams] = useSearchParams();
  const environmentName = auth.environment?.name;
  useEffect(() => {
    if (environmentName && searchParams.get(environmentParam) !== environmentName)
      setSearchParams((params) => { params.set(environmentParam, environmentName); return params; }, { replace: true });
  }, [environmentName, searchParams, setSearchParams]);

  return (
    <AdminEnvironmentContext.Provider value={environment}>
      <div
        className="admin-layout"
        data-environment={environment.toLowerCase()}
      >
        <title>{`${currentPage?.label ?? "Admin"} | Xokepoint`}</title>
        <a className="admin-skip-link" href="#main-content">
          Skip to content
        </a>
        <AdminHeader
          environment={environment}
          onEnvironmentChange={setEnvironment}
          navigation={canView(auth.workspace) ? navigation : navigation.filter((item) => item.needs === "dashboard")}
          accountEmail={auth.session?.user.email || auth.session?.user.display_name || ""}
        />
        {/* Admin 041: on every screen while the environment has an agent in Report-only. */}
        {auth.session && auth.workspace && auth.environment ? <ReportOnlyBanner key={`report-only:${auth.session.user.id}:${auth.workspace.tenant_id}:${auth.environment.id}`} scope={{ userId: auth.session.user.id, tenantId: auth.workspace.tenant_id, environmentId: auth.environment.id }} production={environment === 'Production'} /> : null}
        {/* Admin 066: the read-only notice of the public demo. */}
        <DemoNotice />
        <Outlet />
        {/* Admin 052: the guided tour of the Sandbox. */}
        <FirstAccessTour sandbox={environment === 'Sandbox'} />
      </div>
    </AdminEnvironmentContext.Provider>
  );
}
