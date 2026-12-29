import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  Check,
  Database,
  FileCode2,
  Gauge,
  Globe,
  HardDriveDownload,
  Layers,
  Lock,
  Palette,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  ShoppingCart,
  Type,
  UserCheck,
  Webhook,
  type LucideIcon,
} from 'lucide-react';
import type { ServiceDiagramType } from './serviceVisualTheme';

interface DiagramNode {
  id: string;
  step: string;
  label: string;
  shortTag: string;
  detail: string;
  checks: string[];
  icon: LucideIcon;
}

const DIAGRAM_DATA: Record<Exclude<ServiceDiagramType, 'brand-token-system'>, DiagramNode[]> = {
  'architecture-layers': [
    {
      id: 'layer-content',
      step: '01',
      label: 'Semantic Content & Blocks',
      shortTag: 'Editorial Control',
      detail:
        'Clean Gutenberg blocks or component-driven templates let your team edit pages safely without fragile page-builder wrappers.',
      checks: ['Structured heading hierarchy (H1–H3)', 'Mobile-first responsive layouts', 'Reusable section patterns'],
      icon: Layers,
    },
    {
      id: 'layer-performance',
      step: '02',
      label: 'Speed & Asset Delivery',
      shortTag: 'Core Web Vitals',
      detail:
        'Lean CSS/JS bundles, properly sized AVIF/WebP imagery, and explicit aspect ratios keep layout shift near zero on mobile.',
      checks: ['Reserved media dimensions', 'Lean third-party script loading', 'Optimised web font delivery'],
      icon: Gauge,
    },
    {
      id: 'layer-schema',
      step: '03',
      label: 'Accessibility & Schema',
      shortTag: 'WCAG · JSON-LD',
      detail:
        'Keyboard-friendly controls, high-contrast colour tokens, and validated structured data help both people and search engines.',
      checks: ['WCAG 2.2 AA contrast & focus states', 'Service, Breadcrumb & FAQ schema', 'Clean canonical URL routing'],
      icon: Globe,
    },
    {
      id: 'layer-handover',
      step: '04',
      label: 'Security & Ownership',
      shortTag: 'Client Owned',
      detail:
        'Domains, hosting accounts, source repositories, and written handover documentation stay cleanly in your business name.',
      checks: ['Zero proprietary agency lock-in', 'Staging verification prior to launch', 'Practical editorial documentation'],
      icon: ShieldCheck,
    },
  ],
  'speed-waterfall': [
    {
      id: 'spd-media',
      step: '01',
      label: 'Images & Hero Media',
      shortTag: 'LCP · CLS',
      detail:
        'Largest hero visuals are prioritised, compressed into AVIF/WebP with responsive srcset variants, and given explicit dimensions.',
      checks: ['Eager hero loading & fetch priority', 'Lazy loading for below-the-fold media', 'Zero stretched or shifting boxes'],
      icon: Layers,
    },
    {
      id: 'spd-scripts',
      step: '02',
      label: 'CSS & JavaScript Payloads',
      shortTag: 'INP Responsiveness',
      detail:
        'Blocking stylesheets, bloated page-builder assets, and unnecessary plugin scripts are trimmed or deferred safely.',
      checks: ['Audit of heavy third-party widgets', 'Reduced main-thread script contention', 'Clean critical rendering path'],
      icon: FileCode2,
    },
    {
      id: 'spd-db',
      step: '03',
      label: 'Database & Server TTFB',
      shortTag: 'Backend Latency',
      detail:
        'Autoloaded wp_options bloat, slow SQL queries, and PHP bottlenecks are diagnosed so every uncached page responds cleanly.',
      checks: ['Autoload table inspection', 'Safe WooCommerce cache exclusions', 'Object cache & PHP configuration review'],
      icon: Database,
    },
    {
      id: 'spd-verify',
      step: '04',
      label: 'Staging & Regression Check',
      shortTag: 'Safe Verification',
      detail:
        'Every optimisation runs on isolated staging first, verifying forms, navigation, and checkout flows before production rollout.',
      checks: ['Functional form & basket checks', 'Mobile layout stability verification', 'Honest before/after diagnostic summary'],
      icon: Gauge,
    },
  ],
  'commerce-checkout': [
    {
      id: 'ec-catalogue',
      step: '01',
      label: 'Catalogue & Filtering',
      shortTag: 'HPOS Ready',
      detail:
        'Product taxonomies, variable attributes, and mobile filtering stay crisp and responsive even as your SKU count grows.',
      checks: ['Structured Product & Offer markup', 'Fast responsive product galleries', 'Clean URLs for categories & filters'],
      icon: Layers,
    },
    {
      id: 'ec-basket',
      step: '02',
      label: 'Dynamic Basket Layer',
      shortTag: 'Cache Excluded',
      detail:
        'Cart fragments, session cookies, and live shipping calculations are explicitly excluded from page caching to prevent stale totals.',
      checks: ['Accurate GBP (£) & UK VAT totals', 'Zero stale cached basket errors', 'Clear stock & delivery messaging'],
      icon: ShoppingCart,
    },
    {
      id: 'ec-checkout',
      step: '03',
      label: 'UK SCA Checkout',
      shortTag: 'Stripe · Payments',
      detail:
        'Streamlined mobile checkout supports Strong Customer Authentication (SCA), clear validation feedback, and minimal friction.',
      checks: ['3D Secure / SCA payment handoffs', 'Accessible form error states', 'TLS-secured checkout endpoints'],
      icon: Lock,
    },
    {
      id: 'ec-orders',
      step: '04',
      label: 'Order Hooks & Fulfilment',
      shortTag: 'Reliable Sync',
      detail:
        'Completed orders trigger clean webhooks to fulfilment, accounting, or CRM tools with idempotency and error alerting.',
      checks: ['HPOS order table compatibility', 'Verified transactional email delivery', 'Staging test order validation'],
      icon: Webhook,
    },
  ],
  'automation-pipeline': [
    {
      id: 'auto-input',
      step: '01',
      label: 'Enquiry / Event Trigger',
      shortTag: 'Inbound Capture',
      detail:
        'Validated web forms, consultation bookings, or API webhooks initiate the workflow with strict input sanitisation.',
      checks: ['Schema validation on incoming payloads', 'Spam & abuse rate-limit protection', 'Minimal UK GDPR data collection'],
      icon: Globe,
    },
    {
      id: 'auto-secure',
      step: '02',
      label: 'Server-Side Routing',
      shortTag: 'Secret Isolation',
      detail:
        'API keys, OAuth tokens, and business rules live strictly on the server—never exposed inside browser JavaScript bundles.',
      checks: ['Environment-scoped credentials', 'Retry logic & failure logging', 'Explicit webhook signature checks'],
      icon: Server,
    },
    {
      id: 'auto-sync',
      step: '03',
      label: 'CRM & Tool Sync',
      shortTag: 'Structured API',
      detail:
        'Cleanly formatted records sync to CRMs, finance apps, or internal trackers without fragile copy-paste spreadsheets.',
      checks: ['Consistent field mapping', 'Duplicate-safe upsert behaviour', 'Alerting on third-party timeouts'],
      icon: Webhook,
    },
    {
      id: 'auto-human',
      step: '04',
      label: 'Human Review & Sign-Off',
      shortTag: 'Oversight First',
      detail:
        'Customer-facing communications and sensitive decisions stay under human review rather than unmonitored automation.',
      checks: ['Clear audit trail of workflow actions', 'Manual override always available', 'Plain-English escalation rules'],
      icon: UserCheck,
    },
  ],
  'care-safety-loop': [
    {
      id: 'care-backup',
      step: '01',
      label: 'Off-Site Backup',
      shortTag: 'Recovery Point',
      detail:
        'Before any core, theme, or plugin change begins, files and databases are backed up outside your primary web server.',
      checks: ['Separate off-site archive storage', 'Database & media snapshot verification', 'Tested restore procedure'],
      icon: HardDriveDownload,
    },
    {
      id: 'care-staging',
      step: '02',
      label: 'Isolated Staging Update',
      shortTag: 'Zero Live Risk',
      detail:
        'Updates and compatibility fixes are applied inside a private staging copy so visitors never see broken layouts or PHP errors.',
      checks: ['Core, theme & plugin changelog review', 'PHP compatibility verification', 'Isolated from search indexing'],
      icon: Layers,
    },
    {
      id: 'care-qa',
      step: '03',
      label: 'Visual & Functional QA',
      shortTag: 'Manual Checks',
      detail:
        'Key user journeys—navigation, enquiry forms, mobile rendering, and checkout—are checked after updates are applied.',
      checks: ['Key page visual inspection', 'Console & PHP error log checks', 'Form & checkout sanity verification'],
      icon: ShieldCheck,
    },
    {
      id: 'care-deploy',
      step: '04',
      label: 'Controlled Release',
      shortTag: 'Rollback Ready',
      detail:
        'Verified updates promote to live traffic with a clean rollback path and concise written summary of what changed.',
      checks: ['Post-deploy uptime verification', 'Clear written change log', 'Rapid rollback archive retained'],
      icon: RefreshCw,
    },
  ],
  'search-entity-flow': [
    {
      id: 'seo-crawl',
      step: '01',
      label: 'Crawl & Index Hygiene',
      shortTag: 'Technical Base',
      detail:
        'Clean sitemaps, canonical tags, redirect hygiene, and logical URL depth ensure search bots spend time on valuable pages.',
      checks: ['Zero broken internal links or loops', 'Single canonical URL per page', 'Clean robots.txt & sitemap parity'],
      icon: Search,
    },
    {
      id: 'seo-schema',
      step: '02',
      label: 'Entity & Schema Clarity',
      shortTag: 'AIO / GEO Ready',
      detail:
        'Accurate JSON-LD markup connects your organisation, services, FAQs, and British English copy into machine-readable clarity.',
      checks: ['Service, Breadcrumb & FAQ schema', 'Factual plain-English definitions', 'Consistent NAP & entity references'],
      icon: Globe,
    },
    {
      id: 'seo-speed',
      step: '03',
      label: 'UX & Mobile Speed',
      shortTag: 'SXO Signals',
      detail:
        'Fast loading, balanced typography, clear headings, and intuitive navigation keep UK visitors engaged from search click to action.',
      checks: ['Balanced H1–H3 content hierarchy', 'Fast mobile image & font delivery', 'Accessible contrast & tap targets'],
      icon: Gauge,
    },
    {
      id: 'seo-action',
      step: '04',
      label: 'Qualified Enquiry Path',
      shortTag: 'Conversion Flow',
      detail:
        'Every key landing page guides readers naturally toward relevant scoping, consultation booking, or direct email contact.',
      checks: ['Contextual consultation deep-links', 'First-party privacy-safe attribution', 'Zero fabricated ranking promises'],
      icon: ArrowRight,
    },
  ],
};

function BrandTokenSystemPreview() {
  const [tab, setTab] = useState<'palette' | 'typography' | 'rhythm'>('palette');

  const swatches = [
    { name: 'Deep Teal', hex: '#003b4f', role: 'Headings & Dark Surfaces', contrast: 'AAA on White' },
    { name: 'Primary Teal', hex: '#00749c', role: 'Actions & Key Links', contrast: 'AA on White' },
    { name: 'Cyan Accent', hex: '#00b2d4', role: 'Interactive Highlights', contrast: 'Dark Surface Accent' },
    { name: 'Slate Mist', hex: '#f7f9fa', role: 'Alternating Section Canvas', contrast: 'Soft Structural Base' },
  ];

  const [selectedSwatch, setSelectedSwatch] = useState(swatches[0]);

  return (
    <div className="rounded-2xl border border-[#dde6eb] bg-white overflow-hidden">
      <div className="px-5 sm:px-7 py-4 bg-[#f7f9fa] border-b border-[#dde6eb] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#003b4f]">
          <Palette className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
          <span>Interactive Brand System Specimen</span>
        </div>
        <div
          role="group"
          aria-label="Brand token specimen view"
          className="inline-flex items-center gap-1 rounded-xl border border-[#dde6eb] bg-white p-1"
        >
          {(
            [
              { id: 'palette', label: 'Colour Tokens' },
              { id: 'typography', label: 'Type Scale' },
              { id: 'rhythm', label: 'Grid & Spacing' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                tab === item.id
                  ? 'bg-[#003b4f] text-white'
                  : 'text-[#57626c] hover:text-[#003b4f]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {tab === 'palette' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {swatches.map((swatch) => {
                const isActive = selectedSwatch.hex === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedSwatch(swatch)}
                    className={`group text-left rounded-xl border p-2.5 transition-[border-color,background-color] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                      isActive
                        ? 'border-[#003b4f] bg-[#f7f9fa]'
                        : 'border-[#dde6eb] bg-white hover:border-[#00749c]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="block h-14 w-full rounded-lg border border-black/10 transition-transform duration-200 group-hover:scale-[1.02]"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span className="block text-xs font-semibold text-[#003b4f] mt-2">
                      {swatch.name}
                    </span>
                    <span className="block text-[11px] font-mono text-[#57626c]">
                      {swatch.hex}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 pt-5 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-[#e9eff2] space-y-2">
              <p className="text-xs font-mono font-semibold text-[#00749c]">
                {selectedSwatch.hex} · {selectedSwatch.contrast}
              </p>
              <h4 className="text-lg font-semibold text-[#003b4f]">
                {selectedSwatch.name}
              </h4>
              <p className="text-sm text-[#2e2e2e] leading-relaxed">
                Primary usage: {selectedSwatch.role}. Every UI pairing is mapped as a CSS token so brand updates cascade predictably across WordPress blocks and custom web apps.
              </p>
            </div>
          </div>
        )}

        {tab === 'typography' && (
          <div className="divide-y divide-[#e9eff2]">
            <div className="pb-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <p className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#003b4f]">
                Display Heading
              </p>
              <span className="text-xs font-mono text-[#57626c] inline-flex items-center gap-1.5">
                <Type className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                Plus Jakarta Sans · Tight tracking
              </span>
            </div>
            <div className="py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <p className="text-base sm:text-lg text-[#2e2e2e]">
                Clear, readable body copy designed for calm scannability across UK mobile and desktop screens.
              </p>
              <span className="text-xs font-mono text-[#57626c] shrink-0">
                DM Sans · 16px / 1.6
              </span>
            </div>
            <div className="pt-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <p className="text-xs font-mono font-semibold text-[#00749c] tabular-nums">
                01 · 02 · 03 · 04
              </p>
              <span className="text-xs font-mono text-[#57626c]">
                JetBrains Mono · Tabular numerals
              </span>
            </div>
          </div>
        )}

        {tab === 'rhythm' && (
          <div className="space-y-4">
            <p className="text-sm text-[#2e2e2e] max-w-2xl leading-relaxed">
              Consistent 8-point spacing cadence keeps cards, headlines, and interactive controls aligned smoothly from narrow mobile screens to wide desktop displays.
            </p>
            <div className="grid grid-cols-12 gap-2 pt-2" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 rounded-md bg-[#00749c]/10 border border-[#00749c]/25 flex items-center justify-center text-[10px] font-mono text-[#003b4f]"
                >
                  {i + 1}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs font-mono text-[#57626c]">
              <span>12-column responsive layout grid</span>
              <span>8px spacing rhythm · Balanced touch targets</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ServiceVisualDiagramProps {
  type: ServiceDiagramType;
  eyebrow: string;
  title: string;
  description: string;
  tone?: 'light' | 'dark';
}

export function ServiceVisualDiagram({
  type,
  eyebrow,
  title,
  description,
  tone = 'light',
}: ServiceVisualDiagramProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabIdPrefix = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  if (type === 'brand-token-system') {
    return (
      <div className="mb-12">
        <div className="max-w-2xl mb-6">
          <p className="text-xs font-semibold text-[#00749c]">{eyebrow}</p>
          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#003b4f] mt-1.5 text-balance">
            {title}
          </h3>
          <p className="text-sm sm:text-[15px] text-[#57626c] mt-2 leading-relaxed">
            {description}
          </p>
        </div>
        <BrandTokenSystemPreview />
      </div>
    );
  }

  const nodes = DIAGRAM_DATA[type];
  const activeNode = nodes[activeIndex] ?? nodes[0];
  const ActiveIcon = activeNode.icon;
  const isDark = tone === 'dark';

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = nodes.length;
    if (count === 0) return;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveIndex(nextIndex);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      className={`mb-12 rounded-3xl border overflow-hidden ${
        isDark
          ? 'border-white/15 bg-[#002e3e]/75 text-white'
          : 'border-[#dde6eb] bg-white shadow-[0_18px_40px_-28px_rgba(0,59,79,0.18)]'
      }`}
    >
      {/* Header */}
      <div
        className={`px-6 sm:px-8 pt-6 sm:pt-7 pb-5 border-b flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 ${
          isDark ? 'border-white/10' : 'border-[#e9eff2] bg-[#f7f9fa]'
        }`}
      >
        <div className="max-w-2xl">
          <p
            className={`text-xs font-semibold ${
              isDark ? 'text-[#5ce1f7]' : 'text-[#00749c]'
            }`}
          >
            {eyebrow}
          </p>
          <h3
            className={`text-xl sm:text-2xl font-semibold tracking-tight mt-1 text-balance ${
              isDark ? 'text-white' : 'text-[#003b4f]'
            }`}
          >
            {title}
          </h3>
        </div>
        <p
          className={`text-xs sm:text-sm max-w-sm leading-relaxed ${
            isDark ? 'text-white/85' : 'text-[#57626c]'
          }`}
        >
          {description}
        </p>
      </div>

      {/* Connected Interactive Pipeline */}
      <div className="p-6 sm:p-8 space-y-6">
        <div className="relative">
          {/* Desktop connecting rail */}
          <div
            aria-hidden="true"
            className={`hidden md:block absolute top-[26px] left-8 right-8 h-[2px] rounded-full overflow-hidden ${
              isDark ? 'bg-white/15' : 'bg-[#dde6eb]'
            }`}
          >
            <div
              className="wpc-process-progress h-full w-full bg-gradient-to-r from-[#00749c] via-[#00b2d4] to-[#5ce1f7]"
              style={{
                transform: `scaleX(${(activeIndex + 1) / Math.max(1, nodes.length)})`,
              }}
            />
          </div>

          <div
            role="tablist"
            aria-label={title}
            className="relative grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4"
          >
            {nodes.map((node, idx) => {
              const Icon = node.icon;
              const isSelected = idx === activeIndex;
              const isPast = idx < activeIndex;
              const tabId = `${tabIdPrefix}-tab-${node.id}`;
              const panelId = `${tabIdPrefix}-panel-${node.id}`;
              return (
                <button
                  key={node.id}
                  id={tabId}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={panelId}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`group text-left rounded-2xl border p-4 transition-[border-color,background-color,box-shadow,transform] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] ${
                    isDark
                      ? isSelected
                        ? 'border-[#00b2d4] bg-white/[0.11] -translate-y-0.5'
                        : 'border-white/12 bg-white/[0.035] hover:border-white/30 hover:bg-white/[0.065]'
                      : isSelected
                        ? 'border-[#00749c] bg-[#f2f8fa] shadow-[0_10px_24px_-18px_rgba(0,116,156,0.45)] -translate-y-0.5'
                        : 'border-[#dde6eb] bg-white hover:border-[#00749c]/55 hover:bg-[#f7f9fa]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`h-10 w-10 rounded-xl inline-flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-[#00749c] text-white'
                          : isPast
                            ? isDark
                              ? 'bg-[#00b2d4]/25 text-[#5ce1f7]'
                              : 'bg-[#e3f2f7] text-[#00749c]'
                            : isDark
                              ? 'bg-white/10 text-white/80'
                              : 'bg-[#f7f9fa] text-[#57626c] group-hover:text-[#00749c]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isSelected
                          ? isDark
                            ? 'text-[#5ce1f7]'
                            : 'text-[#00749c]'
                          : isDark
                            ? 'text-white/80'
                            : 'text-[#57626c]'
                      }`}
                    >
                      {node.step}
                    </span>
                  </div>
                  <span
                    className={`block text-sm font-semibold mt-3 leading-snug ${
                      isDark ? 'text-white' : 'text-[#003b4f]'
                    }`}
                  >
                    {node.label}
                  </span>
                  <span
                    className={`block text-xs mt-1 ${
                      isDark ? 'text-white/80' : 'text-[#57626c]'
                    }`}
                  >
                    {node.shortTag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Stage Detail Panel */}
        <div
          key={activeNode.id}
          id={`${tabIdPrefix}-panel-${activeNode.id}`}
          role="tabpanel"
          aria-labelledby={`${tabIdPrefix}-tab-${activeNode.id}`}
          tabIndex={0}
          className={`wpc-panel-enter pt-6 border-t grid grid-cols-1 lg:grid-cols-12 gap-6 items-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00b2d4] rounded-xl ${
            isDark ? 'border-white/10' : 'border-[#e9eff2]'
          }`}
        >
          <div className="lg:col-span-7 flex items-start gap-4">
            <div
              className={`h-11 w-11 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                isDark ? 'bg-[#00b2d4]/20 text-[#5ce1f7]' : 'bg-[#003b4f] text-[#5ce1f7]'
              }`}
            >
              <ActiveIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p
                className={`text-xs font-mono font-semibold tabular-nums ${
                  isDark ? 'text-[#5ce1f7]' : 'text-[#00749c]'
                }`}
              >
                Stage {activeNode.step} · {activeNode.shortTag}
              </p>
              <h4
                className={`text-lg font-semibold mt-1 ${
                  isDark ? 'text-white' : 'text-[#003b4f]'
                }`}
              >
                {activeNode.label}
              </h4>
              <p
                className={`text-sm mt-2 leading-relaxed max-w-xl ${
                  isDark ? 'text-white/80' : 'text-[#2e2e2e]'
                }`}
              >
                {activeNode.detail}
              </p>
            </div>
          </div>

          <ul className="lg:col-span-5 space-y-2.5 lg:pt-1">
            {activeNode.checks.map((check) => (
              <li
                key={check}
                className={`flex items-start gap-2.5 text-sm leading-snug ${
                  isDark ? 'text-white/90' : 'text-[#2e2e2e]'
                }`}
              >
                <Check
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    isDark ? 'text-[#5ce1f7]' : 'text-[#00749c]'
                  }`}
                  aria-hidden="true"
                />
                <span>{check}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
