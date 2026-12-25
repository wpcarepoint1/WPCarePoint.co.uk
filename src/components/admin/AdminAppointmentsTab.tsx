import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Loader2,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { DEFAULT_BOOKING_SCHEDULE } from '../../data/bookingPageData';
import {
  APPOINTMENT_STATUS_META,
  APPOINTMENT_STATUSES,
  BLUEPRINT_LIMITS,
  LEAD_SOURCE_LABELS,
  type AppointmentDoc,
  type AppointmentSlotDoc,
  type AppointmentStatus,
  type BookingScheduleDoc,
  type LeadSourceCategory,
} from '../../lib/adminTypes';
import { formatUkShortDate, getUkTodayIso } from '../../lib/bookingService';

interface AdminAppointmentsTabProps {
  items: AppointmentDoc[];
  blockedSlots: AppointmentSlotDoc[];
  schedule: BookingScheduleDoc | null;
  onUpdateStatus: (
    appointment: AppointmentDoc,
    nextStatus: AppointmentStatus,
    adminNotes?: string
  ) => Promise<void>;
  onReschedule: (
    appointment: AppointmentDoc,
    newDate: string,
    newTime: string
  ) => Promise<void>;
  onDelete: (appointment: AppointmentDoc) => Promise<void>;
  onConvertToLead: (appointment: AppointmentDoc) => Promise<void>;
  onSaveSchedule: (
    input: Omit<BookingScheduleDoc, 'timezone' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onToggleSlotBlock: (
    dateIso: string,
    timeHHMM: string,
    currentlyBlocked: boolean
  ) => Promise<void>;
}

const WEEKDAYS: Array<{ id: number; label: string }> = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 7, label: 'Sun' },
];

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

function escapeCsvCell(raw: string | number | undefined | null): string {
  const value = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function AdminAppointmentsTab({
  items,
  blockedSlots,
  schedule,
  onUpdateStatus,
  onReschedule,
  onDelete,
  onConvertToLead,
  onSaveSchedule,
  onToggleSlotBlock,
}: AdminAppointmentsTabProps) {
  const effectiveSchedule = useMemo<BookingScheduleDoc>(
    () =>
      schedule ?? {
        ...DEFAULT_BOOKING_SCHEDULE,
        updatedAt: '',
        updatedBy: 'default',
      },
    [schedule]
  );

  const [subView, setSubView] = useState<'ledger' | 'schedule'>('ledger');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [inspecting, setInspecting] = useState<AppointmentDoc | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<AppointmentStatus>('confirmed');

  const [rescheduling, setRescheduling] = useState<AppointmentDoc | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');

  // Schedule state
  const [schedEnabled, setSchedEnabled] = useState(effectiveSchedule.enabled);
  const [schedDays, setSchedDays] = useState<number[]>(effectiveSchedule.workingDays);
  const [schedSlots, setSchedSlots] = useState<string[]>(effectiveSchedule.timeSlots);
  const [newTimeInput, setNewTimeInput] = useState('17:00');
  const [schedBlockedDates, setSchedBlockedDates] = useState<string[]>(
    effectiveSchedule.blockedDates
  );
  const [newBlockedDateInput, setNewBlockedDateInput] = useState('');
  const [leadDaysAhead, setLeadDaysAhead] = useState(effectiveSchedule.leadDaysAhead);
  const [noticeText, setNoticeText] = useState(effectiveSchedule.noticeText);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [blockSlotDate, setBlockSlotDate] = useState(getUkTodayIso());
  const [blockSlotTime, setBlockSlotTime] = useState(
    effectiveSchedule.timeSlots[0] || '09:30'
  );
  const [togglingBlock, setTogglingBlock] = useState(false);

  const ukToday = getUkTodayIso();

  const upcomingCount = useMemo(
    () =>
      items.filter(
        (a) =>
          (a.status === 'confirmed' || a.status === 'rescheduled') &&
          a.date >= ukToday
      ).length,
    [items, ukToday]
  );

  const conversionSummary = useMemo(() => {
    const sourceCounts = new Map<LeadSourceCategory, number>();
    const serviceCounts = new Map<string, number>();
    let convertedCount = 0;

    for (const appt of items) {
      if (appt.convertedLeadId) convertedCount += 1;
      const cat: LeadSourceCategory = appt.attribution?.sourceCategory || 'unknown';
      sourceCounts.set(cat, (sourceCounts.get(cat) || 0) + 1);
      const service = (appt.serviceInterest || 'Unspecified').trim();
      serviceCounts.set(service, (serviceCounts.get(service) || 0) + 1);
    }

    const sources = Array.from(sourceCounts.entries())
      .map(([category, count]) => ({
        category,
        label: LEAD_SOURCE_LABELS[category] || LEAD_SOURCE_LABELS.unknown,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const services = Array.from(serviceCounts.entries())
      .map(([service, count]) => ({ service, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    return {
      total: items.length,
      convertedCount,
      sources,
      services,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((a) => {
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (!q) return true;
        return (
          a.bookingRef.toLowerCase().includes(q) ||
          a.clientName.toLowerCase().includes(q) ||
          a.clientEmail.toLowerCase().includes(q) ||
          (a.company || '').toLowerCase().includes(q) ||
          a.serviceInterest.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => `${b.date}_${b.time}`.localeCompare(`${a.date}_${a.time}`));
  }, [items, search, statusFilter]);

  const handleOpenInspect = (appt: AppointmentDoc) => {
    setInspecting(appt);
    setNotesDraft(appt.adminNotes || '');
    setStatusDraft(appt.status);
    setActionError(null);
  };

  const handleSaveInspect = async (e: FormEvent) => {
    e.preventDefault();
    if (!inspecting) return;
    setBusyId(inspecting.id);
    setActionError(null);
    try {
      await onUpdateStatus(inspecting, statusDraft, notesDraft);
      setInspecting(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save appointment details.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenReschedule = (appt: AppointmentDoc) => {
    setRescheduling(appt);
    setReschedDate(appt.date);
    setReschedTime(appt.time);
    setActionError(null);
  };

  const handleSaveReschedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!rescheduling) return;
    setBusyId(rescheduling.id);
    setActionError(null);
    try {
      await onReschedule(rescheduling, reschedDate, reschedTime);
      setRescheduling(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to reschedule appointment.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Booking Ref',
      'Date (UK)',
      'Time (UK)',
      'Duration (min)',
      'Status',
      'Client Name',
      'Client Email',
      'Company',
      'Website URL',
      'Consultation Type',
      'Format',
      'Service Interest',
      'Client Notes',
      'Admin Notes',
      'Converted Lead ID',
      'Lead Source',
      'Landing Page',
      'Referrer Host',
      'UTM Source',
      'UTM Medium',
      'UTM Campaign',
    ];
    const rows = filtered.map((a) =>
      [
        escapeCsvCell(a.bookingRef),
        escapeCsvCell(a.date),
        escapeCsvCell(a.time),
        escapeCsvCell(a.durationMinutes),
        escapeCsvCell(a.status),
        escapeCsvCell(a.clientName),
        escapeCsvCell(a.clientEmail),
        escapeCsvCell(a.company),
        escapeCsvCell(a.websiteUrl),
        escapeCsvCell(a.consultationType),
        escapeCsvCell(a.meetingChannel),
        escapeCsvCell(a.serviceInterest),
        escapeCsvCell(a.notes),
        escapeCsvCell(a.adminNotes),
        escapeCsvCell(a.convertedLeadId),
        escapeCsvCell(
          a.attribution?.sourceCategory
            ? LEAD_SOURCE_LABELS[a.attribution.sourceCategory] || a.attribution.sourceCategory
            : LEAD_SOURCE_LABELS.unknown
        ),
        escapeCsvCell(a.attribution?.landingPage),
        escapeCsvCell(a.attribution?.referrer),
        escapeCsvCell(a.attribution?.utmSource),
        escapeCsvCell(a.attribution?.utmMedium),
        escapeCsvCell(a.attribution?.utmCampaign),
      ].join(',')
    );
    const csv = [headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wpcarepoint-appointments-${ukToday}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSaveSchedule = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSchedule(true);
    setActionError(null);
    try {
      await onSaveSchedule({
        enabled: schedEnabled,
        workingDays: schedDays,
        timeSlots: schedSlots,
        blockedDates: schedBlockedDates,
        leadDaysAhead,
        noticeText,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save booking schedule.'
      );
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleAddSlotTime = () => {
    const trimmed = newTimeInput.trim();
    if (!/^\d{2}:\d{2}$/.test(trimmed)) {
      setActionError('Enter time in 24-hour HH:MM format (e.g. 16:30).');
      return;
    }
    if (schedSlots.includes(trimmed)) return;
    if (schedSlots.length >= BLUEPRINT_LIMITS.bookingSchedule.maxTimeSlots) {
      setActionError(`Maximum ${BLUEPRINT_LIMITS.bookingSchedule.maxTimeSlots} daily time slots.`);
      return;
    }
    setActionError(null);
    setSchedSlots((prev) => [...prev, trimmed].sort());
  };

  const handleAddBlockedDate = () => {
    const trimmed = newBlockedDateInput.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      setActionError('Select a valid date to block.');
      return;
    }
    if (schedBlockedDates.includes(trimmed)) return;
    setActionError(null);
    setSchedBlockedDates((prev) => [...prev, trimmed].sort());
    setNewBlockedDateInput('');
  };

  const selectedBlockSlotKey = `${blockSlotDate}_${blockSlotTime.replace(':', '')}`;
  const isSelectedSlotBlocked = blockedSlots.some(
    (s) => s.slotKey === selectedBlockSlotKey
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-View Switch */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
            UK Consultation Calendar · Europe/London
          </p>
          <h2 className="text-xl font-semibold text-[#003b4f] mt-1">
            Appointments &amp; Availability
          </h2>
          <p className="text-xs text-[#57626c] mt-1 tabular-nums">
            {items.length} total bookings · {upcomingCount} upcoming active ·{' '}
            {blockedSlots.length} manual slot blocks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-1">
            <button
              type="button"
              onClick={() => setSubView('ledger')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                subView === 'ledger'
                  ? 'bg-[#003b4f] text-white'
                  : 'text-[#003b4f] hover:bg-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bookings ({items.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('schedule')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                subView === 'schedule'
                  ? 'bg-[#003b4f] text-white'
                  : 'text-[#003b4f] hover:bg-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Availability &amp; Blocks</span>
            </button>
          </div>

          <a
            href="/book-appointment/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3.5 py-2 text-xs font-semibold text-[#003b4f] transition-colors"
          >
            <span>Public Booking Page</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          {subView === 'ledger' && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3.5 py-2 text-xs font-semibold text-[#003b4f] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{actionError}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {subView === 'ledger' ? (
        <div className="space-y-4">
          {/* Factual Source & Conversion Summary */}
          <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                Booking Conversion Summary
              </p>
              <p className="text-lg font-semibold text-[#003b4f] tabular-nums">
                {conversionSummary.total} booked · {conversionSummary.convertedCount} converted to leads
              </p>
              <p className="text-xs text-[#57626c]">
                Live counts from recorded bookings only. Unrecorded sources remain labelled Unknown.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#57626c]">
                Traffic Sources
              </p>
              {conversionSummary.sources.length === 0 ? (
                <p className="text-xs text-[#57626c]">No bookings recorded yet.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {conversionSummary.sources.slice(0, 4).map((src) => (
                    <li
                      key={src.category}
                      className="flex items-center justify-between gap-2 text-[#003b4f]"
                    >
                      <span className="truncate">{src.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-[#00749c]">
                        {src.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#57626c]">
                Top Service Interests
              </p>
              {conversionSummary.services.length === 0 ? (
                <p className="text-xs text-[#57626c]">No service interest data yet.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {conversionSummary.services.map((svc) => (
                    <li
                      key={svc.service}
                      className="flex items-center justify-between gap-2 text-[#003b4f]"
                    >
                      <span className="truncate">{svc.service}</span>
                      <span className="font-mono font-semibold tabular-nums text-[#00749c]">
                        {svc.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-[#dde6eb] bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-[#003b4f] border-[#003b4f] text-white'
                    : 'bg-[#f7f9fa] border-[#dde6eb] text-[#003b4f] hover:border-[#00749c]'
                }`}
              >
                All ({items.length})
              </button>
              {APPOINTMENT_STATUSES.map((st) => {
                const count = items.filter((a) => a.status === st).length;
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#00749c] border-[#00749c] text-white'
                        : 'bg-[#f7f9fa] border-[#dde6eb] text-[#003b4f] hover:border-[#00749c]'
                    }`}
                  >
                    {APPOINTMENT_STATUS_META[st].label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="h-4 w-4 text-[#57626c] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ref, client, email..."
                aria-label="Search appointments"
                className="w-full rounded-xl border border-[#ccd9e0] bg-[#f7f9fa] pl-9 pr-3.5 py-2 text-xs text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center space-y-2">
              <CalendarClock
                className="h-8 w-8 text-[#00749c] mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#003b4f]">
                No appointments match this filter yet.
              </p>
              <p className="text-xs text-[#57626c]">
                Bookings submitted via /book-appointment/ appear here automatically in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((appt) => {
                const statusMeta = APPOINTMENT_STATUS_META[appt.status];
                const isBusy = busyId === appt.id;
                return (
                  <div
                    key={appt.id}
                    className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#003b4f] bg-[#f2f7f9] border border-[#dde6eb] rounded-md px-2 py-0.5 tabular-nums">
                            {appt.bookingRef}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="text-xs font-mono font-semibold text-[#00749c] tabular-nums">
                            {formatUkShortDate(appt.date)} · {appt.time} UK ({appt.durationMinutes}m)
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-[#003b4f]">
                          {appt.clientName}
                          {appt.company ? ` · ${appt.company}` : ''}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57626c]">
                          <a
                            href={`mailto:${appt.clientEmail}`}
                            className="inline-flex items-center gap-1 text-[#00749c] hover:underline"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{appt.clientEmail}</span>
                          </a>
                          <span>{appt.consultationType}</span>
                          <span>{appt.meetingChannel}</span>
                          <span>{appt.serviceInterest}</span>
                        </div>

                        {appt.websiteUrl && (
                          <p className="text-xs text-[#57626c]">
                            Site:{' '}
                            <a
                              href={appt.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#00749c] hover:underline font-mono"
                            >
                              {appt.websiteUrl}
                            </a>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Change status for ${appt.bookingRef}`}
                          disabled={isBusy}
                          value={appt.status}
                          onChange={(e) => {
                            const next = e.target.value as AppointmentStatus;
                            setBusyId(appt.id);
                            setActionError(null);
                            void onUpdateStatus(appt, next)
                              .catch((err) =>
                                setActionError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Status update failed.'
                                )
                              )
                              .finally(() => setBusyId(null));
                          }}
                          className="min-h-[36px] rounded-lg border border-[#ccd9e0] bg-[#f7f9fa] px-2.5 py-1.5 text-xs font-semibold text-[#003b4f] focus:border-[#00749c] focus:outline-none"
                        >
                          {APPOINTMENT_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {APPOINTMENT_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleOpenInspect(appt)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-2.5 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                          <span>Details &amp; Notes</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenReschedule(appt)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-2.5 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                          <span>Reschedule</span>
                        </button>

                        {appt.convertedLeadId ? (
                          <span className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#b3e4cc] bg-[#e7f7ef] px-2.5 py-1.5 text-xs font-semibold text-[#0d653b]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>In Leads CRM</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setBusyId(appt.id);
                              setActionError(null);
                              void onConvertToLead(appt)
                                .catch((err) =>
                                  setActionError(
                                    err instanceof Error
                                      ? err.message
                                      : 'Could not copy booking to Leads CRM.'
                                  )
                                )
                                .finally(() => setBusyId(null));
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#ccd9e0] bg-white hover:border-[#00749c] px-2.5 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer disabled:opacity-50"
                          >
                            <UserPlus className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                            <span>Convert to Lead</span>
                          </button>
                        )}

                        {confirmDeleteId === appt.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setBusyId(appt.id);
                                void onDelete(appt)
                                  .then(() => setConfirmDeleteId(null))
                                  .catch((err) =>
                                    setActionError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Delete failed.'
                                    )
                                  )
                                  .finally(() => setBusyId(null));
                              }}
                              className="min-h-[36px] rounded-lg bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 text-xs font-semibold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] rounded-lg border border-[#ccd9e0] px-2 py-1 text-xs text-[#57626c] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(appt.id)}
                            aria-label={`Delete appointment ${appt.bookingRef}`}
                            className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[#e2e9ee] text-[#57626c] hover:text-red-700 hover:border-red-200 px-2.5 py-1.5 text-xs cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {(appt.notes || appt.adminNotes) && (
                      <div className="pt-3 border-t border-[#e9eff2] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {appt.notes && (
                          <div className="rounded-xl bg-[#f7f9fa] p-3">
                            <p className="font-mono uppercase text-[10px] text-[#57626c] mb-1">
                              Client Brief Notes
                            </p>
                            <p className="text-[#2e2e2e] whitespace-pre-wrap">
                              {appt.notes}
                            </p>
                          </div>
                        )}
                        {appt.adminNotes && (
                          <div className="rounded-xl bg-[#eef8fc] p-3">
                            <p className="font-mono uppercase text-[10px] text-[#00749c] mb-1">
                              Internal Engineering Notes
                            </p>
                            <p className="text-[#003b4f] whitespace-pre-wrap">
                              {appt.adminNotes}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Schedule Configuration Form */}
          <form
            onSubmit={handleSaveSchedule}
            className="lg:col-span-7 rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-5"
          >
            <div>
              <h3 className="text-base font-semibold text-[#003b4f]">
                Weekly UK Availability Schedule
              </h3>
              <p className="text-xs text-[#57626c] mt-1">
                Controls open days, start times, booking horizon, and closed dates on /book-appointment/.
              </p>
            </div>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[#003b4f]">
                  Accept New Online Appointments
                </p>
                <p className="text-xs text-[#57626c]">
                  Disable temporarily when on holiday or fully booked.
                </p>
              </div>
              <input
                type="checkbox"
                checked={schedEnabled}
                onChange={(e) => setSchedEnabled(e.target.checked)}
                className="h-5 w-5 rounded border-[#b9ccd6] text-[#00749c]"
              />
            </label>

            <div>
              <p className="text-xs font-semibold text-[#003b4f] mb-2">
                Working Days (UK)
              </p>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const active = schedDays.includes(day.id);
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() =>
                        setSchedDays((prev) =>
                          prev.includes(day.id)
                            ? prev.filter((d) => d !== day.id)
                            : [...prev, day.id].sort((a, b) => a - b)
                        )
                      }
                      className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-[#003b4f] border-[#003b4f] text-white'
                          : 'bg-[#f7f9fa] border-[#dde6eb] text-[#003b4f]'
                      }`}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#003b4f] mb-2">
                Daily UK Start Times (Europe/London)
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                {schedSlots.map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3 py-1.5 text-xs font-mono font-semibold text-[#003b4f] tabular-nums"
                  >
                    <Clock className="h-3 w-3 text-[#00749c]" aria-hidden="true" />
                    <span>{slot}</span>
                    <button
                      type="button"
                      aria-label={`Remove slot ${slot}`}
                      onClick={() =>
                        setSchedSlots((prev) => prev.filter((t) => t !== slot))
                      }
                      className="text-[#57626c] hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={newTimeInput}
                  onChange={(e) => setNewTimeInput(e.target.value)}
                  className="rounded-xl border border-[#ccd9e0] bg-white px-3 py-2 text-xs font-mono text-[#003b4f]"
                />
                <button
                  type="button"
                  onClick={handleAddSlotTime}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 py-2 text-xs font-semibold text-[#003b4f] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Start Time</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="sched-lead-days"
                  className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                >
                  Advance Booking Horizon (Days)
                </label>
                <input
                  id="sched-lead-days"
                  type="number"
                  min={1}
                  max={90}
                  value={leadDaysAhead}
                  onChange={(e) => setLeadDaysAhead(Number(e.target.value) || 30)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor="sched-blocked-date-add"
                  className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                >
                  Close Full Date (Bank Holidays / Leave)
                </label>
                <div className="flex gap-2">
                  <input
                    id="sched-blocked-date-add"
                    type="date"
                    value={newBlockedDateInput}
                    onChange={(e) => setNewBlockedDateInput(e.target.value)}
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={handleAddBlockedDate}
                    className="shrink-0 rounded-xl border border-[#ccd9e0] bg-white hover:border-[#00749c] px-3 py-2 text-xs font-semibold text-[#003b4f] cursor-pointer"
                  >
                    Block
                  </button>
                </div>
              </div>
            </div>

            {schedBlockedDates.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {schedBlockedDates.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#f6dc9c] bg-[#fef6e4] px-3 py-1 text-xs font-mono text-[#8a5300] tabular-nums"
                  >
                    <span>{d}</span>
                    <button
                      type="button"
                      aria-label={`Remove blocked date ${d}`}
                      onClick={() =>
                        setSchedBlockedDates((prev) => prev.filter((item) => item !== d))
                      }
                      className="hover:text-red-700 cursor-pointer"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div>
              <label
                htmlFor="sched-notice"
                className="block text-xs font-semibold text-[#003b4f] mb-1.5"
              >
                Schedule Footer Notice
              </label>
              <input
                id="sched-notice"
                type="text"
                maxLength={BLUEPRINT_LIMITS.bookingSchedule.noticeText}
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <button
              type="submit"
              disabled={savingSchedule}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingSchedule && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>Save UK Availability Settings</span>
            </button>
          </form>

          {/* Individual Time Slot Block Tool */}
          <div className="lg:col-span-5 rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-[#003b4f]">
                Block Individual Time Slot
              </h3>
              <p className="text-xs text-[#57626c] mt-1">
                Lock a single UK hour slot without closing the entire day.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="manual-block-date"
                  className="block text-xs font-semibold text-[#003b4f] mb-1"
                >
                  Date
                </label>
                <input
                  id="manual-block-date"
                  type="date"
                  value={blockSlotDate}
                  onChange={(e) => setBlockSlotDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="manual-block-time"
                  className="block text-xs font-semibold text-[#003b4f] mb-1"
                >
                  Start Time (UK)
                </label>
                <select
                  id="manual-block-time"
                  value={blockSlotTime}
                  onChange={(e) => setBlockSlotTime(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {schedSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot} UK
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={togglingBlock || !blockSlotDate || !blockSlotTime}
                onClick={() => {
                  setTogglingBlock(true);
                  setActionError(null);
                  void onToggleSlotBlock(
                    blockSlotDate,
                    blockSlotTime,
                    isSelectedSlotBlocked
                  )
                    .catch((err) =>
                      setActionError(
                        err instanceof Error ? err.message : 'Unable to update slot block.'
                      )
                    )
                    .finally(() => setTogglingBlock(false));
                }}
                className="w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#003b4f] bg-[#f7f9fa] hover:bg-[#003b4f] hover:text-white text-[#003b4f] px-4 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isSelectedSlotBlocked
                    ? `Unblock ${blockSlotDate} · ${blockSlotTime}`
                    : `Block ${blockSlotDate} · ${blockSlotTime}`}
                </span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#e9eff2] space-y-2">
              <p className="text-xs font-mono uppercase tracking-wider text-[#57626c]">
                Active Manual Slot Blocks ({blockedSlots.length})
              </p>
              {blockedSlots.length === 0 ? (
                <p className="text-xs text-[#57626c]">
                  No individual slots are currently blocked.
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-60 overflow-y-auto">
                  {blockedSlots.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#e9eff2] bg-[#f7f9fa] px-3 py-2 text-xs font-mono tabular-nums"
                    >
                      <span className="text-[#003b4f]">
                        {slot.date} · {slot.time} UK
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void onToggleSlotBlock(slot.date, slot.time, true).catch(
                            (err) =>
                              setActionError(
                                err instanceof Error
                                  ? err.message
                                  : 'Unblock failed.'
                              )
                          )
                        }
                        className="font-sans font-semibold text-[#00749c] hover:underline cursor-pointer"
                      >
                        Unblock
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Inspect / Edit Notes Modal */}
      {inspecting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-appt-heading"
          className="fixed inset-0 z-[90] bg-[#002837]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveInspect}
            className="w-full max-w-lg rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="inspect-appt-heading" className="text-lg font-semibold text-[#003b4f]">
                {inspecting.bookingRef} · {inspecting.clientName}
              </h3>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label="Close appointment modal"
                className="p-1.5 rounded-lg text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl bg-[#f7f9fa] border border-[#e9eff2] p-3.5 text-xs space-y-1">
              <p className="font-semibold text-[#003b4f] tabular-nums">
                {formatUkShortDate(inspecting.date)} · {inspecting.time} UK (
                {inspecting.durationMinutes} min)
              </p>
              <p className="text-[#57626c]">
                {inspecting.consultationType} · {inspecting.meetingChannel}
              </p>
              <p className="text-[#57626c]">
                {inspecting.clientEmail}
                {inspecting.websiteUrl ? ` · ${inspecting.websiteUrl}` : ''}
              </p>
              <div className="pt-2 mt-2 border-t border-[#e9eff2] space-y-0.5 text-[#57626c]">
                <p>
                  <span className="font-semibold text-[#003b4f]">Source:</span>{' '}
                  {inspecting.attribution?.sourceCategory
                    ? LEAD_SOURCE_LABELS[inspecting.attribution.sourceCategory] ||
                      inspecting.attribution.sourceCategory
                    : LEAD_SOURCE_LABELS.unknown}
                </p>
                {inspecting.attribution?.landingPage && (
                  <p>
                    <span className="font-semibold text-[#003b4f]">Landing page:</span>{' '}
                    {inspecting.attribution.landingPage}
                  </p>
                )}
                {inspecting.attribution?.referrer && (
                  <p>
                    <span className="font-semibold text-[#003b4f]">Referrer:</span>{' '}
                    {inspecting.attribution.referrer}
                  </p>
                )}
                {(inspecting.attribution?.utmSource ||
                  inspecting.attribution?.utmMedium ||
                  inspecting.attribution?.utmCampaign) && (
                  <p>
                    <span className="font-semibold text-[#003b4f]">Campaign:</span>{' '}
                    {[
                      inspecting.attribution.utmSource,
                      inspecting.attribution.utmMedium,
                      inspecting.attribution.utmCampaign,
                    ]
                      .filter(Boolean)
                      .join(' / ')}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="inspect-appt-status"
                className="block text-xs font-semibold text-[#003b4f] mb-1.5"
              >
                Appointment Status
              </label>
              <select
                id="inspect-appt-status"
                value={statusDraft}
                onChange={(e) => setStatusDraft(e.target.value as AppointmentStatus)}
                className={INPUT_CLASS}
              >
                {APPOINTMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {APPOINTMENT_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="inspect-appt-notes"
                className="block text-xs font-semibold text-[#003b4f] mb-1.5"
              >
                Internal Engineering Notes
              </label>
              <textarea
                id="inspect-appt-notes"
                rows={4}
                maxLength={BLUEPRINT_LIMITS.appointment.adminNotes}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Record site inspection findings, Google Meet link sent, or follow-up plan..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setInspecting(null)}
                className="min-h-[40px] rounded-xl border border-[#ccd9e0] px-4 py-2 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === inspecting.id}
                className="min-h-[40px] rounded-xl bg-[#003b4f] hover:bg-[#00749c] text-white px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduling && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-appt-heading"
          className="fixed inset-0 z-[90] bg-[#002837]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveReschedule}
            className="w-full max-w-md rounded-2xl border border-[#dde6eb] bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="reschedule-appt-heading" className="text-lg font-semibold text-[#003b4f]">
                Reschedule {rescheduling.bookingRef}
              </h3>
              <button
                type="button"
                onClick={() => setRescheduling(null)}
                aria-label="Close reschedule modal"
                className="p-1.5 rounded-lg text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-[#57626c]">
              Current slot: {rescheduling.date} · {rescheduling.time} UK. Moving this booking
              releases the old slot and reserves the new one atomically.
            </p>

            <div>
              <label
                htmlFor="resched-date"
                className="block text-xs font-semibold text-[#003b4f] mb-1"
              >
                New UK Date
              </label>
              <input
                id="resched-date"
                type="date"
                required
                value={reschedDate}
                onChange={(e) => setReschedDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="resched-time"
                className="block text-xs font-semibold text-[#003b4f] mb-1"
              >
                New UK Time (HH:MM)
              </label>
              <input
                id="resched-time"
                type="time"
                required
                value={reschedTime}
                onChange={(e) => setReschedTime(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRescheduling(null)}
                className="min-h-[40px] rounded-xl border border-[#ccd9e0] px-4 py-2 text-xs font-semibold text-[#003b4f] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === rescheduling.id}
                className="min-h-[40px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Confirm New Slot
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
