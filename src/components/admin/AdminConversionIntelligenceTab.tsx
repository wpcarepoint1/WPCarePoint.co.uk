import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  Lightbulb,
  LineChart,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { FollowUpStatus } from '../../lib/adminTypes';
import type {
  ConversionIntelligenceSnapshot,
  ConversionRecommendationItem,
} from '../../types/aiAdvisor';

type ConversionSubView =
  | 'overview'
  | 'recommendations'
  | 'pipeline'
  | 'attribution'
  | 'followups'
  | 'analytics';

interface AdminConversionIntelligenceTabProps {
  data: ConversionIntelligenceSnapshot;
  busy: boolean;
  onQueueRecommendation: (rec: ConversionRecommendationItem) => Promise<void> | void;
  onOpenLeadsTab: () => void;
  onUpdateFollowUpStatus: (
    leadId: string,
    followUpId: string,
    status: FollowUpStatus
  ) => Promise<void> | void;
}

const SCORE_TONE = (score: number): string => {
  if (score >= 78) return 'bg-[#e7f7ef] text-[#0d653b] border-[#b3e4cc]';
  if (score >= 52) return 'bg-[#fef6e4] text-[#8a5300] border-[#f6dc9c]';
  return 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]';
};

const PRIORITY_BADGE = (priority: string): string => {
  if (priority === 'critical') return 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]';
  if (priority === 'high') return 'bg-[#fef6e4] text-[#8a5300] border-[#f6dc9c]';
  return 'bg-[#e6f5fa] text-[#005f80] border-[#b4dfee]';
};

const CATEGORY_LABELS: Record<ConversionRecommendationItem['category'], string> = {
  homepage_cta: 'Homepage CTA',
  service_page: 'Service Page',
  consultation: 'Consultation',
  contact_form: 'Contact Usability',
  trust_signals: 'Trust & Proof',
  lead_capture: 'Lead Capture',
  mobile_ux: 'Mobile UX',
};

const AREA_LABELS: Record<string, string> = {
  high_potential_service: 'High-Potential Service',
  lead_gen_content: 'Lead-Gen Content',
  weak_journey: 'Weak Journey',
  cta_improvement: 'CTA Improvement',
  followup_process: 'Lead & Follow-Up Hygiene',
  uk_surrey_opportunity: 'UK & Surrey Opportunity',
};

export const AdminConversionIntelligenceTab: React.FC<
  AdminConversionIntelligenceTabProps
> = ({
  data,
  busy,
  onQueueRecommendation,
  onOpenLeadsTab,
  onUpdateFollowUpStatus,
}) => {
  const [view, setView] = useState<ConversionSubView>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [pageTypeFilter, setPageTypeFilter] = useState<string>('all');
  const [expandedRoute, setExpandedRoute] = useState<string | null>(null);
  const [queuingId, setQueuingId] = useState<string | null>(null);
  const [updatingFollowUpId, setUpdatingFollowUpId] = useState<string | null>(null);

  const filteredAudits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.pageAudits.filter((item) => {
      if (pageTypeFilter !== 'all' && item.pageType !== pageTypeFilter) return false;
      if (!q) return true;
      return (
        item.routePath.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.frictionFlags.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [data.pageAudits, searchQuery, pageTypeFilter]);

  const avgHeuristic = useMemo(() => {
    if (!data.pageAudits.length) return 0;
    return Math.round(
      data.pageAudits.reduce((sum, a) => sum + a.overallConversionHeuristic, 0) /
        data.pageAudits.length
    );
  }, [data.pageAudits]);

  const handleQueue = async (rec: ConversionRecommendationItem) => {
    setQueuingId(rec.id);
    try {
      await onQueueRecommendation(rec);
    } finally {
      setQueuingId(null);
    }
  };

  const handleFollowUpStatus = async (
    leadId: string,
    followUpId: string,
    status: FollowUpStatus
  ) => {
    setUpdatingFollowUpId(followUpId);
    try {
      await onUpdateFollowUpStatus(leadId, followUpId, status);
    } finally {
      setUpdatingFollowUpId(null);
    }
  };

  const navItems: Array<{
    id: ConversionSubView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview & Audits', icon: Target, badge: data.pagesAudited },
    {
      id: 'recommendations',
      label: 'AI Recommendations',
      icon: Lightbulb,
      badge: data.recommendations.length,
    },
    {
      id: 'pipeline',
      label: 'Lead Pipeline',
      icon: Users,
      badge: data.leadPipeline.totalLeads,
    },
    { id: 'attribution', label: 'Source Attribution', icon: Compass },
    {
      id: 'followups',
      label: 'Follow-ups',
      icon: CalendarClock,
      badge: data.leadPipeline.overdueFollowUps || data.leadPipeline.outstandingFollowUps,
    },
    { id: 'analytics', label: 'Analytics & Growth', icon: LineChart },
  ];

  return (
    <div className="space-y-5">
      {/* Data Integrity Banner */}
      <div className="rounded-xl border border-[#b4dfee] bg-[#f2f9fc] p-4 text-xs text-[#00506b] flex items-start gap-3">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#007da8]" />
        <div className="space-y-1">
          <p className="font-semibold text-[#003e54]">
            Evidence-Only Conversion &amp; Lead Intelligence
          </p>
          <p className="leading-relaxed">{data.dataIntegrityNotice}</p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
        <div className="rounded-xl border border-[#dbe6ee] bg-white p-3.5">
          <div className="text-[11px] font-medium text-[#57626c]">Pages Audited</div>
          <div className="mt-1 text-2xl font-bold text-[#0e1e2a]">{data.pagesAudited}</div>
          <div className="text-[10px] text-[#74828f]">Canonical public routes</div>
        </div>
        <div className="rounded-xl border border-[#dbe6ee] bg-white p-3.5">
          <div className="text-[11px] font-medium text-[#57626c]">Avg. Structure Score</div>
          <div className="mt-1 text-2xl font-bold text-[#0e1e2a]">{avgHeuristic}/100</div>
          <div className="text-[10px] text-[#74828f]">Heuristic HTML check</div>
        </div>
        <div className="rounded-xl border border-[#dbe6ee] bg-white p-3.5">
          <div className="text-[11px] font-medium text-[#57626c]">Stored Leads</div>
          <div className="mt-1 text-2xl font-bold text-[#0e1e2a]">
            {data.leadPipeline.totalLeads}
          </div>
          <div className="text-[10px] text-[#74828f]">
            {data.leadPipeline.highPriorityCount} active high priority
          </div>
        </div>
        <div className="rounded-xl border border-[#dbe6ee] bg-white p-3.5">
          <div className="text-[11px] font-medium text-[#57626c]">Consultations</div>
          <div className="mt-1 text-2xl font-bold text-[#0e1e2a]">
            {data.leadPipeline.totalAppointments}
          </div>
          <div className="text-[10px] text-[#74828f]">
            {data.leadPipeline.convertedAppointments} converted to leads
          </div>
        </div>
        <div className="rounded-xl border border-[#dbe6ee] bg-white p-3.5">
          <div className="text-[11px] font-medium text-[#57626c]">Due Follow-ups</div>
          <div
            className={`mt-1 text-2xl font-bold ${
              data.leadPipeline.overdueFollowUps > 0 ? 'text-[#b91c1c]' : 'text-[#0e1e2a]'
            }`}
          >
            {data.leadPipeline.outstandingFollowUps}
          </div>
          <div className="text-[10px] text-[#74828f]">
            {data.leadPipeline.overdueFollowUps} overdue
          </div>
        </div>
        <div className="rounded-xl border border-[#dbe6ee] bg-white p-3.5">
          <div className="text-[11px] font-medium text-[#57626c]">AI Recommendations</div>
          <div className="mt-1 text-2xl font-bold text-[#0e1e2a]">
            {data.recommendations.length}
          </div>
          <div className="text-[10px] text-[#74828f]">Approval-gated changes</div>
        </div>
      </div>

      {/* Sub-view navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#dbe6ee] pb-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#007da8] bg-[#007da8] text-white'
                  : 'border-[#d3dfe7] bg-white text-[#2f414f] hover:border-[#007da8] hover:text-[#007da8]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    active ? 'bg-white/20 text-white' : 'bg-[#eef4f8] text-[#2f414f]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenLeadsTab}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[#007da8] bg-[#e6f5fa] px-3 py-1.5 text-xs font-semibold text-[#005f80] hover:bg-[#d5eef7] transition-colors"
        >
          <span>Manage Leads CRM</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* VIEW 1: Overview & 31-route Conversion Audit */}
      {view === 'overview' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="h-3.5 w-3.5 text-[#74828f] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter routes, titles, or friction flags..."
                className="w-full rounded-lg border border-[#cfdbe3] bg-white pl-9 pr-3 py-2 text-xs text-[#0e1e2a] focus:border-[#007da8] focus:outline-none"
              />
            </div>
            <select
              value={pageTypeFilter}
              onChange={(e) => setPageTypeFilter(e.target.value)}
              className="rounded-lg border border-[#cfdbe3] bg-white px-3 py-2 text-xs text-[#0e1e2a] focus:border-[#007da8] focus:outline-none"
            >
              <option value="all">All route types ({data.pageAudits.length})</option>
              <option value="home">Homepage</option>
              <option value="service">Service pages</option>
              <option value="hub">Hub pages</option>
              <option value="blog">Blog guides</option>
              <option value="booking">Consultation booking</option>
              <option value="contact">Contact page</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="rounded-xl border border-[#dbe6ee] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4f8fb] text-[#455664] border-b border-[#dbe6ee]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Route</th>
                  <th className="py-2.5 px-2 font-semibold">Type</th>
                  <th className="py-2.5 px-2 font-semibold">Overall</th>
                  <th className="py-2.5 px-2 font-semibold">CTA Vis.</th>
                  <th className="py-2.5 px-2 font-semibold">CTA Place.</th>
                  <th className="py-2.5 px-2 font-semibold">Consult.</th>
                  <th className="py-2.5 px-2 font-semibold">Trust</th>
                  <th className="py-2.5 px-2 font-semibold">Mobile</th>
                  <th className="py-2.5 px-2 font-semibold">Views</th>
                  <th className="py-2.5 px-3 font-semibold">Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2f6]">
                {filteredAudits.map((row) => {
                  const isOpen = expandedRoute === row.routePath;
                  return (
                    <React.Fragment key={row.routePath}>
                      <tr
                        onClick={() =>
                          setExpandedRoute(isOpen ? null : row.routePath)
                        }
                        className="cursor-pointer hover:bg-[#f8fbfd] transition-colors"
                      >
                        <td className="py-2.5 px-3 font-mono text-[11px] font-medium text-[#005f80]">
                          {row.routePath}
                        </td>
                        <td className="py-2.5 px-2 capitalize text-[#57626c]">
                          {row.pageType}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${SCORE_TONE(
                              row.overallConversionHeuristic
                            )}`}
                          >
                            {row.overallConversionHeuristic}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-[#2f414f]">
                          {row.ctaVisibility.score}
                        </td>
                        <td className="py-2.5 px-2 text-[#2f414f]">
                          {row.ctaPlacement.score}
                        </td>
                        <td className="py-2.5 px-2 text-[#2f414f]">
                          {row.consultationOpportunity.score}
                        </td>
                        <td className="py-2.5 px-2 text-[#2f414f]">
                          {row.trustSignals.score}
                        </td>
                        <td className="py-2.5 px-2 text-[#2f414f]">
                          {row.mobileConversionExperience.score}
                        </td>
                        <td className="py-2.5 px-2 text-[#2f414f]">
                          {row.verifiedPageViews}
                        </td>
                        <td className="py-2.5 px-3 text-[#57626c]">
                          {row.frictionFlags.length > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded border border-[#f6dc9c] bg-[#fef6e4] px-1.5 py-0.5 text-[10px] font-medium text-[#8a5300]">
                              <AlertTriangle className="h-3 w-3" />
                              {row.frictionFlags.length}
                            </span>
                          ) : (
                            <span className="text-[10px] text-[#0d653b] font-medium">
                              Clear
                            </span>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-[#f7fafc]">
                          <td colSpan={10} className="p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                              {[
                                { label: 'CTA Visibility', check: row.ctaVisibility },
                                { label: 'CTA Placement', check: row.ctaPlacement },
                                {
                                  label: 'Contact Accessibility',
                                  check: row.contactAccessibility,
                                },
                                {
                                  label: 'Consultation Opportunity',
                                  check: row.consultationOpportunity,
                                },
                                {
                                  label: 'Service Structure',
                                  check: row.serviceConversionStructure,
                                },
                                { label: 'Trust Signals', check: row.trustSignals },
                                {
                                  label: 'Contact Form Usability',
                                  check: row.contactFormUsability,
                                },
                                {
                                  label: 'Mobile Experience',
                                  check: row.mobileConversionExperience,
                                },
                              ].map(({ label, check }) => (
                                <div
                                  key={label}
                                  className="rounded-lg border border-[#dbe6ee] bg-white p-2.5 space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[11px] text-[#0e1e2a]">
                                      {label}
                                    </span>
                                    <span
                                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${SCORE_TONE(
                                        check.score
                                      )}`}
                                    >
                                      {check.score}/100
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#57626c] leading-snug">
                                    {check.evidence}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <p className="mt-3 text-[10px] text-[#6d7d8a] italic">
                              {row.disclaimer}
                            </p>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: AI Conversion Recommendations (Approval-Gated) */}
      {view === 'recommendations' && (
        <div className="space-y-3">
          <p className="text-xs text-[#57626c]">
            Queueing a recommendation sends it to the existing{' '}
            <strong className="text-[#0e1e2a]">Approvals &amp; Execution</strong> workflow.
            Public pages are never edited automatically.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {data.recommendations.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-[#dbe6ee] bg-white p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${PRIORITY_BADGE(
                          rec.priority
                        )}`}
                      >
                        {rec.priority}
                      </span>
                      <span className="rounded border border-[#dbe6ee] bg-[#f4f8fb] px-1.5 py-0.5 text-[10px] font-medium text-[#2f414f]">
                        {CATEGORY_LABELS[rec.category]}
                      </span>
                      <span className="font-mono text-[10px] text-[#005f80]">
                        {rec.targetRoute}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-[#0e1e2a]">
                      {rec.title}
                    </h4>
                  </div>
                </div>

                <div className="rounded-lg bg-[#f4f8fb] border border-[#e2eaf0] p-2.5 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#455664]">
                    Observed Evidence
                  </div>
                  <ul className="list-disc list-inside text-[11px] text-[#2f414f] space-y-0.5">
                    {rec.evidence.map((ev, i) => (
                      <li key={i}>{ev}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-[11px] text-[#2f414f] space-y-1">
                  <div>
                    <span className="font-semibold text-[#005f80]">
                      AI / Heuristic Interpretation:{' '}
                    </span>
                    {rec.aiInterpretation}
                  </div>
                  <div>
                    <span className="font-semibold text-[#0e1e2a]">
                      Recommended Change:{' '}
                    </span>
                    {rec.recommendedChange}
                  </div>
                </div>

                <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-[#edf2f6]">
                  {rec.alreadyInQueue ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0d653b]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Queued in Approvals ({rec.linkedProposalId || 'active'})
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || queuingId === rec.id}
                      onClick={() => handleQueue(rec)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#007da8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00698d] disabled:opacity-50 transition-colors"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {queuingId === rec.id
                        ? 'Queueing...'
                        : 'Queue for Human Approval'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 3: Lead Pipeline */}
      {view === 'pipeline' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#dbe6ee] bg-white p-4 space-y-3">
              <h4 className="text-sm font-semibold text-[#0e1e2a]">
                Actual Lead Status Distribution
              </h4>
              <div className="space-y-2.5">
                {data.analytics.statusDistribution.map((item) => {
                  const pct =
                    data.leadPipeline.totalLeads > 0
                      ? Math.round((item.count / data.leadPipeline.totalLeads) * 100)
                      : 0;
                  return (
                    <div key={item.status} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#2f414f]">
                          {item.label}
                        </span>
                        <span className="text-[#57626c]">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#eef4f8] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#007da8]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#dbe6ee] bg-white p-4 space-y-3">
              <h4 className="text-sm font-semibold text-[#0e1e2a]">
                Lead Priority Distribution
              </h4>
              <div className="space-y-2.5">
                {data.analytics.priorityDistribution.map((item) => {
                  const pct =
                    data.leadPipeline.totalLeads > 0
                      ? Math.round((item.count / data.leadPipeline.totalLeads) * 100)
                      : 0;
                  const barClass =
                    item.priority === 'high'
                      ? 'bg-[#dc2626]'
                      : item.priority === 'medium'
                        ? 'bg-[#d97706]'
                        : 'bg-[#64748b]';
                  return (
                    <div key={item.priority} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#2f414f]">
                          {item.label}
                        </span>
                        <span className="text-[#57626c]">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#eef4f8] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-[#edf2f6] flex items-center justify-between text-xs text-[#57626c]">
                <span>
                  Appointments: {data.leadPipeline.totalAppointments} total /{' '}
                  {data.leadPipeline.convertedAppointments} converted
                </span>
                <button
                  type="button"
                  onClick={onOpenLeadsTab}
                  className="font-semibold text-[#007da8] hover:underline"
                >
                  Open full Leads CRM
                </button>
              </div>
            </div>
          </div>

          {data.leadPipeline.totalLeads === 0 && (
            <div className="rounded-xl border border-dashed border-[#cfdbe3] bg-[#f8fbfd] p-6 text-center text-xs text-[#57626c]">
              No lead records are currently stored in the local workspace. Zero fabricated leads are displayed.
            </div>
          )}
        </div>
      )}

      {/* VIEW 4: Source Attribution */}
      {view === 'attribution' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#dbe6ee] bg-white p-4 space-y-3">
            <h4 className="text-sm font-semibold text-[#0e1e2a]">
              Lead Source Breakdown (Verified Only)
            </h4>
            <p className="text-[11px] text-[#57626c]">
              Leads without recorded attribution remain strictly{' '}
              <strong className="text-[#0e1e2a]">Unknown (Not Recorded)</strong> — WPCarePoint never guesses source channels.
            </p>
            <div className="space-y-2">
              {data.analytics.sourceBreakdown.map((item) => (
                <div
                  key={item.sourceCategory}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#e6eef3] bg-[#fafcfd] px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#0e1e2a]">{item.label}</div>
                    <div className="text-[10px] text-[#6d7d8a]">
                      {item.verified ? 'Recorded source category' : 'Missing attribution'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#0e1e2a]">{item.count}</div>
                    <div className="text-[10px] text-[#6d7d8a]">
                      {item.percentage}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#dbe6ee] bg-white p-4 space-y-3">
            <h4 className="text-sm font-semibold text-[#0e1e2a]">
              Landing Pages Generating Enquiries
            </h4>
            {data.analytics.landingPagesGeneratingEnquiries.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#cfdbe3] bg-[#f8fbfd] p-5 text-center text-xs text-[#57626c]">
                No landing page URLs have been recorded on stored leads yet.
              </div>
            ) : (
              <div className="space-y-2">
                {data.analytics.landingPagesGeneratingEnquiries.map((lp) => (
                  <div
                    key={lp.routePath}
                    className="flex items-center justify-between rounded-lg border border-[#e6eef3] px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-[#005f80]">{lp.routePath}</span>
                    <span className="font-semibold text-[#0e1e2a]">
                      {lp.count} lead{lp.count === 1 ? '' : 's'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 5: Follow-ups */}
      {view === 'followups' && (
        <div className="space-y-3">
          <p className="text-xs text-[#57626c]">
            Manual follow-up queue only — WPCarePoint never sends automated emails or WhatsApp messages.
          </p>
          {data.upcomingFollowUps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#cfdbe3] bg-[#f8fbfd] p-6 text-center text-xs text-[#57626c]">
              No scheduled lead follow-ups right now.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.upcomingFollowUps.map((item, idx) => (
                <div
                  key={`${item.leadId}-${item.followUpId || idx}`}
                  className={`rounded-xl border p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.isOverdue ? 'border-[#fecaca] bg-[#fefafa]' : 'border-[#dbe6ee]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#0e1e2a]">
                        {item.clientName}
                      </span>
                      {item.company && (
                        <span className="text-xs text-[#57626c]">· {item.company}</span>
                      )}
                      {item.isOverdue && (
                        <span className="rounded border border-[#fecaca] bg-[#fef2f2] px-1.5 py-0.5 text-[10px] font-semibold text-[#b91c1c]">
                          Overdue
                        </span>
                      )}
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${PRIORITY_BADGE(
                          item.priority
                        )}`}
                      >
                        {item.priority}
                      </span>
                    </div>
                    <p className="text-xs text-[#2f414f]">{item.summary}</p>
                    <p className="text-[11px] text-[#6d7d8a]">
                      Due: <strong className="text-[#0e1e2a]">{item.scheduledDate}</strong>
                      {item.channel ? ` · Channel: ${item.channel}` : ''} · Service:{' '}
                      {item.serviceInterest || 'Not specified'}
                    </p>
                  </div>
                  {item.followUpId && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy || updatingFollowUpId === item.followUpId}
                        onClick={() =>
                          handleFollowUpStatus(item.leadId, item.followUpId!, 'completed')
                        }
                        className="rounded-lg border border-[#b3e4cc] bg-[#e7f7ef] px-2.5 py-1 text-[11px] font-semibold text-[#0d653b] hover:bg-[#d5f0e2] disabled:opacity-50"
                      >
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        disabled={busy || updatingFollowUpId === item.followUpId}
                        onClick={() =>
                          handleFollowUpStatus(item.leadId, item.followUpId!, 'missed')
                        }
                        className="rounded-lg border border-[#f6dc9c] bg-[#fef6e4] px-2.5 py-1 text-[11px] font-semibold text-[#8a5300] hover:bg-[#fdecc6] disabled:opacity-50"
                      >
                        Missed
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 6: Analytics & AI Growth Recommendations */}
      {view === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#b3e4cc] bg-[#f1fbf5] p-3.5 text-xs text-[#0b5130]">
              <div className="font-semibold mb-1">Actual Stored Measurements</div>
              <p>{data.analytics.actualMeasurementsNote}</p>
            </div>
            <div className="rounded-xl border border-[#f6dc9c] bg-[#fffaf0] p-3.5 text-xs text-[#704400]">
              <div className="font-semibold mb-1">AI / Heuristic Opportunities</div>
              <p>{data.analytics.estimatedOpportunitiesNote}</p>
            </div>
          </div>

          {/* Monthly Trend */}
          <div className="rounded-xl border border-[#dbe6ee] bg-white p-4 space-y-3">
            <h4 className="text-sm font-semibold text-[#0e1e2a] flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#007da8]" />
              Historical Monthly Enquiries vs Consultations
            </h4>
            {data.analytics.monthlyTrends.length === 0 ? (
              <p className="text-xs text-[#57626c]">
                No dated leads or consultation bookings are stored yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#f4f8fb] text-[#455664]">
                    <tr>
                      <th className="py-2 px-3">Month</th>
                      <th className="py-2 px-3">Lead Enquiries</th>
                      <th className="py-2 px-3">Consultation Bookings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2f6]">
                    {data.analytics.monthlyTrends.map((m) => (
                      <tr key={m.monthKey}>
                        <td className="py-2 px-3 font-mono text-[#0e1e2a]">
                          {m.monthKey}
                        </td>
                        <td className="py-2 px-3 font-semibold text-[#005f80]">
                          {m.enquiries}
                        </td>
                        <td className="py-2 px-3 font-semibold text-[#0d653b]">
                          {m.consultations}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Growth Recommendations */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#0e1e2a] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#007da8]" />
              AI Growth Recommendations
            </h4>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {data.growthRecommendations.map((gr) => (
                <div
                  key={gr.id}
                  className="rounded-xl border border-[#dbe6ee] bg-white p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${PRIORITY_BADGE(
                        gr.priority
                      )}`}
                    >
                      {gr.priority}
                    </span>
                    <span className="rounded border border-[#dbe6ee] bg-[#f4f8fb] px-1.5 py-0.5 text-[10px] font-medium text-[#2f414f]">
                      {AREA_LABELS[gr.area] || gr.area}
                    </span>
                    {gr.targetRoute && (
                      <span className="font-mono text-[10px] text-[#005f80]">
                        {gr.targetRoute}
                      </span>
                    )}
                  </div>
                  <h5 className="text-sm font-semibold text-[#0e1e2a]">
                    {gr.title}
                  </h5>
                  <div className="rounded-lg bg-[#f4f8fb] border border-[#e2eaf0] p-2.5">
                    <div className="text-[10px] font-semibold uppercase text-[#455664] mb-1">
                      Evidence
                    </div>
                    <ul className="list-disc list-inside text-[11px] text-[#2f414f] space-y-0.5">
                      {gr.evidence.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-[11px] text-[#2f414f]">
                    <strong className="text-[#005f80]">Interpretation: </strong>
                    {gr.aiInterpretation}
                  </p>
                  <p className="text-[11px] text-[#2f414f]">
                    <strong className="text-[#0e1e2a]">Next Step: </strong>
                    {gr.suggestedAction}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Lead Activity */}
          <div className="rounded-xl border border-[#dbe6ee] bg-white p-4 space-y-3">
            <h4 className="text-sm font-semibold text-[#0e1e2a] flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#007da8]" />
              Recent Lead Activity Timeline
            </h4>
            {data.recentLeadActivity.length === 0 ? (
              <p className="text-xs text-[#57626c]">
                No lead activity events recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[#edf2f6]">
                {data.recentLeadActivity.slice(0, 15).map((ev, i) => (
                  <div
                    key={`${ev.leadId}-${ev.timestampIso}-${i}`}
                    className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#0e1e2a]">
                        {ev.clientName}
                      </span>{' '}
                      <span className="text-[#2f414f]">{ev.summary}</span>
                    </div>
                    <div className="text-[10px] text-[#6d7d8a] shrink-0">
                      {ev.actor} · {ev.timestampIso.slice(0, 16).replace('T', ' ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
