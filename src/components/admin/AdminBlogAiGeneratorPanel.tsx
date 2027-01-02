import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  FileJson,
  HardDrive,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BlogArticleDoc } from '../../lib/adminTypes';
import {
  fetchBlogAiStatus,
  generateBlogTopicPlan,
  generateSingleAiBlogDraft,
  importBlogDraftsFromJson,
  saveAiBlogDraftsBatch,
  type AiBlogTopicPlanItem,
  type AiGeneratedBlogDraft,
  type BlogAiWorkspaceStatus,
} from '../../lib/adminService';
import { tokeniseInlineMarkdown } from '../../lib/markdownParser';

interface AdminBlogAiGeneratorPanelProps {
  authToken?: string | null;
  onDraftsSaved: (saved: BlogArticleDoc[]) => void;
  onOpenDraftInEditor: (doc: BlogArticleDoc) => void;
}

type QueueItemState = 'pending' | 'generating' | 'generated' | 'failed' | 'saved';

interface QueueEntry {
  localId: string;
  topic: AiBlogTopicPlanItem;
  state: QueueItemState;
  error: string | null;
  draft: AiGeneratedBlogDraft | null;
  savedDoc: BlogArticleDoc | null;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[#d1dde4] bg-white px-3 py-2 text-xs text-[#003b4f] placeholder:text-[#57626c]/70 focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20';

function renderSafePreviewLines(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let key = 0;

  const renderInline = (text: string) =>
    tokeniseInlineMarkdown(text).map((tok, i) => {
      if (tok.type === 'bold') return <strong key={i}>{tok.value}</strong>;
      if (tok.type === 'italic') return <em key={i}>{tok.value}</em>;
      if (tok.type === 'code') {
        return (
          <code
            key={i}
            className="rounded bg-[#eef3f6] px-1 py-0.5 font-mono text-[11px] text-[#003b4f]"
          >
            {tok.value}
          </code>
        );
      }
      if (tok.type === 'link') {
        return (
          <span key={i} className="underline decoration-[#00749c]/60 text-[#00749c]">
            {tok.label}
          </span>
        );
      }
      return <span key={i}>{tok.value}</span>;
    });

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('### ')) {
      nodes.push(
        <h4 key={key++} className="mt-4 mb-1.5 text-sm font-semibold text-[#003b4f]">
          {line.slice(4)}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      nodes.push(
        <h3 key={key++} className="mt-5 mb-2 text-base font-semibold text-[#003b4f] border-b border-[#edf2f5] pb-1">
          {line.slice(3)}
        </h3>
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      nodes.push(
        <li key={key++} className="ml-5 list-disc text-xs leading-relaxed text-[#2e2e2e]">
          {renderInline(line.slice(2))}
        </li>
      );
    } else if (line.startsWith('|')) {
      nodes.push(
        <p key={key++} className="font-mono text-[11px] text-[#003b4f] bg-[#f7f9fa] px-2 py-0.5 rounded">
          {line}
        </p>
      );
    } else {
      nodes.push(
        <p key={key++} className="my-2 text-xs leading-relaxed text-[#2e2e2e]">
          {renderInline(line)}
        </p>
      );
    }
  }
  return nodes;
}

export function AdminBlogAiGeneratorPanel({
  authToken,
  onDraftsSaved,
  onOpenDraftInEditor,
}: AdminBlogAiGeneratorPanelProps) {
  const [status, setStatus] = useState<BlogAiWorkspaceStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [focusGuidance, setFocusGuidance] = useState('');
  const [planningCount, setPlanningCount] = useState(20);
  const [planning, setPlanning] = useState(false);
  const [queue, setQueue] = useState<QueueEntry[]>([]);

  const [batchRunning, setBatchRunning] = useState(false);
  const stopBatchRef = useRef(false);
  const [savingBatch, setSavingBatch] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error' | 'info'; message: string } | null>(null);

  // Filters for generated queue
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'order' | 'title' | 'warnings'>('order');

  // Preview / Edit modal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'edit' | 'preview'>('preview');
  const [revisionNote, setRevisionNote] = useState('');
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [savingOneId, setSavingOneId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  // Manual JSON import state
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [importingJson, setImportingJson] = useState(false);
  const [jsonRejected, setJsonRejected] = useState<Array<{ index: number; reason: string }>>([]);

  const loadStatus = useCallback(async () => {
    if (!authToken) return;
    setLoadingStatus(true);
    setStatusError(null);
    try {
      const data = await fetchBlogAiStatus(authToken);
      setStatus(data);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to check AI workspace status.');
    } finally {
      setLoadingStatus(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const counts = useMemo(() => {
    let pending = 0;
    let generating = 0;
    let generated = 0;
    let failed = 0;
    let saved = 0;
    for (const item of queue) {
      if (item.state === 'pending') pending += 1;
      else if (item.state === 'generating') generating += 1;
      else if (item.state === 'generated') generated += 1;
      else if (item.state === 'failed') failed += 1;
      else if (item.state === 'saved') saved += 1;
    }
    return {
      total: queue.length,
      pending,
      generating,
      generated,
      failed,
      saved,
      completed: generated + saved,
    };
  }, [queue]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(status?.categories || []);
    for (const q of queue) {
      if (q.topic.category) set.add(q.topic.category);
      if (q.draft?.category) set.add(q.draft.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [status, queue]);

  const filteredQueue = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return queue
      .filter((item) => {
        const cat = item.draft?.category || item.topic.category;
        if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
        if (!needle) return true;
        const hay = `${item.topic.title} ${item.topic.slug} ${item.draft?.title || ''} ${cat} ${item.topic.primaryTopic}`.toLowerCase();
        return hay.includes(needle);
      })
      .sort((a, b) => {
        if (sortBy === 'title') {
          return (a.draft?.title || a.topic.title).localeCompare(b.draft?.title || b.topic.title);
        }
        if (sortBy === 'warnings') {
          const aw =
            (a.draft?.similarityWarnings.length ?? a.topic.similarityWarnings.length) +
            (a.draft?.verificationFlags.length ?? 0);
          const bw =
            (b.draft?.similarityWarnings.length ?? b.topic.similarityWarnings.length) +
            (b.draft?.verificationFlags.length ?? 0);
          return bw - aw || a.topic.order - b.topic.order;
        }
        return a.topic.order - b.topic.order;
      });
  }, [queue, searchQuery, categoryFilter, sortBy]);

  const activeEntry = useMemo(
    () => queue.find((item) => item.localId === editingId) ?? null,
    [queue, editingId]
  );

  const handlePlanTopics = async () => {
    if (!authToken) {
      setFeedback({ kind: 'error', message: 'Sign in to the admin backend to generate a topic plan.' });
      return;
    }
    setPlanning(true);
    setFeedback(null);
    try {
      const result = await generateBlogTopicPlan(authToken, {
        focusGuidance: focusGuidance.trim(),
        count: planningCount,
      });
      const nextQueue: QueueEntry[] = result.topics.map((topic, idx) => ({
        localId: `topic-${Date.now()}-${idx}-${topic.slug}`,
        topic,
        state: 'pending',
        error: null,
        draft: null,
        savedDoc: null,
      }));
      setQueue(nextQueue);
      setFeedback({
        kind: 'ok',
        message: `Prepared ${nextQueue.length} deduplicated UK topics using ${result.model}. Review or edit any title before generating drafts.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to generate topic plan.',
      });
    } finally {
      setPlanning(false);
    }
  };

  const updateTopicField = (
    localId: string,
    field: keyof Pick<AiBlogTopicPlanItem, 'title' | 'slug' | 'category' | 'primaryTopic' | 'angleSummary'>,
    value: string
  ) => {
    setQueue((prev) =>
      prev.map((entry) =>
        entry.localId === localId ? { ...entry, topic: { ...entry.topic, [field]: value } } : entry
      )
    );
  };

  const updateDraftField = (localId: string, patch: Partial<AiGeneratedBlogDraft>) => {
    setQueue((prev) =>
      prev.map((entry) =>
        entry.localId === localId && entry.draft
          ? { ...entry, draft: { ...entry.draft, ...patch, status: 'draft' } }
          : entry
      )
    );
  };

  const runBatchGeneration = async (onlyFailed = false) => {
    if (!authToken || queue.length === 0) return;
    if (!status?.configured) {
      setFeedback({
        kind: 'error',
        message:
          'Server-side AI generation is not configured in this environment. Use Manual JSON Import below instead.',
      });
      return;
    }

    stopBatchRef.current = false;
    setBatchRunning(true);
    setFeedback(null);

    const targets = queue.filter((item) =>
      onlyFailed ? item.state === 'failed' : item.state === 'pending' || item.state === 'failed'
    );
    if (targets.length === 0) {
      setBatchRunning(false);
      setFeedback({ kind: 'info', message: 'All queued topics have already been generated.' });
      return;
    }

    let successCount = 0;
    let failCount = 0;

    for (const target of targets) {
      if (stopBatchRef.current) break;

      setQueue((prev) =>
        prev.map((entry) =>
          entry.localId === target.localId ? { ...entry, state: 'generating', error: null } : entry
        )
      );

      try {
        const res = await generateSingleAiBlogDraft(authToken, {
          topic: target.topic,
          clientRequestId: target.localId,
          saveAsDraft: false,
        });
        successCount += 1;
        setQueue((prev) =>
          prev.map((entry) =>
            entry.localId === target.localId
              ? { ...entry, state: 'generated', error: null, draft: res.draft }
              : entry
          )
        );
      } catch (err) {
        failCount += 1;
        const msg = err instanceof Error ? err.message : 'Generation failed.';
        setQueue((prev) =>
          prev.map((entry) =>
            entry.localId === target.localId ? { ...entry, state: 'failed', error: msg } : entry
          )
        );
      }
    }

    setBatchRunning(false);
    setFeedback({
      kind: failCount > 0 ? 'info' : 'ok',
      message: stopBatchRef.current
        ? `Batch stopped. Retained ${successCount} generated draft(s) and ${failCount} failed item(s).`
        : `Batch complete: ${successCount} draft(s) generated, ${failCount} failed. Every draft remains unpublished until saved and approved via Make Publish.`,
    });
  };

  const handleRegenerateSingle = async (entry: QueueEntry, note = '') => {
    if (!authToken) return;
    setRegeneratingId(entry.localId);
    setFeedback(null);
    setQueue((prev) =>
      prev.map((q) => (q.localId === entry.localId ? { ...q, state: 'generating', error: null } : q))
    );
    try {
      const res = await generateSingleAiBlogDraft(authToken, {
        topic: entry.topic,
        revisionNote: note.trim() || undefined,
        regenerate: true,
        saveAsDraft: false,
      });
      setQueue((prev) =>
        prev.map((q) =>
          q.localId === entry.localId
            ? { ...q, state: 'generated', error: null, draft: res.draft }
            : q
        )
      );
      setRevisionNote('');
      setFeedback({
        kind: 'ok',
        message: `Regenerated draft "${res.draft.title}" (still unpublished draft).`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Regeneration failed.';
      setQueue((prev) =>
        prev.map((q) => (q.localId === entry.localId ? { ...q, state: 'failed', error: msg } : q))
      );
      setFeedback({ kind: 'error', message: msg });
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleSaveSingleDraft = async (entry: QueueEntry) => {
    if (!authToken || !entry.draft) return;
    setSavingOneId(entry.localId);
    setFeedback(null);
    try {
      const res = await saveAiBlogDraftsBatch(authToken, [{ ...entry.draft, status: 'draft' }]);
      if (res.saved.length > 0) {
        const doc = res.saved[0];
        setQueue((prev) =>
          prev.map((q) =>
            q.localId === entry.localId ? { ...q, state: 'saved', savedDoc: doc, error: null } : q
          )
        );
        onDraftsSaved([doc]);
        void loadStatus();
        setFeedback({
          kind: 'ok',
          message: `Saved "${doc.title}" as a private draft. Review and click Make Publish when ready.`,
        });
      } else {
        const errMsg = res.failed[0]?.error || 'Unable to save draft.';
        setFeedback({ kind: 'error', message: errMsg });
      }
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to save draft.',
      });
    } finally {
      setSavingOneId(null);
    }
  };

  const handleSaveAllSuccessful = async () => {
    if (!authToken) return;
    const ready = queue.filter((q) => q.state === 'generated' && q.draft);
    if (ready.length === 0) {
      setFeedback({ kind: 'info', message: 'No unsaved generated drafts in the queue.' });
      return;
    }
    setSavingBatch(true);
    setFeedback(null);
    try {
      const res = await saveAiBlogDraftsBatch(
        authToken,
        ready.map((r) => ({ ...r.draft!, status: 'draft' }))
      );
      const savedBySlug = new Map(res.saved.map((doc) => [doc.slug.toLowerCase(), doc]));
      setQueue((prev) =>
        prev.map((q) => {
          if (q.state !== 'generated' || !q.draft) return q;
          const matched = savedBySlug.get(q.draft.slug.toLowerCase());
          return matched ? { ...q, state: 'saved', savedDoc: matched, error: null } : q;
        })
      );
      if (res.saved.length > 0) {
        onDraftsSaved(res.saved);
        void loadStatus();
      }
      setFeedback({
        kind: res.failed.length > 0 ? 'info' : 'ok',
        message: `Saved ${res.saved.length} private draft(s) to Blog CMS${
          res.failed.length > 0 ? ` (${res.failed.length} skipped: ${res.failed[0].error})` : ''
        }. Zero articles were published.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to save generated drafts.',
      });
    } finally {
      setSavingBatch(false);
    }
  };

  const handleImportJson = async (saveImmediately: boolean) => {
    if (!authToken || !jsonInput.trim()) return;
    setImportingJson(true);
    setJsonRejected([]);
    setFeedback(null);
    try {
      const res = await importBlogDraftsFromJson(authToken, jsonInput, saveImmediately);
      setJsonRejected(res.rejected);
      const savedBySlug = new Map(res.saved.map((doc) => [doc.slug.toLowerCase(), doc]));

      const importedEntries: QueueEntry[] = res.drafts.map((draft, idx) => {
        const matched = savedBySlug.get(draft.slug.toLowerCase()) ?? null;
        return {
          localId: `json-${Date.now()}-${idx}-${draft.slug}`,
          topic: {
            order: queue.length + idx + 1,
            title: draft.title,
            slug: draft.slug,
            category: draft.category,
            primaryTopic: draft.primaryTopic,
            searchIntent: 'informational',
            targetKeywords: draft.relatedKeywords,
            angleSummary: draft.excerpt,
            relatedServicePath: draft.relatedServicePath,
            relatedServiceLabel: draft.relatedServiceLabel,
            companionPostPath: draft.companionPostPath,
            companionPostLabel: draft.companionPostLabel,
            similarityWarnings: draft.similarityWarnings,
          },
          state: matched ? 'saved' : 'generated',
          error: null,
          draft,
          savedDoc: matched,
        };
      });

      setQueue((prev) => [...prev, ...importedEntries]);
      if (res.saved.length > 0) {
        onDraftsSaved(res.saved);
        void loadStatus();
      }
      setFeedback({
        kind: 'ok',
        message: `Imported ${importedEntries.length} draft(s) from JSON${
          saveImmediately ? ` and saved ${res.saved.length} directly to Drafts` : ' into the review queue'
        }${res.rejected.length > 0 ? ` (${res.rejected.length} rejected)` : ''}.`,
      });
      if (res.rejected.length === 0) setJsonInput('');
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to import JSON.',
      });
    } finally {
      setImportingJson(false);
    }
  };

  const progressPct = counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Honest Configuration & Governance Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div
          className={`rounded-xl border p-4 text-xs space-y-1.5 ${
            status?.configured
              ? 'border-[#b7e2c8] bg-[#f4fbf7] text-[#0d653b]'
              : 'border-[#f5d08a] bg-[#fffbeb] text-[#92400e]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {loadingStatus
                ? 'Checking AI configuration…'
                : status?.configured
                  ? `AI Generator Ready (${status.model})`
                  : 'AI Generator Not Configured'}
            </span>
            <button
              type="button"
              onClick={() => void loadStatus()}
              className="inline-flex items-center gap-1 rounded border border-current/25 bg-white/70 px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Refresh
            </button>
          </div>
          <p className="leading-relaxed">
            {statusError ||
              status?.message ||
              'Connect to the backend server to check AI generation readiness.'}
          </p>
        </div>

        <div className="rounded-xl border border-[#d7e1e7] bg-white p-4 text-xs text-[#003b4f] space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold">
            <HardDrive className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
            <span>
              Storage Mode:{' '}
              {status?.storage?.label || (loadingStatus ? 'Loading…' : 'Unavailable')}
            </span>
          </div>
          <p className="text-[#57626c] leading-relaxed">
            {status?.storage?.durableAcrossRedeploys
              ? 'Drafts are persisted in durable database storage.'
              : 'Drafts are stored in local development cache (not durable across static redeploys). Use Backup Export before deploying.'}
          </p>
          {status?.inventory && (
            <p className="font-mono text-[11px] text-[#00749c] tabular-nums">
              Existing inventory: {status.inventory.builtInPublishedCount} built-in published ·{' '}
              {status.inventory.cmsPublishedCount} CMS published · {status.inventory.cmsDraftCount} drafts
            </p>
          )}
        </div>
      </div>

      {/* Mandatory Manual-Publish Safeguard */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#00749c]/30 bg-[#f0f9fc] px-4 py-3 text-xs text-[#003b4f]">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00749c] mt-0.5" aria-hidden="true" />
        <p>
          <strong>Strict Draft-Only Rule:</strong> AI can plan, generate, and revise blog drafts, but{' '}
          <strong>never publishes automatically</strong>. Every saved article stays private (
          <code>draft</code>) until you individually review it and click{' '}
          <strong>Make Publish</strong>.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            feedback.kind === 'ok'
              ? 'border-[#b7e2c8] bg-[#ebf7f0] text-[#0d653b]'
              : feedback.kind === 'error'
                ? 'border-[#f4b4b4] bg-[#fee2e2] text-[#991b1b]'
                : 'border-[#c8dce6] bg-[#f4f8fa] text-[#003b4f]'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Content Plan Controls */}
      <div className="rounded-xl border border-[#dde6eb] bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#003b4f]">
              1. Proposed 20-Article Content Plan
            </h3>
            <p className="text-xs text-[#57626c]">
              Analyses all 12 published articles and existing drafts first to prevent duplicate slugs or overlapping topics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Number of topics to plan"
              value={planningCount}
              onChange={(e) => setPlanningCount(Number(e.target.value))}
              className="rounded-lg border border-[#d1dde4] bg-white px-2.5 py-2 text-xs text-[#003b4f]"
            >
              <option value={5}>5 topics</option>
              <option value={10}>10 topics</option>
              <option value={20}>20 topics</option>
            </select>
            <button
              type="button"
              disabled={planning || batchRunning || !status?.configured}
              onClick={() => void handlePlanTopics()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#00749c] hover:bg-[#003b4f] px-4 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {planning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{planning ? 'Planning…' : `Plan ${planningCount} Topics`}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowJsonImport((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d1dde4] bg-white px-3 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
              <span>Manual JSON Import</span>
            </button>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#57626c]">
            Optional Editorial Focus Guidance
          </span>
          <input
            type="text"
            maxLength={350}
            value={focusGuidance}
            onChange={(e) => setFocusGuidance(e.target.value)}
            placeholder="e.g. Prioritise UK SME technical guides on WooCommerce scaling, Next.js, Laravel, booking workflows, and cybersecurity."
            className={INPUT_CLS}
          />
        </label>

        {/* Manual JSON Import Fallback Panel */}
        {showJsonImport && (
          <div className="rounded-xl border border-[#d1dde4] bg-[#f7f9fa] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-[#003b4f]">
                  Manual JSON Draft Import (Always Forced to Draft)
                </h4>
                <p className="text-[11px] text-[#57626c]">
                  Paste a JSON object or array of articles (fields: <code>title</code>, <code>slug</code>,{' '}
                  <code>description</code>, <code>bodyMarkdown</code>, optional <code>category</code>,{' '}
                  <code>tags</code>, <code>summaryAnswer</code>, <code>relatedServicePath</code>,{' '}
                  <code>featuredImageAlt</code>, <code>imagePrompt</code>).
                </p>
              </div>
              <button
                type="button"
                aria-label="Close JSON import"
                onClick={() => setShowJsonImport(false)}
                className="text-[#57626c] hover:text-[#003b4f] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <textarea
              rows={7}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='[{"title":"...","slug":"...","description":"...","category":"Technical Guide","bodyMarkdown":"## Heading\n\nWrite content..."}]'
              className={`${INPUT_CLS} font-mono text-[11px]`}
            />
            {jsonRejected.length > 0 && (
              <div className="rounded-lg border border-[#f5d08a] bg-[#fffbeb] p-3 text-[11px] text-[#92400e] space-y-1">
                <p className="font-semibold">Rejected entries ({jsonRejected.length}):</p>
                {jsonRejected.map((r) => (
                  <p key={r.index}>
                    Row {r.index + 1}: {r.reason}
                  </p>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={importingJson || !jsonInput.trim()}
                onClick={() => void handleImportJson(false)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-3 text-xs font-semibold text-[#00749c] disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Validate &amp; Add to Queue</span>
              </button>
              <button
                type="button"
                disabled={importingJson || !jsonInput.trim()}
                onClick={() => void handleImportJson(true)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#00749c] px-3 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import &amp; Save All as Drafts</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Batch Progress & Actions */}
      {queue.length > 0 && (
        <div className="rounded-xl border border-[#dde6eb] bg-white p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#003b4f]">
                2. Generation Queue &amp; Progress
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                <span className="rounded border border-[#d7e1e7] bg-[#f7f9fa] px-2 py-0.5 text-[#003b4f]">
                  Total: {counts.total}
                </span>
                <span className="rounded border border-[#c8dce6] bg-[#f0f9fc] px-2 py-0.5 text-[#00749c]">
                  Generated: {counts.generated}
                </span>
                <span className="rounded border border-[#b7e2c8] bg-[#ebf7f0] px-2 py-0.5 text-[#0d653b]">
                  Saved Drafts: {counts.saved}
                </span>
                <span className="rounded border border-[#f5d08a] bg-[#fef3c7] px-2 py-0.5 text-[#92400e]">
                  Pending: {counts.pending}
                </span>
                {counts.failed > 0 && (
                  <span className="rounded border border-[#f4b4b4] bg-[#fee2e2] px-2 py-0.5 text-[#991b1b]">
                    Failed: {counts.failed}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {batchRunning ? (
                <button
                  type="button"
                  onClick={() => {
                    stopBatchRef.current = true;
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#991b1b] px-3.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Stop Batch</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!status?.configured || counts.pending + counts.failed === 0}
                    onClick={() => void runBatchGeneration(false)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#00749c] hover:bg-[#003b4f] px-4 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Generate {counts.pending + counts.failed}{' '}
                      {counts.total === 20 && counts.pending === 20 ? 'Blog Drafts' : 'Remaining Drafts'}
                    </span>
                  </button>
                  {counts.failed > 0 && (
                    <button
                      type="button"
                      disabled={!status?.configured}
                      onClick={() => void runBatchGeneration(true)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d97706] bg-[#fffbeb] px-3 text-xs font-semibold text-[#92400e] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retry Failed ({counts.failed})</span>
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                disabled={savingBatch || counts.generated === 0}
                onClick={() => void handleSaveAllSuccessful()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#003b4f] bg-white px-3.5 text-xs font-semibold text-[#003b4f] hover:bg-[#003b4f] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                {savingBatch ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Save All Successful Drafts ({counts.generated})</span>
              </button>

              {confirmClearAll ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#f4b4b4] bg-[#fee2e2] px-2 py-1 text-[11px]">
                  <span className="font-semibold text-[#991b1b]">Clear queue?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setQueue([]);
                      setConfirmClearAll(false);
                    }}
                    className="rounded bg-[#991b1b] px-2 py-0.5 font-semibold text-white cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="rounded border border-[#d1dde4] bg-white px-2 py-0.5 text-[#003b4f] cursor-pointer"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={batchRunning}
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#e6edf1] px-2.5 text-xs text-[#991b1b] hover:border-[#f4b4b4] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Queue</span>
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#57626c] tabular-nums">
              <span>{batchRunning ? 'Generating drafts sequentially…' : 'Queue progress'}</span>
              <span className="font-mono">{progressPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#e6edf1]">
              <div
                className="h-full bg-[#00749c] transition-all duration-300 motion-reduce:transition-none"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Queue Search / Filter / Sort */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#edf2f5] pt-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#57626c]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search generation queue"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter queue by title, slug, topic…"
                className={`${INPUT_CLS} pl-8`}
              />
            </div>
            <select
              aria-label="Filter queue by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-[#d1dde4] bg-white px-2.5 py-2 text-xs text-[#003b4f]"
            >
              <option value="all">All categories</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort queue"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-lg border border-[#d1dde4] bg-white px-2.5 py-2 text-xs text-[#003b4f]"
            >
              <option value="order">Plan order</option>
              <option value="title">Title (A–Z)</option>
              <option value="warnings">Warnings first</option>
            </select>
          </div>

          {/* Queue Items */}
          <div className="divide-y divide-[#edf2f5] rounded-xl border border-[#e6edf1]">
            {filteredQueue.map((entry) => {
              const warnings = entry.draft?.similarityWarnings ?? entry.topic.similarityWarnings;
              const flags = entry.draft?.verificationFlags ?? [];
              const displayTitle = entry.draft?.title || entry.topic.title;
              const displaySlug = entry.draft?.slug || entry.topic.slug;
              const displayCat = entry.draft?.category || entry.topic.category;
              const isRegen = regeneratingId === entry.localId;
              const isSaving = savingOneId === entry.localId;

              return (
                <div key={entry.localId} className="p-4 space-y-2.5 hover:bg-[#fafcfd]">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#57626c] tabular-nums">
                          #{entry.topic.order}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            entry.state === 'saved'
                              ? 'border-[#b7e2c8] bg-[#ebf7f0] text-[#0d653b]'
                              : entry.state === 'generated'
                                ? 'border-[#c8dce6] bg-[#f0f9fc] text-[#00749c]'
                                : entry.state === 'generating'
                                  ? 'border-[#00b2d4] bg-[#e6f9fd] text-[#003b4f]'
                                  : entry.state === 'failed'
                                    ? 'border-[#f4b4b4] bg-[#fee2e2] text-[#991b1b]'
                                    : 'border-[#f5d08a] bg-[#fef3c7] text-[#92400e]'
                          }`}
                        >
                          {entry.state === 'saved' ? 'Saved as Draft' : entry.state}
                        </span>
                        <span className="rounded border border-[#d7e1e7] bg-[#f7f9fa] px-2 py-0.5 text-[10px] text-[#003b4f]">
                          {displayCat}
                        </span>
                        {entry.draft?.readingTime && (
                          <span className="text-[11px] text-[#57626c]">{entry.draft.readingTime}</span>
                        )}
                      </div>

                      {entry.state === 'pending' || entry.state === 'failed' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          <input
                            type="text"
                            aria-label={`Edit title for topic ${entry.topic.order}`}
                            value={entry.topic.title}
                            onChange={(e) => updateTopicField(entry.localId, 'title', e.target.value)}
                            className={`${INPUT_CLS} font-semibold`}
                          />
                          <input
                            type="text"
                            aria-label={`Edit slug for topic ${entry.topic.order}`}
                            value={entry.topic.slug}
                            onChange={(e) => updateTopicField(entry.localId, 'slug', e.target.value)}
                            className={`${INPUT_CLS} font-mono text-[11px]`}
                          />
                        </div>
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-[#003b4f]">{displayTitle}</p>
                          <p className="font-mono text-[11px] text-[#57626c]">
                            /blog/{displaySlug}/ · {entry.draft?.relatedServicePath || entry.topic.relatedServicePath}
                          </p>
                        </>
                      )}

                      {entry.error && (
                        <p className="inline-flex items-center gap-1.5 text-xs text-[#991b1b]">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{entry.error}</span>
                        </p>
                      )}

                      {warnings.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {warnings.map((w, wi) => (
                            <span
                              key={wi}
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] ${
                                w.severity === 'error'
                                  ? 'border-[#f4b4b4] bg-[#fee2e2] text-[#991b1b]'
                                  : 'border-[#f5d08a] bg-[#fffbeb] text-[#92400e]'
                              }`}
                            >
                              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>{w.message}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {flags.length > 0 && (
                        <p className="text-[11px] text-[#92400e]">
                          <strong>Review notes:</strong> {flags[0]}
                          {flags.length > 1 ? ` (+${flags.length - 1} more)` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {entry.draft && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(entry.localId);
                            setModalMode('preview');
                            setRevisionNote('');
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#d1dde4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:border-[#00749c] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Preview &amp; Edit</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isRegen || batchRunning || !status?.configured}
                        onClick={() => void handleRegenerateSingle(entry)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#d1dde4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] hover:border-[#00749c] disabled:opacity-50 cursor-pointer"
                      >
                        {isRegen ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{entry.draft ? 'Regenerate' : 'Generate'}</span>
                      </button>

                      {entry.state === 'generated' && entry.draft && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveSingleDraft(entry)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#00749c] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#003b4f] disabled:opacity-50 cursor-pointer"
                        >
                          {isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Save Draft</span>
                        </button>
                      )}

                      {entry.state === 'saved' && entry.savedDoc && (
                        <button
                          type="button"
                          onClick={() => onOpenDraftInEditor(entry.savedDoc!)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#00749c] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#00749c] hover:bg-[#00749c] hover:text-white cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Open in Editor</span>
                        </button>
                      )}

                      {confirmRemoveId === entry.localId ? (
                        <span className="inline-flex items-center gap-1 rounded border border-[#f4b4b4] bg-[#fee2e2] px-1.5 py-1 text-[10px]">
                          <button
                            type="button"
                            onClick={() => {
                              setQueue((prev) => prev.filter((q) => q.localId !== entry.localId));
                              setConfirmRemoveId(null);
                            }}
                            className="font-semibold text-[#991b1b] cursor-pointer"
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className="text-[#003b4f] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Remove ${displayTitle} from queue`}
                          onClick={() => setConfirmRemoveId(entry.localId)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e6edf1] bg-white text-[#991b1b] hover:border-[#f4b4b4] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Preview / Edit Draft Modal */}
      {activeEntry && activeEntry.draft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview and edit AI draft"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#002430]/50 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#d7e1e7] bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf2f5] px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#00749c]">
                  Private Draft · Never Auto-Published
                </p>
                <h4 className="text-sm font-semibold text-[#003b4f] truncate">
                  {activeEntry.draft.title}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[#d7e1e7] bg-[#f7f9fa] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setModalMode('preview')}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      modalMode === 'preview' ? 'bg-white text-[#003b4f]' : 'text-[#57626c]'
                    }`}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('edit')}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      modalMode === 'edit' ? 'bg-white text-[#003b4f]' : 'text-[#57626c]'
                    }`}
                  >
                    Edit Fields
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Close draft modal"
                  onClick={() => setEditingId(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d7e1e7] text-[#003b4f] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeEntry.draft.verificationFlags.length > 0 && (
                <div className="rounded-xl border border-[#f5d08a] bg-[#fffbeb] p-3 text-xs text-[#92400e] space-y-1">
                  <p className="font-semibold">Editorial verification flags before publishing:</p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {activeEntry.draft.verificationFlags.map((flag, idx) => (
                      <li key={idx}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}

              {modalMode === 'preview' ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#e6edf1] bg-[#f7f9fa] p-4 space-y-1.5 text-xs">
                    <p>
                      <strong className="text-[#003b4f]">Slug:</strong>{' '}
                      <span className="font-mono">/blog/{activeEntry.draft.slug}/</span>
                    </p>
                    <p>
                      <strong className="text-[#003b4f]">SEO Title:</strong>{' '}
                      {activeEntry.draft.metaTitle}
                    </p>
                    <p>
                      <strong className="text-[#003b4f]">Meta Description:</strong>{' '}
                      {activeEntry.draft.description}
                    </p>
                    <p>
                      <strong className="text-[#003b4f]">Quick Answer:</strong>{' '}
                      {activeEntry.draft.summaryAnswer}
                    </p>
                    <p>
                      <strong className="text-[#003b4f]">Author:</strong>{' '}
                      {activeEntry.draft.author} · {activeEntry.draft.readingTime}
                    </p>
                    {activeEntry.draft.imagePrompt && (
                      <div className="mt-2 rounded-lg border border-[#d7e1e7] bg-white p-2.5 flex items-start justify-between gap-2">
                        <div className="text-[11px] text-[#57626c]">
                          <strong className="text-[#003b4f]">Image Prompt Brief:</strong>{' '}
                          {activeEntry.draft.imagePrompt}
                        </div>
                        <button
                          type="button"
                          onClick={() => void navigator.clipboard?.writeText(activeEntry.draft!.imagePrompt)}
                          title="Copy image prompt"
                          className="shrink-0 rounded border border-[#d1dde4] p-1 text-[#00749c] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="prose-like max-w-none">{renderSafePreviewLines(activeEntry.draft.bodyMarkdown)}</div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-[#003b4f]">Title</span>
                      <input
                        type="text"
                        value={activeEntry.draft.title}
                        onChange={(e) => updateDraftField(activeEntry.localId, { title: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-[#003b4f]">Slug</span>
                      <input
                        type="text"
                        value={activeEntry.draft.slug}
                        onChange={(e) => updateDraftField(activeEntry.localId, { slug: e.target.value })}
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-[#003b4f]">SEO Meta Title</span>
                      <input
                        type="text"
                        value={activeEntry.draft.metaTitle}
                        onChange={(e) => updateDraftField(activeEntry.localId, { metaTitle: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-[#003b4f]">Category</span>
                      <input
                        type="text"
                        value={activeEntry.draft.category}
                        onChange={(e) => updateDraftField(activeEntry.localId, { category: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </label>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-[#003b4f]">Meta Description</span>
                    <textarea
                      rows={2}
                      value={activeEntry.draft.description}
                      onChange={(e) => updateDraftField(activeEntry.localId, { description: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-[#003b4f]">Featured Image Alt Text</span>
                    <input
                      type="text"
                      value={activeEntry.draft.featuredImageAlt}
                      onChange={(e) => updateDraftField(activeEntry.localId, { featuredImageAlt: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold text-[#003b4f]">Markdown Body</span>
                    <textarea
                      rows={12}
                      value={activeEntry.draft.bodyMarkdown}
                      onChange={(e) => updateDraftField(activeEntry.localId, { bodyMarkdown: e.target.value })}
                      className={`${INPUT_CLS} font-mono text-[11px] leading-relaxed`}
                    />
                  </label>
                </div>
              )}

              {status?.configured && (
                <div className="rounded-xl border border-[#e6edf1] bg-[#f7f9fa] p-3 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="Optional revision note (e.g. Add more detail on UK WCAG testing)…"
                    className={INPUT_CLS}
                  />
                  <button
                    type="button"
                    disabled={regeneratingId === activeEntry.localId}
                    onClick={() => void handleRegenerateSingle(activeEntry, revisionNote)}
                    className="inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#00749c] bg-white px-3 text-xs font-semibold text-[#00749c] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Regenerate Article</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2f5] bg-[#f7f9fa] px-5 py-3">
              <span className="text-[11px] text-[#57626c]">
                Saved articles remain private drafts. Publish individually via <strong>Make Publish</strong>.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="rounded-lg border border-[#d1dde4] bg-white px-3 py-1.5 text-xs font-semibold text-[#003b4f] cursor-pointer"
                >
                  Close
                </button>
                {activeEntry.state === 'generated' && (
                  <button
                    type="button"
                    disabled={savingOneId === activeEntry.localId}
                    onClick={() => void handleSaveSingleDraft(activeEntry)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save Draft to CMS</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
