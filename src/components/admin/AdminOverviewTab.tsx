import {
  Bot,
  Briefcase,
  Database,
  HelpCircle,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  LEAD_STATUSES,
  LEAD_STATUS_META,
  type AdminRole,
} from '../../lib/adminTypes';
import type { AdminWorkspaceSnapshot } from '../../lib/adminService';

export interface OverviewTabProps {
  snapshot: AdminWorkspaceSnapshot;
  role: AdminRole;
  seeding: boolean;
  onSeedDefaults: () => void;
  onSelectTab: (tab: string) => void;
}

export function AdminOverviewTab({
  snapshot,
  role,
  seeding,
  onSeedDefaults,
  onSelectTab,
}: OverviewTabProps) {
  const isAdmin = role === 'admin';
  const isUnseeded =
    !snapshot.siteSettings &&
    snapshot.services.length === 0 &&
    snapshot.carePlans.length === 0 &&
    snapshot.faqs.length === 0;

  const kpis = [
    {
      label: 'Core Services',
      value: snapshot.services.length,
      sub: `${snapshot.services.filter((s) => s.visible).length} visible`,
      icon: Layers,
      tab: 'services',
    },
    {
      label: 'Care Plans',
      value: snapshot.carePlans.length,
      sub: `${snapshot.carePlans.filter((p) => p.visible).length} active tiers`,
      icon: ShieldCheck,
      tab: 'carePlans',
    },
    {
      label: 'FAQ Entries',
      value: snapshot.faqs.length,
      sub: `${snapshot.faqs.filter((f) => f.visible).length} published`,
      icon: HelpCircle,
      tab: 'faqs',
    },
    {
      label: 'Portfolio Items',
      value: snapshot.portfolio.length,
      sub: `${snapshot.portfolio.filter((p) => p.visible).length} showcased`,
      icon: Briefcase,
      tab: 'portfolio',
    },
  ];

  const leadCounts = LEAD_STATUSES.map((st) => ({
    status: st,
    count: snapshot.leads.filter((l) => l.status === st).length,
    meta: LEAD_STATUS_META[st],
  }));

  return (
    <div className="space-y-6">
      {isAdmin && isUnseeded && (
        <div className="rounded-2xl border border-[#b4dfee] bg-[#eef8fc] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-[0.1em] text-[#00749c]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              First-Time Setup
            </p>
            <h2 className="text-lg font-semibold text-[#003b4f]">
              Import current wpcarepoint.co.uk content into Firestore
            </h2>
            <p className="text-sm text-[#2e2e2e] max-w-2xl">
              Your database is connected and empty. Seed your current brand settings, 5 core services, 3 Care Plans, homepage FAQs, Fiverr portfolio card, and UK CareBot AI defaults with one click.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedDefaults}
            className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {seeding ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Database className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{seeding ? 'Importing...' : 'Seed Default Site Data'}</span>
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectTab(item.tab)}
              className="text-left rounded-2xl border border-[#dde6eb] bg-white p-5 hover:border-[#00749c] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#57626c]">
                  {item.label}
                </span>
                <span className="h-8 w-8 rounded-lg bg-[#f2f7f9] text-[#00749c] inline-flex items-center justify-center group-hover:bg-[#00749c] group-hover:text-white transition-colors">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#003b4f] tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-[#57626c]">{item.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Pipeline & Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {isAdmin && (
          <div className="lg:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#003b4f]">
                  Client Leads Pipeline
                </h3>
                <p className="text-xs text-[#57626c]">
                  {snapshot.leads.length} total enquiry records
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('leads')}
                className="text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
              >
                Open Leads CRM
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {leadCounts.map(({ status, count, meta }) => (
                <div
                  key={status}
                  className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3 text-center"
                >
                  <span
                    className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  <p className="mt-2 text-2xl font-semibold text-[#003b4f] tabular-nums">
                    {count}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          className={`${
            isAdmin ? 'lg:col-span-5' : 'lg:col-span-12'
          } rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4`}
        >
          <h3 className="text-base font-semibold text-[#003b4f]">
            System Snapshot
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
              <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                <Bot className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                CareBot AI (UK)
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  snapshot.carebotConfig?.enabled === false
                    ? 'bg-[#f1f4f6] text-[#57626c]'
                    : 'bg-[#e7f7ef] text-[#0d653b]'
                }`}
              >
                {snapshot.carebotConfig?.enabled === false ? 'Hidden' : 'Active'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
              <span className="text-[#2e2e2e]">Announcement Banner</span>
              <span className="text-xs font-medium text-[#57626c]">
                {snapshot.siteSettings?.announcementEnabled ? 'Live' : 'Off'}
              </span>
            </div>
            {isAdmin && (
              <div className="flex items-center justify-between py-2 border-b border-[#e9eff2]">
                <span className="inline-flex items-center gap-2 text-[#2e2e2e]">
                  <Users className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  Extra Team Accounts
                </span>
                <span className="text-xs font-semibold text-[#003b4f] tabular-nums">
                  {snapshot.adminUsers.length}
                </span>
              </div>
            )}
            {isAdmin && !isUnseeded && (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={onSeedDefaults}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00749c] hover:text-[#003b4f] cursor-pointer disabled:opacity-60"
                >
                  {seeding ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Re-sync / Seed Default Site Data</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Audit Activity */}
      {isAdmin && (
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#003b4f]">
              Recent Activity
            </h3>
            <button
              type="button"
              onClick={() => onSelectTab('audit')}
              className="text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 cursor-pointer"
            >
              View Full Audit Log
            </button>
          </div>
          {snapshot.auditLogs.length === 0 ? (
            <p className="text-sm text-[#57626c]">
              No admin edits recorded yet. Changes you save will appear here automatically.
            </p>
          ) : (
            <ul className="divide-y divide-[#e9eff2]">
              {snapshot.auditLogs.slice(0, 6).map((log) => (
                <li
                  key={log.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
                >
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-[#f2f7f9] px-1.5 py-0.5 text-[11px] font-mono font-semibold uppercase text-[#00749c] mr-2">
                      {log.action}
                    </span>
                    <span className="text-[#2e2e2e]">{log.summary}</span>
                  </div>
                  <span className="text-xs text-[#57626c] shrink-0">
                    {log.actorEmail} · {new Date(log.createdAt).toLocaleString('en-GB', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
