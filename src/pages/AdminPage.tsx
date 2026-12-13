import React, { useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  FileWarning,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import type {
  AuditLogEntry,
  HealthStatus,
  ManagedAccount,
  ModerationReport,
  ThemeMode,
  UserProfile,
  UserRole,
} from "../types/niexcord";
import { getSupabaseStatus } from "../services/supabaseClient";

interface AdminPageProps {
  user: UserProfile;
  theme: ThemeMode;
  reports: ModerationReport[];
  accounts: ManagedAccount[];
  auditLogs: AuditLogEntry[];
  onModerateReport: (reportId: string, decision: "approved" | "removed") => void;
  onToggleRole: (accountId: string, nextRole: UserRole) => void;
  onToggleStatus: (accountId: string) => void;
  onBackToChats: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  theme,
  reports,
  accounts,
  auditLogs,
  onModerateReport,
  onToggleRole,
  onToggleStatus,
  onBackToChats,
}) => {
  const sbStatus = getSupabaseStatus();
  const [health, setHealth] = useState<HealthStatus>({
    status: "OK",
    service: "niexcord-web",
    version: "1.5.0",
    uptimeSeconds: 0,
    timestamp: new Date().toISOString(),
    geminiConfigured: false,
    supabaseConfigured: sbStatus.configured,
    apiLatencyMs: 4,
    environment: "development",
  });

  useEffect(() => {
    if (user.role !== "admin") return;
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok && mounted) {
          const data = (await res.json()) as HealthStatus;
          setHealth(data);
        }
      } catch {
        // retain initial fallback
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [user.role]);

  if (user.role !== "admin") {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-white px-6 text-center dark:bg-black">
        <div className="max-w-md rounded-2xl border border-neutral-200 bg-neutral-50 p-8 dark:border-[#262626] dark:bg-[#121212]">
          <ShieldAlert className="mx-auto h-8 w-8 text-red-500" aria-hidden="true" />
          <h1 className="mt-3 font-display text-xl font-bold text-neutral-950 dark:text-white">
            403 Access Restricted
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            This control panel requires administrator privileges. Your active account (@
            {user.handle}) is signed in with the standard user role.
          </p>
          <button
            type="button"
            onClick={onBackToChats}
            className="mt-5 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-black"
          >
            Return to Chats
          </button>
        </div>
      </div>
    );
  }

  const pendingReports = reports.filter((r) => r.status === "pending");

  return (
    <div className="h-full overflow-y-auto bg-white px-6 py-6 dark:bg-black lg:px-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4 dark:border-[#262626]">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-neutral-950 dark:text-white" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
                Admin Control Panel
              </h1>
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Signed in as @{user.handle} · Role: admin · Theme: {theme}
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-neutral-500">
            Pending reports: {pendingReports.length}
          </span>
        </div>

        <section aria-label="System Health and Telemetry">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-neutral-500" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              System Health & Telemetry
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-xs text-neutral-500">API Status</p>
              <p className="mt-1 font-display font-mono-tabular text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {health.status}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-xs text-neutral-500">Supabase Auth</p>
              <p className="mt-1 font-display text-lg font-bold text-neutral-950 dark:text-white">
                {health.supabaseConfigured ? "Connected" : "Local Fallback"}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-xs text-neutral-500">API Latency</p>
              <p className="mt-1 font-display font-mono-tabular text-lg font-bold text-neutral-950 dark:text-white">
                {health.apiLatencyMs} ms
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-xs text-neutral-500">Version</p>
              <p className="mt-1 font-display font-mono-tabular text-lg font-bold text-neutral-950 dark:text-white">
                {health.version}
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Moderation Queue">
          <div className="mb-3 flex items-center gap-2">
            <FileWarning className="h-4 w-4 text-neutral-500" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Reported Moments & Docks Moderation Queue
            </h2>
          </div>

          {reports.length === 0 ? (
            <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-6 text-xs text-neutral-500 dark:border-[#262626] dark:bg-[#121212]">
              Moderation queue is clear.
            </p>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <article
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      <span className="font-semibold text-neutral-950 dark:text-white">
                        {report.sourceType}
                      </span>
                      <span>· {report.authorTag}</span>
                      <span>· Reported by {report.reportedBy}</span>
                      <span>· {report.timestamp}</span>
                      <span>· Status: {report.status}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-neutral-950 dark:text-white">
                      {report.excerpt}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">Reason: {report.reason}</p>
                  </div>

                  {report.status === "pending" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onModerateReport(report.id, "approved")}
                        aria-label={`Approve reported item ${report.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-neutral-900"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onModerateReport(report.id, "removed")}
                        aria-label={`Remove reported item ${report.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section aria-label="User and Role Directory">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-neutral-500" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              User & Role Directory
            </h2>
          </div>
          <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#121212]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 text-neutral-500 dark:border-[#262626]">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-[#262626]">
                {accounts.map((account) => (
                  <tr key={account.id}>
                    <td className="px-4 py-3 font-medium text-neutral-950 dark:text-white">
                      {account.displayName} (@{account.handle})
                    </td>
                    <td className="px-4 py-3 text-neutral-500">{account.email}</td>
                    <td className="px-4 py-3 font-mono-tabular text-neutral-950 dark:text-white">
                      {account.role}
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                      {account.status}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleRole(
                              account.id,
                              account.role === "admin" ? "user" : "admin"
                            )
                          }
                          className="rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-neutral-900"
                        >
                          Toggle Role
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStatus(account.id)}
                          className="rounded border border-neutral-200 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-400 dark:hover:bg-neutral-900"
                        >
                          {account.status === "active" ? "Suspend" : "Restore"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-label="Security Audit Logs">
          <h2 className="mb-3 font-display text-base font-bold text-neutral-950 dark:text-white">
            Security Audit Logs
          </h2>
          <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-[#262626] dark:border-[#262626] dark:bg-[#121212]">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-neutral-950 dark:text-white">
                    {log.actor}
                  </span>
                  <span className="text-neutral-600 dark:text-neutral-300">{log.action}</span>
                  <span className="font-mono-tabular text-neutral-500">({log.target})</span>
                </div>
                <div className="flex items-center gap-3 font-mono-tabular text-neutral-500">
                  <span
                    className={
                      log.outcome === "denied"
                        ? "font-semibold text-red-500"
                        : log.outcome === "flagged"
                          ? "font-semibold text-amber-500"
                          : "text-emerald-500"
                    }
                  >
                    {log.outcome}
                  </span>
                  <span>{log.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
