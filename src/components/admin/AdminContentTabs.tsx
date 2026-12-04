import { useState, type FormEvent } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  type CarePlanDoc,
  type FaqItemDoc,
  type PortfolioItemDoc,
  type ServiceTrackDoc,
} from '../../lib/adminTypes';

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

/* ============================================================================
 * SERVICES TAB
 * ========================================================================== */

interface ServicesTabProps {
  items: ServiceTrackDoc[];
  canDelete: boolean;
  onSave: (
    id: string | null,
    input: Omit<ServiceTrackDoc, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onDelete: (id: string, title: string) => Promise<void>;
}

export function AdminServicesTab({
  items,
  canDelete,
  onSave,
  onDelete,
}: ServicesTabProps) {
  const [editing, setEditing] = useState<ServiceTrackDoc | 'new' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [index, setIndex] = useState('01.');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [standards, setStandards] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [routePath, setRoutePath] = useState('');
  const [anchorId, setAnchorId] = useState('');
  const [visible, setVisible] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  const openEditor = (item: ServiceTrackDoc | 'new') => {
    setEditing(item);
    if (item === 'new') {
      const nextNum = items.length + 1;
      setIndex(`${String(nextNum).padStart(2, '0')}.`);
      setTitle('');
      setSubtitle('');
      setDescription('');
      setStandards('');
      setDeliverablesText('');
      setRoutePath('/services/');
      setAnchorId('');
      setVisible(true);
      setSortOrder(nextNum);
    } else {
      setIndex(item.index);
      setTitle(item.title);
      setSubtitle(item.subtitle || '');
      setDescription(item.description);
      setStandards(item.standards || '');
      setDeliverablesText((item.deliverables || []).join('\n'));
      setRoutePath(item.routePath || '');
      setAnchorId(item.anchorId || item.id);
      setVisible(Boolean(item.visible));
      setSortOrder(item.sortOrder ?? 1);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSaving(true);
    try {
      await onSave(editing === 'new' || !editing ? null : editing.id, {
        index,
        title,
        subtitle,
        description,
        standards,
        deliverables: linesToArray(deliverablesText),
        routePath,
        anchorId,
        visible,
        sortOrder,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#57626c]">
          Manage the core service tracks displayed on your homepage and service listings.
        </p>
        <button
          type="button"
          onClick={() => openEditor('new')}
          className="inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Service</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          No services in Firestore yet. Click &ldquo;Seed Default Site Data&rdquo; on the Overview tab or add a service above.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#00749c]">
                    {item.index}
                  </span>
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    {item.title}
                  </h3>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      item.visible
                        ? 'bg-[#e7f7ef] text-[#0d653b]'
                        : 'bg-[#f1f4f6] text-[#57626c]'
                    }`}
                  >
                    {item.visible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="text-xs text-[#57626c]">
                  {item.subtitle} {item.routePath ? `· ${item.routePath}` : ''} · Order {item.sortOrder}
                </p>
                <p className="text-sm text-[#2e2e2e] line-clamp-2">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  title={item.visible ? 'Hide service' : 'Show service'}
                  onClick={() =>
                    void onSave(item.id, {
                      index: item.index,
                      title: item.title,
                      subtitle: item.subtitle,
                      description: item.description,
                      standards: item.standards,
                      deliverables: item.deliverables,
                      routePath: item.routePath,
                      anchorId: item.anchorId,
                      visible: !item.visible,
                      sortOrder: item.sortOrder,
                    })
                  }
                  className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#dde6eb] text-[#57626c] hover:text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                >
                  {item.visible ? (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditor(item)}
                  className="inline-flex items-center gap-1.5 h-9 rounded-lg border border-[#dde6eb] px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                {canDelete &&
                  (confirmDeleteId === item.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDelete(item.id, item.title);
                        }}
                        className="h-9 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-9 rounded-lg border border-[#dde6eb] px-2 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      title="Delete service"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#dde6eb] text-red-600 hover:bg-red-50 hover:border-red-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditorModal
          title={editing === 'new' ? 'Add Core Service' : `Edit ${editing.title}`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Index</span>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.service.index}
                  value={index}
                  onChange={(e) => setIndex(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Sort Order</span>
                <input
                  type="number"
                  required
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="flex items-end pb-2.5 gap-2 text-xs font-semibold text-[#003b4f] cursor-pointer">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <span>Visible on site</span>
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Title</span>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.service.title}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Subtitle</span>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.service.subtitle}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Description</span>
              <textarea
                rows={3}
                required
                maxLength={BLUEPRINT_LIMITS.service.description}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">
                Deliverables (one per line, max 12)
              </span>
              <textarea
                rows={4}
                value={deliverablesText}
                onChange={(e) => setDeliverablesText(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Standards Badge Line
                </span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.service.standards}
                  value={standards}
                  onChange={(e) => setStandards(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Route Path</span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.service.routePath}
                  placeholder="/services/website-development/"
                  value={routePath}
                  onChange={(e) => setRoutePath(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <ModalActions saving={saving} onCancel={() => setEditing(null)} />
          </form>
        </EditorModal>
      )}
    </div>
  );
}

/* ============================================================================
 * CARE PLANS TAB
 * ========================================================================== */

interface CarePlansTabProps {
  items: CarePlanDoc[];
  canDelete: boolean;
  onSave: (
    id: string | null,
    input: Omit<CarePlanDoc, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onDelete: (id: string, name: string) => Promise<void>;
}

export function AdminCarePlansTab({
  items,
  canDelete,
  onSave,
  onDelete,
}: CarePlansTabProps) {
  const [editing, setEditing] = useState<CarePlanDoc | 'new' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [audience, setAudience] = useState('');
  const [pricingLabel, setPricingLabel] = useState('Enquire for Pricing');
  const [summary, setSummary] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [highlighted, setHighlighted] = useState(false);
  const [visible, setVisible] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  const openEditor = (item: CarePlanDoc | 'new') => {
    setEditing(item);
    if (item === 'new') {
      setName('');
      setAudience('');
      setPricingLabel('Enquire for Pricing');
      setSummary('');
      setHighlightsText('');
      setHighlighted(false);
      setVisible(true);
      setSortOrder(items.length + 1);
    } else {
      setName(item.name);
      setAudience(item.audience || '');
      setPricingLabel(item.pricingLabel);
      setSummary(item.summary);
      setHighlightsText((item.highlights || []).join('\n'));
      setHighlighted(Boolean(item.highlighted));
      setVisible(Boolean(item.visible));
      setSortOrder(item.sortOrder ?? 1);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !summary.trim()) return;
    setSaving(true);
    try {
      await onSave(editing === 'new' || !editing ? null : editing.id, {
        name,
        audience,
        pricingLabel,
        summary,
        highlights: linesToArray(highlightsText),
        highlighted,
        visible,
        sortOrder,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#57626c]">
          Edit WordPress Website Care Plan tiers, pricing labels, and included highlights.
        </p>
        <button
          type="button"
          onClick={() => openEditor('new')}
          className="inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Care Plan</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          No Care Plans in Firestore yet. Import defaults from Overview or add a tier above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {items.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border bg-white p-5 flex flex-col justify-between gap-4 ${
                plan.highlighted ? 'border-[#00749c] ring-1 ring-[#00749c]/20' : 'border-[#dde6eb]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#003b4f]">
                    {plan.name}
                  </h3>
                  {plan.highlighted && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#e6f5fa] px-2 py-0.5 text-[11px] font-semibold text-[#005f80]">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      Featured
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono font-semibold text-[#00749c]">
                  {plan.pricingLabel}
                </p>
                <p className="text-xs text-[#57626c]">{plan.audience}</p>
                <p className="text-sm text-[#2e2e2e]">{plan.summary}</p>
                <ul className="pt-1 space-y-1 text-xs text-[#2e2e2e]">
                  {plan.highlights.map((h, i) => (
                    <li key={i} className="flex gap-1.5">
                      <span className="text-[#00749c]">•</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#e9eff2]">
                <span className="text-[11px] font-semibold text-[#57626c]">
                  {plan.visible ? 'Visible' : 'Hidden'} · #{plan.sortOrder}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditor(plan)}
                    className="h-8 rounded-lg border border-[#dde6eb] px-2.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                  >
                    Edit
                  </button>
                  {canDelete &&
                    (confirmDeleteId === plan.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDelete(plan.id, plan.name);
                        }}
                        className="h-8 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(plan.id)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Delete plan"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditorModal
          title={editing === 'new' ? 'Add Care Plan' : `Edit ${editing.name}`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Plan Name</span>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.carePlan.name}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Pricing Label
                </span>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.carePlan.pricingLabel}
                  value={pricingLabel}
                  onChange={(e) => setPricingLabel(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Audience</span>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.carePlan.audience}
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Summary</span>
              <textarea
                rows={2}
                required
                maxLength={BLUEPRINT_LIMITS.carePlan.summary}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">
                Highlights (one per line, max 12)
              </span>
              <textarea
                rows={4}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <div className="grid grid-cols-3 gap-3 items-center">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Sort Order</span>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[#003b4f] cursor-pointer">
                <input
                  type="checkbox"
                  checked={highlighted}
                  onChange={(e) => setHighlighted(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[#003b4f] cursor-pointer">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <span>Visible</span>
              </label>
            </div>
            <ModalActions saving={saving} onCancel={() => setEditing(null)} />
          </form>
        </EditorModal>
      )}
    </div>
  );
}

/* ============================================================================
 * FAQS TAB
 * ========================================================================== */

interface FaqsTabProps {
  items: FaqItemDoc[];
  canDelete: boolean;
  onSave: (
    id: string | null,
    input: Omit<FaqItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onDelete: (id: string, question: string) => Promise<void>;
}

export function AdminFaqsTab({
  items,
  canDelete,
  onSave,
  onDelete,
}: FaqsTabProps) {
  const [editing, setEditing] = useState<FaqItemDoc | 'new' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState('Homepage');
  const [visible, setVisible] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  const openEditor = (item: FaqItemDoc | 'new') => {
    setEditing(item);
    if (item === 'new') {
      setQuestion('');
      setAnswer('');
      setCategory('Homepage');
      setVisible(true);
      setSortOrder(items.length + 1);
    } else {
      setQuestion(item.question);
      setAnswer(item.answer);
      setCategory(item.category || 'Homepage');
      setVisible(Boolean(item.visible));
      setSortOrder(item.sortOrder ?? 1);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 3 || answer.trim().length < 3) return;
    setSaving(true);
    try {
      await onSave(editing === 'new' || !editing ? null : editing.id, {
        question,
        answer,
        category,
        visible,
        sortOrder,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#57626c]">
          Maintain frequently asked questions shown on the homepage FAQ accordion.
        </p>
        <button
          type="button"
          onClick={() => openEditor('new')}
          className="inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add FAQ</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          No FAQs in Firestore yet. Import defaults from Overview or create one above.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((faq) => (
            <div
              key={faq.id}
              className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#f2f7f9] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#00749c]">
                    {faq.category || 'General'}
                  </span>
                  <span className="text-[11px] text-[#57626c]">
                    {faq.visible ? 'Visible' : 'Hidden'} · #{faq.sortOrder}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-[#003b4f]">
                  {faq.question}
                </h3>
                <p className="text-sm text-[#2e2e2e]">{faq.answer}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditor(faq)}
                  className="h-9 rounded-lg border border-[#dde6eb] px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                >
                  Edit
                </button>
                {canDelete &&
                  (confirmDeleteId === faq.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(null);
                        void onDelete(faq.id, faq.question);
                      }}
                      className="h-9 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(faq.id)}
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Delete FAQ"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditorModal
          title={editing === 'new' ? 'Add FAQ Entry' : 'Edit FAQ Entry'}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Question</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={BLUEPRINT_LIMITS.faq.question}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Answer</span>
              <textarea
                rows={4}
                required
                minLength={3}
                maxLength={BLUEPRINT_LIMITS.faq.answer}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <div className="grid grid-cols-3 gap-3 items-center">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Category</span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.faq.category}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Sort Order</span>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[#003b4f] cursor-pointer">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <span>Visible</span>
              </label>
            </div>
            <ModalActions saving={saving} onCancel={() => setEditing(null)} />
          </form>
        </EditorModal>
      )}
    </div>
  );
}

/* ============================================================================
 * PORTFOLIO TAB
 * ========================================================================== */

interface PortfolioTabProps {
  items: PortfolioItemDoc[];
  canDelete: boolean;
  onSave: (
    id: string | null,
    input: Omit<PortfolioItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onDelete: (id: string, title: string) => Promise<void>;
}

export function AdminPortfolioTab({
  items,
  canDelete,
  onSave,
  onDelete,
}: PortfolioTabProps) {
  const [editing, setEditing] = useState<PortfolioItemDoc | 'new' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [eyebrow, setEyebrow] = useState('');
  const [scope, setScope] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [tracksText, setTracksText] = useState('');
  const [externalLabel, setExternalLabel] = useState('View Official Fiverr Portfolio');
  const [externalUrl, setExternalUrl] = useState(
    'https://www.fiverr.com/users/hdhiren/portfolio'
  );
  const [imageUrl, setImageUrl] = useState(
    '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg'
  );
  const [imageAlt, setImageAlt] = useState('');
  const [visible, setVisible] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  const openEditor = (item: PortfolioItemDoc | 'new') => {
    setEditing(item);
    if (item === 'new') {
      setEyebrow('Delivered Work · WPCarePoint UK');
      setScope('WordPress · WooCommerce');
      setTitle('');
      setSummary('');
      setTracksText('');
      setExternalLabel('View Official Fiverr Portfolio');
      setExternalUrl('https://www.fiverr.com/users/hdhiren/portfolio');
      setImageUrl('/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg');
      setImageAlt('');
      setVisible(true);
      setSortOrder(items.length + 1);
    } else {
      setEyebrow(item.eyebrow);
      setScope(item.scope);
      setTitle(item.title);
      setSummary(item.summary);
      setTracksText((item.serviceTracks || []).join('\n'));
      setExternalLabel(item.externalLabel || 'View Project');
      setExternalUrl(item.externalUrl);
      setImageUrl(item.imageUrl || '');
      setImageAlt(item.imageAlt || '');
      setVisible(Boolean(item.visible));
      setSortOrder(item.sortOrder ?? 1);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !externalUrl.trim()) return;
    setSaving(true);
    try {
      await onSave(editing === 'new' || !editing ? null : editing.id, {
        eyebrow,
        scope,
        title,
        summary,
        serviceTracks: linesToArray(tracksText),
        externalLabel,
        externalUrl,
        imageUrl,
        imageAlt,
        visible,
        sortOrder,
      });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#57626c]">
          Manage your portfolio proof cards and external Fiverr links.
        </p>
        <button
          type="button"
          onClick={() => openEditor('new')}
          className="inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Portfolio Item</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ccd9e0] bg-white p-10 text-center text-sm text-[#57626c]">
          No portfolio items in Firestore yet. Import defaults from Overview or create one above.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#dde6eb] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-mono font-semibold text-[#00749c]">
                  {item.eyebrow} · {item.visible ? 'Visible' : 'Hidden'}
                </p>
                <h3 className="text-base font-semibold text-[#003b4f]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#2e2e2e] line-clamp-2">{item.summary}</p>
                <p className="text-xs text-[#57626c] truncate">{item.externalUrl}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditor(item)}
                  className="h-9 rounded-lg border border-[#dde6eb] px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                >
                  Edit
                </button>
                {canDelete &&
                  (confirmDeleteId === item.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(null);
                        void onDelete(item.id, item.title);
                      }}
                      className="h-9 rounded-lg bg-red-600 text-white px-2.5 text-xs font-semibold cursor-pointer"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#dde6eb] text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Delete portfolio item"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditorModal
          title={editing === 'new' ? 'Add Portfolio Item' : 'Edit Portfolio Item'}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Eyebrow</span>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.portfolio.eyebrow}
                  value={eyebrow}
                  onChange={(e) => setEyebrow(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Scope</span>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.portfolio.scope}
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Headline</span>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.portfolio.title}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">Summary</span>
              <textarea
                rows={3}
                required
                maxLength={BLUEPRINT_LIMITS.portfolio.summary}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-semibold text-[#2e2e2e]">
                Service Tags (one per line, max 10)
              </span>
              <textarea
                rows={3}
                value={tracksText}
                onChange={(e) => setTracksText(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  CTA Button Label
                </span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.portfolio.externalLabel}
                  value={externalLabel}
                  onChange={(e) => setExternalLabel(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  External URL (https:// or /)
                </span>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.portfolio.externalUrl}
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">
                  Image Path / HTTPS URL
                </span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.portfolio.imageUrl}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Image Alt</span>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.portfolio.imageAlt}
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 items-center">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[#2e2e2e]">Sort Order</span>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[#003b4f] cursor-pointer">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <span>Visible on site</span>
              </label>
            </div>
            <ModalActions saving={saving} onCancel={() => setEditing(null)} />
          </form>
        </EditorModal>
      )}
    </div>
  );
}

/* ============================================================================
 * SHARED INLINE MODAL
 * ========================================================================== */

function EditorModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#002330]/50 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#dde6eb] bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-[#e9eff2] bg-white px-5 py-4">
          <h3 className="text-base font-semibold text-[#003b4f]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#57626c] hover:bg-[#f2f7f9] hover:text-[#003b4f] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function ModalActions({
  saving,
  onCancel,
}: {
  saving: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#e9eff2]">
      <button
        type="button"
        onClick={onCancel}
        className="h-10 rounded-xl border border-[#ccd9e0] bg-white px-4 text-sm font-semibold text-[#2e2e2e] hover:bg-[#f7f9fa] cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 h-10 rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 px-5 text-sm font-semibold text-white cursor-pointer"
      >
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
      </button>
    </div>
  );
}
