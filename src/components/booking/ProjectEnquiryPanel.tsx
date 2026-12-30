import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BOOKING_SERVICE_OPTIONS, type ConsultationTrack } from '../../data/bookingPageData';
import { PREFERRED_PLATFORM_OPTIONS } from '../../data/technologySolutionsData';
import { getFirstTouchAttribution } from '../../lib/marketingAttribution';
import {
  PROJECT_REQUIREMENT_CATEGORIES,
  isProjectRequirementCategoryId,
  matchProjectServices,
  type MatchedServiceRecommendation,
  type ProjectRequirementCategoryId,
} from '../../lib/serviceMatcher';
import { prefetchRoute } from '../../routeLoader';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { SpotlightCard } from '../ui/SpotlightCard';

export interface ProjectEnquiryHandoffContext {
  enquiryRef: string;
  clientName: string;
  clientEmail: string;
  company: string;
  websiteUrl: string;
  serviceInterest: string;
  platformPreference: string;
  recommendedTrackId: ConsultationTrack['id'];
  summaryNotes: string;
}

interface ProjectEnquiryPanelProps {
  contactEmail: string;
  initialSourcePage?: string;
  initialService?: string;
  initialPlatform?: string;
  initialCategory?: string;
  initialTechnology?: string;
  onNavigatePath: (path: string) => void;
  onContinueToBooking: (handoff: ProjectEnquiryHandoffContext) => void;
}

const TIMEFRAME_OPTIONS = [
  'Flexible / Exploratory',
  'As soon as possible',
  'Within 1 month',
  '1–3 months',
  '3+ months',
] as const;

const BUDGET_RANGE_OPTIONS = [
  'Not sure yet — looking for scoping advice',
  'Under £1,500',
  '£1,500 – £3,500',
  '£3,500 – £7,500',
  '£7,500 – £15,000',
  '£15,000+',
] as const;

export function ProjectEnquiryPanel({
  contactEmail,
  initialSourcePage,
  initialService,
  initialPlatform,
  initialCategory,
  initialTechnology,
  onNavigatePath,
  onContinueToBooking,
}: ProjectEnquiryPanelProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [selectedCategories, setSelectedCategories] = useState<ProjectRequirementCategoryId[]>(() => {
    if (initialCategory && isProjectRequirementCategoryId(initialCategory)) {
      return [initialCategory];
    }
    return [];
  });
  const [objectives, setObjectives] = useState(() =>
    initialTechnology ? `Interested in using ${initialTechnology}. ` : ''
  );
  const [requiredFunctionality, setRequiredFunctionality] = useState('');
  const [serviceInterest, setServiceInterest] = useState(initialService || '');
  const [platformPreference, setPlatformPreference] = useState(
    initialPlatform || PREFERRED_PLATFORM_OPTIONS[0]
  );
  const [existingWebsiteUrl, setExistingWebsiteUrl] = useState('');
  const [timeframe, setTimeframe] = useState<string>(TIMEFRAME_OPTIONS[0]);
  const [budgetRange, setBudgetRange] = useState<string>(BUDGET_RANGE_OPTIONS[0]);
  const [additionalInfo, setAdditionalInfo] = useState('');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [region, setRegion] = useState('United Kingdom');
  const [consentChecked, setConsentChecked] = useState(false);
  const [websiteConfirm, setWebsiteConfirm] = useState('');

  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    enquiryRef: string;
    notificationStatus: string;
    message: string;
    recommendedServices: MatchedServiceRecommendation[];
    recommendedTrackId: ConsultationTrack['id'];
    recommendedBookingService: string;
  } | null>(null);
  const submittingRef = useRef(false);

  const liveMatch = useMemo(
    () =>
      matchProjectServices({
        categories: selectedCategories,
        description: [serviceInterest, objectives, requiredFunctionality, initialTechnology || '']
          .filter(Boolean)
          .join(' '),
        platformPreference:
          platformPreference !== PREFERRED_PLATFORM_OPTIONS[0] ? platformPreference : '',
        sourcePage: initialSourcePage,
        limit: 4,
      }),
    [selectedCategories, serviceInterest, objectives, requiredFunctionality, platformPreference, initialSourcePage, initialTechnology]
  );

  const resolvedServiceLabel =
    serviceInterest || liveMatch.recommendedBookingService || BOOKING_SERVICE_OPTIONS[0];

  const toggleCategory = (id: ProjectRequirementCategoryId) => {
    setStepError(null);
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 6)
    );
  };

  const handleStep1Next = () => {
    if (selectedCategories.length === 0 && objectives.trim().length < 8) {
      setStepError(
        'Please select at least one project requirement or write a brief sentence about what you need.'
      );
      return;
    }
    setStepError(null);
    if (!serviceInterest) {
      setServiceInterest(liveMatch.recommendedBookingService);
    }
    setStep(2);
  };

  const handleStep2Next = () => {
    setStepError(null);
    setStep(3);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;
    setStepError(null);

    if (clientName.trim().length < 2) {
      setStepError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setStepError('Please enter a valid email address.');
      return;
    }
    if (!consentChecked) {
      setStepError(
        'Please tick the consent box so WPCarePoint can store and review your project enquiry.'
      );
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const attribution = getFirstTouchAttribution();
      const res = await fetch('/api/public/project-enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: clientName.trim(),
          email: clientEmail.trim(),
          businessName: businessName.trim(),
          region: region.trim(),
          serviceInterest: resolvedServiceLabel,
          projectCategories: selectedCategories,
          platformPreference:
            platformPreference !== PREFERRED_PLATFORM_OPTIONS[0] ? platformPreference : '',
          existingWebsiteUrl: existingWebsiteUrl.trim(),
          objectives: objectives.trim(),
          requiredFunctionality: requiredFunctionality.trim(),
          timeframe,
          budgetRange:
            budgetRange === BUDGET_RANGE_OPTIONS[0] ? '' : budgetRange,
          additionalInfo: additionalInfo.trim(),
          sourcePage: initialSourcePage || '/book-appointment/',
          consent: consentChecked,
          websiteConfirm,
          ...(attribution ? { attribution } : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        enquiryRef?: string;
        notificationStatus?: string;
        message?: string;
        error?: string;
        recommendedServices?: MatchedServiceRecommendation[];
        recommendedTrackId?: ConsultationTrack['id'];
        recommendedBookingService?: string;
      };

      if (!res.ok || !data.ok || !data.enquiryRef) {
        setStepError(
          data.error ||
            'Could not record your project enquiry right now. Please check your details and try again.'
        );
        return;
      }

      setSubmittedResult({
        enquiryRef: data.enquiryRef,
        notificationStatus: data.notificationStatus || 'not_configured',
        message:
          data.message ||
          `Enquiry ${data.enquiryRef} has been recorded for review.`,
        recommendedServices: data.recommendedServices || liveMatch.services,
        recommendedTrackId: data.recommendedTrackId || liveMatch.recommendedTrackId,
        recommendedBookingService:
          data.recommendedBookingService || resolvedServiceLabel,
      });
    } catch {
      setStepError(
        `A network issue prevented submission. Please try again or email ${contactEmail}.`
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    const handoff: ProjectEnquiryHandoffContext = {
      enquiryRef: submittedResult.enquiryRef,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      company: businessName.trim(),
      websiteUrl: existingWebsiteUrl.trim(),
      serviceInterest: submittedResult.recommendedBookingService,
      platformPreference:
        platformPreference !== PREFERRED_PLATFORM_OPTIONS[0] ? platformPreference : '',
      recommendedTrackId: submittedResult.recommendedTrackId,
      summaryNotes: [
        objectives.trim(),
        requiredFunctionality.trim() ? `Key functionality: ${requiredFunctionality.trim()}` : '',
        timeframe ? `Timeframe: ${timeframe}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    };

    return (
      <SpotlightCard className="wpc-studio-card rounded-3xl border border-[#b4dfee] bg-white p-7 sm:p-10 shadow-[0_24px_54px_-28px_rgba(0,59,79,0.2)]">
        <BorderBeam durationSec={9} />
        <div className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-11 w-11 rounded-2xl bg-[#e7f7ef] border border-[#b3e4cc] text-[#0d653b] inline-flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                Project Brief Recorded · {submittedResult.enquiryRef}
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#003b4f] mt-0.5">
                Thank you — your project requirements are saved.
              </h2>
            </div>
          </div>

          <p className="text-sm sm:text-[15px] text-[#2e2e2e] leading-relaxed">
            {submittedResult.message}
          </p>

          {submittedResult.notificationStatus === 'not_configured' && (
            <div className="rounded-2xl border border-[#f6dc9c] bg-[#fef6e4] px-4 py-3 text-xs text-[#704400] leading-relaxed">
              <strong>Heads up:</strong> Automated email alerts are not enabled in this environment. Your enquiry is stored safely in our intake queue under{' '}
              <strong className="font-mono">{submittedResult.enquiryRef}</strong>. If your request is time-sensitive, you can also email{' '}
              <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Project Enquiry ${submittedResult.enquiryRef}`)}`} className="underline font-semibold">
                {contactEmail}
              </a>.
            </div>
          )}

          <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] p-5 space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
              Matched Services for Your Brief
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {submittedResult.recommendedServices.slice(0, 4).map((svc) => (
                <a
                  key={svc.routePath}
                  href={svc.routePath}
                  onMouseEnter={() => prefetchRoute(svc.routePath)}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(svc.routePath);
                  }}
                  className="group rounded-xl border border-[#dde6eb] bg-white hover:border-[#00749c] p-3.5 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#003b4f] group-hover:text-[#00749c] flex items-center justify-between gap-2">
                      <span>{svc.title}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#00749c]" aria-hidden="true" />
                    </p>
                    <p className="text-xs text-[#57626c] mt-1 leading-relaxed">
                      {svc.whyRelevant}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => onContinueToBooking(handoff)}
              className="group pr-3 pl-5"
            >
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Continue to UK Consultation Booking</span>
              <span
                aria-hidden="true"
                className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform group-hover:translate-x-0.5"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => {
                setSubmittedResult(null);
                setStep(1);
              }}
            >
              Start Another Brief
            </Button>
          </div>
          <p className="text-xs text-[#57626c]">
            Booking a slot from here automatically links to <span className="font-mono font-semibold">{submittedResult.enquiryRef}</span> so you never submit duplicate details.
          </p>
        </div>
      </SpotlightCard>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* Left: 3-step Guided Brief Form */}
      <div className="lg:col-span-7">
        <SpotlightCard className="wpc-studio-card rounded-3xl border border-[#dde6eb] bg-white p-6 sm:p-8 shadow-[0_20px_44px_-26px_rgba(0,59,79,0.16)] space-y-6">
          {/* Progress indicator */}
          <div className="flex items-center justify-between gap-2 pb-5 border-b border-[#e9eff2]">
            {([
              { id: 1 as const, label: '1. Requirements' },
              { id: 2 as const, label: '2. Project Context' },
              { id: 3 as const, label: '3. Contact & Consent' },
            ]).map((item) => {
              const active = step === item.id;
              const completed = step > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id < step) {
                      setStepError(null);
                      setStep(item.id);
                    }
                  }}
                  className={`flex-1 min-h-[40px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                    active
                      ? 'border-[#00749c] bg-[#e6f5fa] text-[#003b4f]'
                      : completed
                        ? 'border-[#b3e4cc] bg-[#e7f7ef] text-[#0d653b] cursor-pointer'
                        : 'border-[#e9eff2] bg-[#f7f9fa] text-[#57626c] cursor-default'
                  }`}
                >
                  {completed && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {stepError && (
            <div
              role="alert"
              className="rounded-xl border border-[#f5c2c7] bg-[#fdf2f3] p-3.5 text-xs text-[#842029] flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{stepError}</span>
            </div>
          )}

          {initialSourcePage && initialSourcePage !== '/book-appointment/' && (
            <div className="rounded-xl border border-[#d4e0e6] bg-[#f2f8fa] px-3.5 py-2 text-xs text-[#003b4f] flex items-center gap-2">
              <Compass className="h-3.5 w-3.5 text-[#00749c] shrink-0" aria-hidden="true" />
              <span>
                Enquiry started from <span className="font-mono font-semibold">{initialSourcePage}</span>
                {initialTechnology ? ` · Technology: ${initialTechnology}` : ''}
              </span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Step 1 · What are you looking to build or improve?
                </p>
                <h2 className="text-xl sm:text-2xl font-semibold text-[#003b4f] mt-1">
                  Select your project requirements
                </h2>
                <p className="text-xs sm:text-sm text-[#57626c] mt-1">
                  Choose one or more categories — we match relevant WPCarePoint services live on the right.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PROJECT_REQUIREMENT_CATEGORIES.map((cat) => {
                  const selected = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleCategory(cat.id)}
                      className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                        selected
                          ? 'border-[#00749c] bg-[#f0f9fc] shadow-[0_8px_20px_-14px_rgba(0,116,156,0.45)]'
                          : 'border-[#dde6eb] bg-[#f7f9fa] hover:border-[#00749c]/60 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs sm:text-[13px] font-semibold text-[#003b4f] leading-snug">
                          {cat.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`h-4 w-4 rounded-full border shrink-0 mt-0.5 inline-flex items-center justify-center ${
                            selected
                              ? 'border-[#00749c] bg-[#00749c] text-white'
                              : 'border-[#b9ccd6] bg-white'
                          }`}
                        >
                          {selected && <Check className="h-2.5 w-2.5" />}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#57626c] mt-1 leading-relaxed">
                        {cat.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="enquiry-objectives"
                  className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                >
                  Briefly describe your project goals or issue
                </label>
                <textarea
                  id="enquiry-objectives"
                  rows={3}
                  maxLength={1800}
                  value={objectives}
                  onChange={(e) => setObjectives(e.target.value)}
                  placeholder="Example: We need to rebuild our service website, integrate online bookings, and improve page speed for UK visitors."
                  className="w-full rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={handleStep1Next}
                  className="group pr-3 pl-5"
                >
                  <span>Next: Project Context</span>
                  <span
                    aria-hidden="true"
                    className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform group-hover:translate-x-0.5"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Step 2 · Technical Context (Optional Details Welcome)
                </p>
                <h2 className="text-xl sm:text-2xl font-semibold text-[#003b4f] mt-1">
                  Share platform, functionality & timeline
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="enquiry-service"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Primary Service Focus
                  </label>
                  <select
                    id="enquiry-service"
                    value={resolvedServiceLabel}
                    onChange={(e) => setServiceInterest(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2.5 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  >
                    {BOOKING_SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="enquiry-platform"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Preferred Platform / Technology
                  </label>
                  <select
                    id="enquiry-platform"
                    value={platformPreference}
                    onChange={(e) => setPlatformPreference(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2.5 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  >
                    {PREFERRED_PLATFORM_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="enquiry-website"
                  className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                >
                  Existing Website URL <span className="font-normal text-[#57626c]">(optional)</span>
                </label>
                <input
                  id="enquiry-website"
                  type="url"
                  maxLength={300}
                  value={existingWebsiteUrl}
                  onChange={(e) => setExistingWebsiteUrl(e.target.value)}
                  placeholder="https://example.co.uk"
                  className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="enquiry-functionality"
                  className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                >
                  Key Functionality or Integrations <span className="font-normal text-[#57626c]">(optional)</span>
                </label>
                <textarea
                  id="enquiry-functionality"
                  rows={2}
                  maxLength={1200}
                  value={requiredFunctionality}
                  onChange={(e) => setRequiredFunctionality(e.target.value)}
                  placeholder="e.g. Stripe payments, booking calendar, CRM sync, multi-language pages, role-based portal..."
                  className="w-full rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="enquiry-timeframe"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Desired Timeframe
                  </label>
                  <select
                    id="enquiry-timeframe"
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2.5 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  >
                    {TIMEFRAME_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="enquiry-budget"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Indicative Budget <span className="font-normal text-[#57626c]">(optional)</span>
                  </label>
                  <select
                    id="enquiry-budget"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3 py-2.5 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  >
                    {BUDGET_RANGE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="enquiry-additional"
                  className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                >
                  Additional Notes <span className="font-normal text-[#57626c]">(optional)</span>
                </label>
                <textarea
                  id="enquiry-additional"
                  rows={2}
                  maxLength={1200}
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  placeholder="Anything else helpful for scoping — hosting, compliance constraints, or links."
                  className="w-full rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Back</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={handleStep2Next}
                  className="group pr-3 pl-5"
                >
                  <span>Next: Your Details</span>
                  <span
                    aria-hidden="true"
                    className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform group-hover:translate-x-0.5"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                  Step 3 · Contact Details & Privacy Consent
                </p>
                <h2 className="text-xl sm:text-2xl font-semibold text-[#003b4f] mt-1">
                  Submit your structured project enquiry
                </h2>
              </div>

              {/* Hidden honeypot field for spam protection */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="enquiry-website-confirm">Leave this field blank</label>
                <input
                  id="enquiry-website-confirm"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteConfirm}
                  onChange={(e) => setWebsiteConfirm(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="enquiry-name"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Full Name <span className="text-[#00749c]">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={120}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. Alex Carter"
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enquiry-email"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Email Address <span className="text-[#00749c]">*</span>
                  </label>
                  <input
                    id="enquiry-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={160}
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="name@company.co.uk"
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="enquiry-business"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Business / Organisation <span className="font-normal text-[#57626c]">(optional)</span>
                  </label>
                  <input
                    id="enquiry-business"
                    type="text"
                    autoComplete="organization"
                    maxLength={140}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Optional"
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enquiry-region"
                    className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                  >
                    Country / Region <span className="font-normal text-[#57626c]">(optional)</span>
                  </label>
                  <input
                    id="enquiry-region"
                    type="text"
                    maxLength={80}
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="United Kingdom"
                    className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-4 space-y-2 text-xs text-[#4f5d69] leading-relaxed">
                <p className="font-semibold text-[#003b4f] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
                  <span>How your enquiry is used</span>
                </p>
                <p>
                  We use these details solely to review your project requirements, match suitable WPCarePoint services, and respond to your enquiry. We do not sell data or trigger marketing lists.
                </p>
                <label className="flex items-start gap-2.5 pt-1 cursor-pointer text-[#003b4f]">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#b9ccd6] text-[#00749c] focus:ring-[#00749c]"
                  />
                  <span>
                    I consent to WPCarePoint storing and reviewing this project enquiry in order to respond with scoping guidance.
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => setStep(2)}
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Back</span>
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={submitting}
                  className="group pr-3 pl-5"
                >
                  <span>{submitting ? 'Submitting Brief...' : 'Submit Project Enquiry'}</span>
                  <span
                    aria-hidden="true"
                    className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center transition-transform group-hover:translate-x-0.5"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Button>
              </div>
            </form>
          )}
        </SpotlightCard>
      </div>

      {/* Right: Live Service Matcher Recommendations */}
      <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
        <div className="rounded-3xl border border-[#dde6eb] bg-white p-6 space-y-4 shadow-[0_18px_40px_-28px_rgba(0,59,79,0.2)]">
          <div className="flex items-start gap-3">
            <span className="h-9 w-9 rounded-xl bg-[#e6f5fa] border border-[#b4dfee] text-[#00749c] inline-flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                Smart Service Matcher
              </p>
              <h3 className="text-base font-semibold text-[#003b4f]">
                Recommended WPCarePoint Services
              </h3>
            </div>
          </div>

          <div className="space-y-2.5">
            {liveMatch.services.slice(0, 3).map((svc) => (
              <div
                key={svc.routePath}
                className="rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-3.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-[#003b4f]">
                    {svc.title}
                  </span>
                  <a
                    href={svc.routePath}
                    onMouseEnter={() => prefetchRoute(svc.routePath)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(svc.routePath);
                    }}
                    className="text-[11px] font-semibold text-[#00749c] hover:underline inline-flex items-center gap-0.5 shrink-0"
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
                <p className="text-[11px] text-[#57626c] leading-relaxed">
                  {svc.whyRelevant}
                </p>
                <p className="text-[10.5px] font-mono text-[#005f80]">
                  Options: {svc.platformOptions.slice(0, 3).join(' · ')}
                </p>
              </div>
            ))}
          </div>

          {liveMatch.recommendedPlatforms.length > 0 && (
            <div className="pt-3 border-t border-[#e9eff2] space-y-1.5">
              <p className="text-[11px] font-semibold text-[#003b4f] flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#00749c]" aria-hidden="true" />
                <span>Suitable platform options to discuss</span>
              </p>
              <p className="text-xs text-[#57626c] leading-relaxed">
                {liveMatch.recommendedPlatforms.join(', ')}
              </p>
            </div>
          )}

          <div className="pt-3 border-t border-[#e9eff2] flex flex-wrap gap-3 text-xs font-semibold">
            {liveMatch.exploreTechnologySolutions && (
              <a
                href="/technology-solutions/"
                onMouseEnter={() => prefetchRoute('/technology-solutions/')}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath('/technology-solutions/');
                }}
                className="text-[#00749c] hover:underline inline-flex items-center gap-1"
              >
                <span>Technology Solutions</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <a
              href="/portfolio/"
              onMouseEnter={() => prefetchRoute('/portfolio/')}
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/portfolio/');
              }}
              className="text-[#00749c] hover:underline inline-flex items-center gap-1"
            >
              <span>View Portfolio Hub</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-4 text-xs text-[#57626c] leading-relaxed">
          Prefer to speak directly? Switch to <strong className="text-[#003b4f]">Book a UK Consultation Slot</strong> above or email{' '}
          <a href={`mailto:${contactEmail}`} className="font-semibold text-[#00749c] underline">
            {contactEmail}
          </a>
          . No fixed quotes are guessed before scoping.
        </div>
      </aside>
    </div>
  );
}
