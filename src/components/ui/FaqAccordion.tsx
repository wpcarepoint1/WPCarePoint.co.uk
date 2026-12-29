import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, ChevronDown, ChevronsUpDown, Search, X } from 'lucide-react';
import type { FaqEntry } from '../../data/homepageData';

interface FaqAccordionProps {
  items: FaqEntry[];
  onNavigatePath?: (path: string) => void;
}

export function FaqAccordion({ items, onNavigatePath }: FaqAccordionProps) {
  const accordionInstanceId = `wpc-faq-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [openIds, setOpenIds] = useState<string[]>(() =>
    items[0]?.id ? [items[0].id] : []
  );
  const [query, setQuery] = useState('');
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return items;
    return items.filter(
      (item) =>
        item.question.toLowerCase().includes(normalizedQuery) ||
        item.answer.toLowerCase().includes(normalizedQuery)
    );
  }, [items, normalizedQuery]);

  const allVisibleOpen =
    filteredItems.length > 0 &&
    filteredItems.every((item) => openIds.includes(item.id));

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    if (allVisibleOpen) {
      const visibleSet = new Set(filteredItems.map((i) => i.id));
      setOpenIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setOpenIds((prev) => {
        const merged = new Set(prev);
        for (const item of filteredItems) merged.add(item.id);
        return Array.from(merged);
      });
    }
  };

  const handleTriggerKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const count = filteredItems.length;
    if (count === 0) return;

    let targetIndex = -1;
    if (event.key === 'ArrowDown') targetIndex = (idx + 1) % count;
    else if (event.key === 'ArrowUp') targetIndex = (idx - 1 + count) % count;
    else if (event.key === 'Home') targetIndex = 0;
    else if (event.key === 'End') targetIndex = count - 1;

    if (targetIndex >= 0) {
      event.preventDefault();
      triggerRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <div className="space-y-5">
      {items.length > 3 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#57626c]"
              aria-hidden="true"
            />
            <input
              type="search"
              maxLength={120}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter questions (e.g. WooCommerce, backups, staging)..."
              aria-label="Filter frequently asked questions"
              className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-white pl-10 pr-10 py-2 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear FAQ search"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#57626c] hover:text-[#003b4f] hover:bg-[#f2f7f9] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 px-1 sm:px-0">
            <span
              role="status"
              aria-live="polite"
              className="text-xs font-mono text-[#57626c] tabular-nums whitespace-nowrap"
            >
              {filteredItems.length} / {items.length} shown
            </span>
            <button
              type="button"
              aria-pressed={allVisibleOpen}
              onClick={handleToggleAll}
              disabled={filteredItems.length === 0}
              className="inline-flex items-center gap-1.5 min-h-[44px] rounded-xl border border-[#dde6eb] bg-white hover:border-[#00749c] hover:text-[#00749c] px-4 py-2 text-xs font-semibold text-[#003b4f] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{allVisibleOpen ? 'Collapse All' : 'Expand All'}</span>
            </button>
          </div>
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-[#dde6eb] bg-white p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#003b4f]">
            No questions matched "{query}".
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="inline-flex items-center justify-center min-h-[44px] rounded-full bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-5 py-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] focus-visible:ring-offset-2"
          >
            Show all questions
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item, idx) => {
            const isOpen = openIds.includes(item.id);
            const num = String(idx + 1).padStart(2, '0');
            const triggerId = `${accordionInstanceId}-trigger-${item.id}`;
            const panelId = `${accordionInstanceId}-panel-${item.id}`;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
                  isOpen
                    ? 'border-[#00749c]/45 bg-[#f4f8fa] shadow-[0_10px_28px_-20px_rgba(0,59,79,0.2)]'
                    : 'border-[#dde6eb] bg-white hover:border-[#b9ccd6]'
                }`}
              >
                <button
                  id={triggerId}
                  ref={(el) => {
                    triggerRefs.current[idx] = el;
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  onKeyDown={(e) => handleTriggerKeyDown(e, idx)}
                  className="group w-full min-h-[64px] px-5 sm:px-7 py-4 sm:py-5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00749c]"
                >
                  <span className="flex items-baseline gap-4 min-w-0">
                    <span
                      aria-hidden="true"
                      className={`text-xs font-mono font-semibold tabular-nums shrink-0 transition-colors ${
                        isOpen ? 'text-[#00749c]' : 'text-[#57626c] group-hover:text-[#00749c]'
                      }`}
                    >
                      {num}
                    </span>
                    <span
                      className={`text-base sm:text-[17px] font-semibold leading-snug transition-colors ${
                        isOpen ? 'text-[#003b4f]' : 'text-[#003b4f] group-hover:text-[#00749c]'
                      }`}
                    >
                      {item.question}
                    </span>
                  </span>
                  <span
                    className={`h-9 w-9 rounded-full border shrink-0 inline-flex items-center justify-center transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.34,1.35,0.64,1)] ${
                      isOpen
                        ? 'border-[#003b4f] bg-[#003b4f] text-white rotate-180'
                        : 'border-[#dde6eb] bg-[#f7f9fa] text-[#00749c] group-hover:border-[#00749c] group-hover:bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className="wpc-accordion-grid"
                  data-open={isOpen ? 'true' : 'false'}
                >
                  <div className="wpc-accordion-inner">
                    <div className="px-5 sm:pl-[4rem] sm:pr-14 pb-5 sm:pb-6 text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed space-y-3">
                      <p>{item.answer}</p>
                      {item.linkLabel && item.linkHref && (
                        <div>
                          <a
                            href={item.linkHref}
                            onClick={(e) => {
                              if (onNavigatePath && item.linkHref?.startsWith('/')) {
                                e.preventDefault();
                                onNavigatePath(item.linkHref);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                          >
                            <span>{item.linkLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
