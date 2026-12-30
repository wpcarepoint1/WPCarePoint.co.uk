import { type FormEvent, type ReactNode, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Mail,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  getFirstTouchAttribution,
  mapPathToCareBotService,
} from '../../lib/marketingAttribution';
import { reportConversionEvent } from '../../lib/visitorTelemetry';
import { buildProjectEnquiryHref } from '../../lib/serviceMatcher';
import { CAREBOT_COPY, CAREBOT_SERVICE_OPTIONS } from './carebot.config';
import type { CareBotMessageItem } from './carebot.types';

interface CareBotMessageProps {
  message: CareBotMessageItem;
  currentPath?: string;
  loading: boolean;
  onNavigatePath: (path: string) => void;
  onFollowUpClick: (question: string) => void;
  onRetry: (payload: string) => void;
}

function renderFormattedInline(text: string): ReactNode[] {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#003b4f]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function renderSafeMessageText(text: string): ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return null;
        if (/^[-•*]\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span
                className="mt-2 w-1.5 h-1.5 rounded-full bg-[#00749c] shrink-0"
                aria-hidden="true"
              />
              <span>{renderFormattedInline(line.replace(/^[-•*]\s+/, ''))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedInline(line)}</p>;
      })}
    </div>
  );
}

export function CareBotMessage({
  message,
  currentPath = '/',
  loading,
  onNavigatePath,
  onFollowUpClick,
  onRetry,
}: CareBotMessageProps) {
  const isUser = message.role === 'user';

  const [leadOpen, setLeadOpen] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadWebsite, setLeadWebsite] = useState('');
  const [leadService, setLeadService] = useState(() => {
    const mapped = mapPathToCareBotService(currentPath);
    return CAREBOT_SERVICE_OPTIONS.includes(mapped) ? mapped : CAREBOT_SERVICE_OPTIONS[0];
  });
  const [leadDesc, setLeadDesc] = useState('');
  const [leadConsent, setLeadConsent] = useState(false);
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSuccessRef, setLeadSuccessRef] = useState<string | null>(null);
  const leadSubmittingRef = useRef(false);

  const handleLeadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (leadSubmittingRef.current || leadBusy) return;
    leadSubmittingRef.current = true;
    setLeadError(null);
    setLeadBusy(true);

    try {
      const attribution = getFirstTouchAttribution();
      const res = await fetch('/api/carebot/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: leadName,
          email: leadEmail,
          websiteUrl: leadWebsite,
          service: leadService,
          description: leadDesc,
          consent: leadConsent,
          region: 'uk',
          sourcePage: currentPath,
          ...(attribution ? { attribution } : {}),
        }),
      });
      const data = (await res.json()) as {
        reference?: string;
        error?: string;
      };
      if (!res.ok || !data.reference) {
        setLeadError(
          data.error || 'Could not submit your enquiry. Please check the fields and consent box.'
        );
      } else {
        reportConversionEvent(currentPath, 'carebot_enquiry_submitted');
        setLeadSuccessRef(data.reference);
        setLeadOpen(false);
      }
    } catch {
      setLeadError('Network issue prevented submission. Please email wpcarepoint@gmail.com.');
    } finally {
      leadSubmittingRef.current = false;
      setLeadBusy(false);
    }
  };

  if (isUser) {
    return (
      <div className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-[#00749c] text-white px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-xs">
        {message.text}
      </div>
    );
  }

  return (
    <div className="self-start max-w-[92%] space-y-2">
      <div
        className={`rounded-2xl rounded-bl-sm border px-3.5 py-2.5 shadow-xs ${
          message.blockedBySecurityPolicy
            ? 'border-amber-200 bg-amber-50/70 text-[#2e2e2e]'
            : message.isError
            ? 'border-rose-200 bg-rose-50/70 text-[#2e2e2e]'
            : 'border-[#d4e0e6] bg-white text-[#2e2e2e]'
        }`}
      >
        {message.blockedBySecurityPolicy && (
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 mb-1">
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Public Information Scope</span>
          </div>
        )}

        {renderSafeMessageText(message.text)}

        {message.isError && message.retryPayload && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => onRetry(message.retryPayload || '')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{CAREBOT_COPY.retryLabel}</span>
            </button>
          </div>
        )}

        {/* Verified Public Citations */}
        {message.citations && message.citations.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-[#e8eff3] flex flex-wrap gap-1.5">
            {message.citations.map((cite) => (
              <button
                key={cite.routePath}
                type="button"
                onClick={() => onNavigatePath(cite.routePath)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4e0e6] bg-[#f7f9fa] hover:bg-[#e8f4f8] hover:border-[#00749c] px-2.5 py-1 text-[11px] font-semibold text-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <span>{cite.title}</span>
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        {/* Human Handover & Consented Lead Capture */}
        {(message.offerHumanHandover || message.offerLeadCapture || message.isError) &&
          !message.blockedBySecurityPolicy && (
            <div className="mt-2.5 pt-2 border-t border-[#e8eff3] space-y-2">
              <p className="text-[11px] font-semibold text-[#003b4f] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#00749c]" aria-hidden="true" />
                <span>{CAREBOT_COPY.handoverHeading}</span>
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onNavigatePath(
                      message.handoverDetails?.contactPath &&
                        message.handoverDetails.contactPath !== '/contact/'
                        ? message.handoverDetails.contactPath
                        : buildProjectEnquiryHref({
                            mode: 'enquiry',
                            sourcePage: currentPath,
                          })
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#00749c]/40 bg-[#f2f8fa] hover:bg-[#e1f1f6] px-2.5 py-1.5 text-[11px] font-semibold text-[#003b4f] transition-colors cursor-pointer"
                >
                  <span>Start Project Brief</span>
                  <ArrowUpRight className="w-3 h-3 text-[#00749c]" aria-hidden="true" />
                </button>

                <a
                  href={`mailto:${message.handoverDetails?.email || 'wpcarepoint@gmail.com'}?subject=${encodeURIComponent(
                    'WPCarePoint Service Enquiry'
                  )}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4e0e6] bg-white hover:bg-[#f7f9fa] px-2.5 py-1.5 text-[11px] font-semibold text-[#00749c] transition-colors"
                >
                  <Mail className="w-3 h-3" aria-hidden="true" />
                  <span>{message.handoverDetails?.email || 'wpcarepoint@gmail.com'}</span>
                </a>

                {!leadSuccessRef && (
                  <button
                    type="button"
                    onClick={() => setLeadOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <span>{CAREBOT_COPY.leadButtonLabel}</span>
                  </button>
                )}
              </div>

              {leadSuccessRef && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 flex items-start gap-2">
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    {CAREBOT_COPY.leadSuccessPrefix}{' '}
                    <strong className="font-mono">{leadSuccessRef}</strong>. You can
                    also follow up at{' '}
                    <a
                      href="mailto:wpcarepoint@gmail.com"
                      className="underline font-semibold"
                    >
                      wpcarepoint@gmail.com
                    </a>
                    .
                  </span>
                </div>
              )}

              {leadOpen && !leadSuccessRef && (
                <form
                  onSubmit={handleLeadSubmit}
                  className="rounded-xl border border-[#c8d8e0] bg-[#f7f9fa] p-3 space-y-2 text-xs"
                >
                  <p className="font-semibold text-[#003b4f]">{CAREBOT_COPY.leadTitle}</p>

                  {leadError && (
                    <p className="text-rose-700 font-medium">{leadError}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="Your name *"
                      aria-label="Your name"
                      className="rounded-lg border border-[#c8d8e0] bg-white px-2.5 py-1.5 text-xs text-[#003b4f]"
                    />
                    <input
                      type="email"
                      required
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="Email address *"
                      aria-label="Email address"
                      className="rounded-lg border border-[#c8d8e0] bg-white px-2.5 py-1.5 text-xs text-[#003b4f]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="url"
                      value={leadWebsite}
                      onChange={(e) => setLeadWebsite(e.target.value)}
                      placeholder="Website URL (optional)"
                      aria-label="Website URL"
                      className="rounded-lg border border-[#c8d8e0] bg-white px-2.5 py-1.5 text-xs text-[#003b4f]"
                    />
                    <select
                      value={leadService}
                      onChange={(e) => setLeadService(e.target.value)}
                      aria-label="Selected service"
                      className="rounded-lg border border-[#c8d8e0] bg-white px-2.5 py-1.5 text-xs text-[#003b4f]"
                    >
                      {CAREBOT_SERVICE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    required
                    rows={2}
                    value={leadDesc}
                    onChange={(e) => setLeadDesc(e.target.value)}
                    placeholder="Briefly describe your site goals, issue, or timeline *"
                    aria-label="Project or issue description"
                    className="w-full rounded-lg border border-[#c8d8e0] bg-white px-2.5 py-1.5 text-xs text-[#003b4f]"
                  />

                  <label className="flex items-start gap-2 text-[11px] text-[#2e2e2e] cursor-pointer">
                    <input
                      type="checkbox"
                      required
                      checked={leadConsent}
                      onChange={(e) => setLeadConsent(e.target.checked)}
                      className="mt-0.5 rounded border-[#00749c]"
                    />
                    <span>{CAREBOT_COPY.leadConsentText}</span>
                  </label>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setLeadOpen(false)}
                      className="px-2.5 py-1 rounded-lg border border-[#c8d8e0] bg-white text-[#4a6572] font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={leadBusy}
                      className="px-3 py-1 rounded-lg bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {leadBusy ? 'Sending…' : CAREBOT_COPY.leadSubmitLabel}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
      </div>

      {/* Follow-up suggestions */}
      {message.suggestedFollowUps && message.suggestedFollowUps.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pl-0.5">
          {message.suggestedFollowUps.map((followUp) => (
            <button
              key={followUp}
              type="button"
              disabled={loading}
              onClick={() => onFollowUpClick(followUp)}
              className="text-left rounded-xl border border-[#d4e0e6] bg-[#f7f9fa] hover:bg-[#e8f4f8] hover:border-[#00749c] px-2.5 py-1 text-[11px] font-medium text-[#003b4f] transition-colors cursor-pointer"
            >
              {followUp}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
