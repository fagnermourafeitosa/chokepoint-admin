import { useNavigate } from "react-router";
import { useAuth } from "../../features/auth/AuthContext";
import { byEnvironmentOrder, environmentLabel } from "../../features/auth/environments";
import { isDemoSession } from "../../features/demo/demo";
import { canManage } from "../../features/auth/permissions";
import type { Environment } from "../../app/context/AdminEnvironmentContext";
import { Check, ChevronDown } from "lucide-react";
import { Dropdown } from "../ui/dropdown/Dropdown";

type EnvironmentSelectorProps = {
  value: Environment;
  onChange: (environment: Environment) => void;
};

// Admin 069, decision 4: Production, Sandbox and Demo, in that order, with Demo in light gray. Below them,
// a separator and "Manage environments…", which opens the detail of the open workspace in the account area.
// The public demo has no account area (Admin 066), and only a person who manages the workspace opens its
// detail (Admin 070), so the others have no such link.
export function EnvironmentSelector({
  value,
  onChange,
}: EnvironmentSelectorProps) {
  const a = useAuth();
  const navigate = useNavigate();
  const environments = [...a.environments].sort(byEnvironmentOrder);
  const manage = a.workspace && canManage(a.workspace) && !isDemoSession(a.session) ? a.workspace.tenant_id : undefined;
  return (
    <Dropdown
      group="admin-header"
      label={`Select environment: ${value}`}
      triggerClassName="admin-environment"
      trigger={
        <>
          <span className="cp-admin-status-dot" aria-hidden="true" />
          {value}
          <ChevronDown size={14} aria-hidden="true" />
        </>
      }
    >
      {environments.map((environment) => {
        const option = environmentLabel(environment.name);
        return (
          <button
            key={environment.id}
            type="button"
            className={`admin-dropdown-option${environment.name === "demo" ? " admin-environment-demo" : ""}`}
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            <span>{option}</span>
            {value === option ? <Check size={15} aria-hidden="true" /> : null}
          </button>
        );
      })}
      {manage ? (
        <>
          <div className="admin-dropdown-separator" role="separator" />
          <button
            type="button"
            className="admin-dropdown-option"
            onClick={() => navigate(`/account/workspaces/${manage}`)}
          >
            <span>Manage environments…</span>
          </button>
        </>
      ) : null}
    </Dropdown>
  );
}
