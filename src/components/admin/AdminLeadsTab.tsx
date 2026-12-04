import { useMemo, useState, type FormEvent } from 'react';
import {
  Edit3,
  Loader2,
  Mail,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  isValidEmail,
  LEAD_STATUSES,
  LEAD_STATUS_META,
  type ClientLeadDoc,
  type LeadStatus,
} from '../../lib/adminTypes';

interface AdminLeadsTabProps {
  items: ClientLeadDoc[];
  onSave: (
    existing: ClientLeadDoc | null,
    input: Omit<ClientLeadDoc, 'id' | 'createdAt' | 'updatedAt' | 'ownerUid'>
  ) => Promise<void>;
  onDelete: (id: string, clientName: string) => Promise<void>;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

export function AdminLeadsTab({ items, onSave, onDelete }: AdminLeadsTabProps) {
  const [filterStatus, setFilterStatus] = useState<LeadStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ClientLeadDoc | 'new' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [company, setCompany] = useState('');
  const [serviceInterest, setServiceInterest] = useState('Website Design & Development');
  const [budgetGbp, setBudgetGbp] = useState('');
  const [status, setStatus] = useState<LeadStatus>('new');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((lead) => {
      if (filterStatus !== 'all' && lead.status !== filterStatus) return false;
      if (!q) return true;
      return (
        lead.clientName.toLowerCase().includes(q) ||
        lead.clientEmail.toLowerCase().includes(q) ||
        (lead.company || '').toLowerCase().includes(q) ||
        (lead.serviceInterest || '').toLowerCase().includes(q)
      );
    });
  }, [items, filterStatus, search]);

  const openEditor = (lead: ClientLeadDoc | 'new') => {
    setFormError(null);
    setEditing(lead);
    if (lead === 'new') {
      setClientName('');
      setClientEmail('');
      setCompany('');
      setServiceInterest('Website Design & Development');
      setBudgetGbp('');
      setStatus('new');
      setNotes('');
    } else {
      setClientName(lead.clientName);
      setClientEmail(lead.clientEmail);
      setCompany(lead.company || '');
      setServiceInterest(lead.serviceInterest || '');
      setBudgetGbp(lead.budgetGbp || '');
      setStatus(lead.status);
      setNotes(lead.notes || '');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!clientName.trim()) {
      setFormError('Client name is required.');
      return;
    }
    if (!isValidEmail(clientEmail)) {
      setFormError('Please enter a valid client email address.');
      return;
    }
    setSaving(true);
    try {
      await onSave(editing === 'new' || !editing ? null : editing, {
        clientName,
        clientEmail,
        company,
        serviceInterest,
        budgetGbp,
        status,
        notes,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="h-4 w-4 text-[#7c8a96] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads by name, email, company..."
            className="w-full rounded-xl border border-[#ccd9e0] bg-white pl-9 pr-3.5 py-2 text-sm text-[#003b4f] focus:border-[#00749c] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => openEditor('new')}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Lead</span>
        </button>
      </div>

      {/* Status filter bar */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            filterStatus === 'all'
              ? 'border-[#003b4f] bg-[#003b4f] text-white'
              : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
          }`}
        >
          All ({items.length})
        </button>
        {LEAD_STATUSES.map((st) => {
          const count = items.filter((l) => l.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filterStatus === st
                  ? 'border-[#00749c] bg-[#00749c] text-white'
                  : 'border-[#dde6eb] bg-white text-[#2e2e2e] hover:border-[#00749c]'
              }`}
            >
              {LEAD_STATUS_META[st].label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          No client leads match this filter. Click &ldquo;Add Lead&rdquo; to log an email enquiry privately in Firestore.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#dde6eb] bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e9eff2] bg-[#f7f9fa] text-xs font-semibold text-[#57626c]">
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Budget (GBP)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e9eff2]">
              {filtered.map((lead) => {
                const meta = LEAD_STATUS_META[lead.status] || LEAD_STATUS_META.new;
                return (
                  <tr key={lead.id} className="hover:bg-[#f9fbfc]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#003b4f]">{lead.clientName}</p>
                      <p className="text-xs text-[#57626c]">
                        {lead.clientEmail}
                        {lead.company ? ` · ${lead.company}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#2e2e2e]">
                      {lead.serviceInterest || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-[#003b4f]">
                      {lead.budgetGbp || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#57626c] whitespace-nowrap">
                      {new Date(lead.updatedAt).toLocaleDateString('en-GB')}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`mailto:${lead.clientEmail}?subject=${encodeURIComponent(
                            `Re: WPCarePoint Enquiry — ${lead.serviceInterest || 'Project Scope'}`
                          )}`}
                          title="Email client"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-[#00749c] hover:border-[#00749c]"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEditor(lead)}
                          className="h-8 inline-flex items-center gap-1 rounded-lg border border-[#dde6eb] px-2.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === lead.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              void onDelete(lead.id, lead.clientName);
                            }}
                            className="h-8 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(lead.id)}
                            title="Delete lead"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing === 'new' ? 'Add Client Lead' : 'Edit Client Lead'}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#002330]/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#dde6eb] bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#e9eff2] bg-white px-5 py-4">
              <h3 className="text-base font-semibold text-[#003b4f]">
                {editing === 'new' ? 'Add Client Lead' : `Edit ${editing.clientName}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#f2f7f9] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Client Name
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.lead.clientName}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Client Email
                  </span>
                  <input
                    type="email"
                    required
                    maxLength={BLUEPRINT_LIMITS.lead.clientEmail}
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Company / Domain
                  </span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.lead.company}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Estimated Budget (GBP)
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. £2,500"
                    maxLength={BLUEPRINT_LIMITS.lead.budgetGbp}
                    value={budgetGbp}
                    onChange={(e) => setBudgetGbp(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">
                    Service Interest
                  </span>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.lead.serviceInterest}
                    value={serviceInterest}
                    onChange={(e) => setServiceInterest(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-semibold text-[#2e2e2e]">Status</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LeadStatus)}
                    className={INPUT_CLASS}
                  >
                    {LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {LEAD_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Scoping Notes
                </span>
                <textarea
                  rows={4}
                  maxLength={BLUEPRINT_LIMITS.lead.notes}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <div className="flex justify-end gap-2.5 pt-2 border-t border-[#e9eff2]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-10 rounded-xl border border-[#ccd9e0] px-4 text-sm font-semibold text-[#2e2e2e] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{saving ? 'Saving...' : 'Save Lead'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
