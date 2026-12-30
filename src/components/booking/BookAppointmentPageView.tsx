import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Globe,
  Mail,
  RefreshCw,
  ShieldCheck,
  Video,
} from 'lucide-react';
import {
  BOOKING_CHANNEL_OPTIONS,
  BOOKING_PAGE_DATA,
  BOOKING_SERVICE_OPTIONS,
  CONSULTATION_TRACKS,
  type ConsultationTrack,
} from '../../data/bookingPageData';
import { PREFERRED_PLATFORM_OPTIONS } from '../../data/technologySolutionsData';
import { BRAND_INFO } from '../../data/homepageData';
import { STUDIO_IMAGES, buildImageObjectJsonLd } from '../../data/imageSeoData';
import { useSiteContent } from '../../context/SiteContentContext';
import type {
  AppointmentDoc,
  AppointmentSlotDoc,
  BookingChannel,
  BookingScheduleDoc,
} from '../../lib/adminTypes';
import {
  addDaysToIso,
  buildAppointmentIcs,
  buildFallbackSchedule,
  buildGoogleCalendarUrl,
  createPublicBooking,
  formatUkDisplayDate,
  formatUkShortDate,
  getIsoWeekday,
  getMonthGridDays,
  getUkTodayIso,
  isTimeSlotSelectable,
  loadBookingAvailability,
  loadLocalConfirmedBookings,
} from '../../lib/bookingService';
import { reportConversionEvent } from '../../lib/visitorTelemetry';
import { applyRouteSeo } from '../../utils/routeSeo';
import { FadeInUpOnScroll, Reveal, StaggerItem } from '../MotionPrimitives';
import { AnimatedCopyButton } from '../ui/AnimatedCopyButton';
import { BorderBeam } from '../ui/BorderBeam';
import { Button } from '../ui/Button';
import { FaqAccordion } from '../ui/FaqAccordion';
import { ResponsivePicture } from '../ui/ResponsivePicture';
import { SectionHeading } from '../ui/SectionHeading';
import { SpotlightCard } from '../ui/SpotlightCard';
import {
  ProjectEnquiryPanel,
  type ProjectEnquiryHandoffContext,
} from './ProjectEnquiryPanel';

interface BookAppointmentPageViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function BookAppointmentPageView({
  onNavigateHome,
  onNavigatePath,
}: BookAppointmentPageViewProps) {
  const { brand } = useSiteContent();
  const contactEmail = brand.email || BRAND_INFO.email;

  const ukTodayIso = useMemo(() => getUkTodayIso(), []);
  const initialMonthParts = useMemo(() => {
    const [y, m] = ukTodayIso.split('-').map(Number);
    return { year: y || 2026, month: (m || 1) - 1 };
  }, [ukTodayIso]);

  const [calendarYear, setCalendarYear] = useState(initialMonthParts.year);
  const [calendarMonth, setCalendarMonth] = useState(initialMonthParts.month);
  const [schedule, setSchedule] = useState<BookingScheduleDoc>(buildFallbackSchedule);
  const [slotsByKey, setSlotsByKey] = useState<Record<string, AppointmentSlotDoc>>({});
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilityNotice, setAvailabilityNotice] = useState<string | null>(null);

  const [selectedTrackId, setSelectedTrackId] =
    useState<ConsultationTrack['id']>('project-scoping');
  const [selectedChannel, setSelectedChannel] =
    useState<BookingChannel>('Google Meet Video Call');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [company, setCompany] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [serviceInterest, setServiceInterest] = useState<string>(
    BOOKING_SERVICE_OPTIONS[0]
  );
  const [preferredPlatform, setPreferredPlatform] = useState<string>(
    PREFERRED_PLATFORM_OPTIONS[0]
  );
  const [notes, setNotes] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const [journeyMode, setJourneyMode] = useState<'booking' | 'enquiry'>('booking');
  const [linkedEnquiryRef, setLinkedEnquiryRef] = useState<string>('');
  const [enquirySourcePage, setEnquirySourcePage] = useState<string>('/book-appointment/');
  const [enquiryCategory, setEnquiryCategory] = useState<string>('');
  const [enquiryTechnology, setEnquiryTechnology] = useState<string>('');

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentDoc | null>(null);
  const [recentBookings, setRecentBookings] = useState<AppointmentDoc[]>([]);
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const submittingRef = useRef(false);
  const bookingStartedRef = useRef(false);

  const markBookingStarted = useCallback(() => {
    if (bookingStartedRef.current) return;
    bookingStartedRef.current = true;
    reportConversionEvent('/book-appointment/', 'booking_started');
  }, []);

  // Safely apply ?track= and ?service= query parameters when arriving from homepage/service CTAs.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const trackParam = params.get('track')?.trim().toLowerCase();
    const serviceParam = params.get('service')?.trim().toLowerCase();

    if (trackParam) {
      const matchedTrack = CONSULTATION_TRACKS.find((t) => t.id === trackParam);
      if (matchedTrack) {
        setSelectedTrackId(matchedTrack.id);
        if (!serviceParam) {
          setServiceInterest(matchedTrack.recommendedService);
        }
      }
    }
    if (serviceParam) {
      const matchedService = BOOKING_SERVICE_OPTIONS.find(
        (opt) => opt.toLowerCase() === serviceParam
      );
      if (matchedService) {
        setServiceInterest(matchedService);
      }
    }
    const platformParam = params.get('platform')?.trim().toLowerCase();
    if (platformParam) {
      const matchedPlatform = PREFERRED_PLATFORM_OPTIONS.find((opt) =>
        opt.toLowerCase().includes(platformParam)
      );
      if (matchedPlatform) {
        setPreferredPlatform(matchedPlatform);
      }
    }
    const modeParam = params.get('mode')?.trim().toLowerCase();
    if (modeParam === 'enquiry' || modeParam === 'brief') {
      setJourneyMode('enquiry');
    }
    const sourceParam = params.get('source')?.trim();
    if (
      sourceParam &&
      sourceParam.startsWith('/') &&
      !sourceParam.startsWith('//') &&
      !sourceParam.startsWith('/69admin') &&
      !sourceParam.startsWith('/api/')
    ) {
      setEnquirySourcePage(sourceParam.split('?')[0].split('#')[0]);
    }
    const categoryParam = params.get('category')?.trim().toLowerCase();
    if (categoryParam) {
      setEnquiryCategory(categoryParam);
    }
    const techParam = params.get('technology')?.trim();
    if (techParam) {
      setEnquiryTechnology(techParam.slice(0, 80));
    }
  }, []);

  const selectedTrack = useMemo(
    () =>
      CONSULTATION_TRACKS.find((t) => t.id === selectedTrackId) ??
      CONSULTATION_TRACKS[1],
    [selectedTrackId]
  );

  const maxBookableDateIso = useMemo(
    () => addDaysToIso(ukTodayIso, schedule.leadDaysAhead || 30),
    [ukTodayIso, schedule.leadDaysAhead]
  );

  const isDateBookable = useCallback(
    (dateIso: string, activeSchedule: BookingScheduleDoc, activeSlots: Record<string, AppointmentSlotDoc>) => {
      if (!activeSchedule.enabled) return false;
      const maxIso = addDaysToIso(ukTodayIso, activeSchedule.leadDaysAhead || 30);
      if (dateIso < ukTodayIso || dateIso > maxIso) return false;
      if (activeSchedule.blockedDates.includes(dateIso)) return false;
      if (!activeSchedule.workingDays.includes(getIsoWeekday(dateIso))) return false;
      return activeSchedule.timeSlots.some(
        (slot) => isTimeSlotSelectable(dateIso, slot, activeSchedule, activeSlots).available
      );
    },
    [ukTodayIso]
  );

  const refreshAvailability = useCallback(async () => {
    setAvailabilityLoading(true);
    setAvailabilityNotice(null);
    const maxRangeIso = addDaysToIso(ukTodayIso, 90);
    const result = await loadBookingAvailability(ukTodayIso, maxRangeIso);
    setSchedule(result.schedule);
    setSlotsByKey(result.slotsByKey);
    if (result.fromCacheOrFallback) {
      setAvailabilityNotice(
        'Showing standard UK business hours. Live slot status will be confirmed on submission.'
      );
    }

    setSelectedDate((currentDate) => {
      if (
        currentDate &&
        isDateBookable(currentDate, result.schedule, result.slotsByKey)
      ) {
        return currentDate;
      }
      for (let offset = 0; offset <= (result.schedule.leadDaysAhead || 30); offset++) {
        const candidate = addDaysToIso(ukTodayIso, offset);
        if (isDateBookable(candidate, result.schedule, result.slotsByKey)) {
          return candidate;
        }
      }
      return '';
    });
    setAvailabilityLoading(false);
  }, [isDateBookable, ukTodayIso]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setRecentBookings(loadLocalConfirmedBookings());
    void refreshAvailability();

    applyRouteSeo({
      title: BOOKING_PAGE_DATA.metaTitle,
      description: BOOKING_PAGE_DATA.metaDescription,
      canonicalUrl: BOOKING_PAGE_DATA.canonicalUrl,
      image: STUDIO_IMAGES.ukBookingDesk,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: BOOKING_PAGE_DATA.metaTitle,
            url: BOOKING_PAGE_DATA.canonicalUrl,
            description: BOOKING_PAGE_DATA.metaDescription,
            inLanguage: 'en-GB',
            primaryImageOfPage: {
              '@id': `${BOOKING_PAGE_DATA.canonicalUrl}#primaryimage`,
            },
            potentialAction: {
              '@type': 'ReserveAction',
              target: {
                '@type': 'EntryPoint',
                urlTemplate: BOOKING_PAGE_DATA.canonicalUrl,
              },
              result: {
                '@type': 'Reservation',
                name: 'WordPress & WooCommerce Scoping Consultation',
              },
            },
          },
          buildImageObjectJsonLd(
            STUDIO_IMAGES.ukBookingDesk,
            BOOKING_PAGE_DATA.canonicalUrl
          ),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://wpcarepoint.co.uk/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Book an Appointment',
                item: BOOKING_PAGE_DATA.canonicalUrl,
              },
            ],
          },
          {
            '@type': 'FAQPage',
            mainEntity: BOOKING_PAGE_DATA.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          },
        ],
      },
    });
  }, [refreshAvailability]);

  // Keep selectedTime valid when date or slots change
  useEffect(() => {
    if (!selectedDate) {
      setSelectedTime('');
      return;
    }
    if (
      selectedTime &&
      isTimeSlotSelectable(selectedDate, selectedTime, schedule, slotsByKey).available
    ) {
      return;
    }
    const firstOpen = schedule.timeSlots.find(
      (slot) => isTimeSlotSelectable(selectedDate, slot, schedule, slotsByKey).available
    );
    setSelectedTime(firstOpen ?? '');
  }, [selectedDate, selectedTime, schedule, slotsByKey]);

  const monthCells = useMemo(
    () => getMonthGridDays(calendarYear, calendarMonth),
    [calendarYear, calendarMonth]
  );

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'UTC',
      month: 'long',
      year: 'numeric',
    }).format(new Date(Date.UTC(calendarYear, calendarMonth, 1)));
  }, [calendarYear, calendarMonth]);

  const canGoPrevMonth =
    calendarYear > initialMonthParts.year ||
    (calendarYear === initialMonthParts.year && calendarMonth > initialMonthParts.month);

  const maxMonthParts = useMemo(() => {
    const [y, m] = maxBookableDateIso.split('-').map(Number);
    return { year: y || 2026, month: (m || 1) - 1 };
  }, [maxBookableDateIso]);

  const canGoNextMonth =
    calendarYear < maxMonthParts.year ||
    (calendarYear === maxMonthParts.year && calendarMonth < maxMonthParts.month);

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (calendarMonth === 0) {
      setCalendarYear((y) => y - 1);
      setCalendarMonth(11);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    if (calendarMonth === 11) {
      setCalendarYear((y) => y + 1);
      setCalendarMonth(0);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const timeSlotStatuses = useMemo(() => {
    return schedule.timeSlots.map((slot) => ({
      time: slot,
      ...isTimeSlotSelectable(selectedDate || '1970-01-01', slot, schedule, slotsByKey),
    }));
  }, [schedule, selectedDate, slotsByKey]);

  const availableSlotCount = useMemo(
    () => timeSlotStatuses.filter((s) => s.available).length,
    [timeSlotStatuses]
  );

  const handleTrackSelect = (track: ConsultationTrack) => {
    markBookingStarted();
    setSelectedTrackId(track.id);
    setServiceInterest(track.recommendedService);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current) return;
    markBookingStarted();
    setFormError(null);

    if (!schedule.enabled) {
      setFormError(
        `Online booking is currently paused. Please email ${contactEmail} directly to arrange a consultation.`
      );
      return;
    }
    if (!selectedDate || !selectedTime) {
      setFormError('Please select an available UK date and time slot before confirming.');
      return;
    }
    if (!clientName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!clientEmail.trim()) {
      setFormError('Please enter your email address so we can send confirmation.');
      return;
    }
    if (!consentChecked) {
      setFormError(
        'Please confirm consent for WPCarePoint UK to contact you regarding this consultation.'
      );
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const booking = await createPublicBooking({
        date: selectedDate,
        time: selectedTime,
        durationMinutes: selectedTrack.durationMinutes,
        consultationType: selectedTrack.title,
        meetingChannel: selectedChannel,
        clientName,
        clientEmail,
        company,
        websiteUrl,
        serviceInterest,
        ...(linkedEnquiryRef ? { linkedEnquiryRef } : {}),
        notes:
          preferredPlatform && preferredPlatform !== PREFERRED_PLATFORM_OPTIONS[0]
            ? `Preferred platform/technology: ${preferredPlatform}${
                notes.trim() ? `\n\n${notes.trim()}` : ''
              }`
            : notes,
      });
      reportConversionEvent('/book-appointment/', 'booking_completed');
      setConfirmedBooking(booking);
      setRecentBookings(loadLocalConfirmedBookings());
      await refreshAvailability();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to confirm booking right now. Please try again.'
      );
      await refreshAvailability();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleDownloadIcs = (appointment: AppointmentDoc) => {
    const icsContent = buildAppointmentIcs(appointment);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appointment.bookingRef}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const confirmationSummaryText = useMemo(() => {
    if (!confirmedBooking) return '';
    return [
      `WPCarePoint UK Appointment Confirmed`,
      `Reference: ${confirmedBooking.bookingRef}`,
      `Date: ${formatUkDisplayDate(confirmedBooking.date)}`,
      `Time: ${confirmedBooking.time} UK Time (Europe/London)`,
      `Duration: ${confirmedBooking.durationMinutes} minutes`,
      `Session: ${confirmedBooking.consultationType}`,
      `Format: ${confirmedBooking.meetingChannel}`,
      `Service Focus: ${confirmedBooking.serviceInterest}`,
      `Client: ${confirmedBooking.clientName} (${confirmedBooking.clientEmail})`,
    ].join('\n');
  }, [confirmedBooking]);

  return (
    <article id="book-appointment">
      {/* Editorial Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f7f9fa] via-[#f7f9fa] to-white bg-architectural-grid border-b border-[#dde6eb]">
        <div
          aria-hidden="true"
          className="wpc-hero-glow pointer-events-none hidden lg:block absolute -top-20 right-[max(0rem,calc(50%-42rem))] h-[340px] w-[340px] rounded-full"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-10 sm:pb-14">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#57626c] mb-6"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex items-center min-h-[44px] text-[#57626c] hover:text-[#00749c] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#003b4f]" aria-current="page">
              Book an Appointment
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div
                style={{ '--wpc-hero-delay': '0ms' } as CSSProperties}
                className="wpc-hero-stagger inline-flex items-center gap-3"
              >
                <span aria-hidden="true" className="h-px w-6 bg-[#b9ccd6]" />
                <p className="text-xs font-mono font-semibold tracking-[0.12em] uppercase text-[#00749c]">
                  {BOOKING_PAGE_DATA.eyebrow}
                </p>
              </div>

              <h1
                className="wpc-hero-h1 font-semibold tracking-[-0.03em] text-[#003b4f] mt-3.5 text-balance"
                style={{
                  fontSize: 'clamp(2.1rem, 4vw, 3.35rem)',
                  lineHeight: 1.07,
                }}
              >
                {BOOKING_PAGE_DATA.headline}
              </h1>

              <p
                style={{ '--wpc-hero-delay': '70ms' } as CSSProperties}
                className="wpc-hero-stagger text-base sm:text-[18px] text-[#2e2e2e] mt-4 leading-relaxed max-w-2xl"
              >
                {BOOKING_PAGE_DATA.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="/contact/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/contact/');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#dde6eb] bg-white px-4 py-2.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                >
                  <Mail className="h-4 w-4 text-[#00749c] shrink-0" aria-hidden="true" />
                  <span>Prefer written email instead?</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateHome();
                  }}
                  className="group inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#57626c] hover:text-[#00749c] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] rounded-md"
                >
                  <ArrowLeft
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                  <span>Return to homepage</span>
                </a>
              </div>
            </div>

            <div
              style={{ '--wpc-hero-delay': '100ms' } as CSSProperties}
              className="wpc-hero-visual lg:col-span-6"
            >
              <ResponsivePicture
                asset={STUDIO_IMAGES.ukBookingDesk}
                priority="eager"
                aspectClass="aspect-[16/10]"
                sizes="(max-width: 1024px) 100vw, 50vw"
                figureClassName="group relative rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_20px_44px_-24px_rgba(0,59,79,0.22)]"
                captionClassName="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                withTilt
                withBeam
              />
            </div>
          </div>

          <dl className="mt-10 pt-7 border-t border-[#dde6eb] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {BOOKING_PAGE_DATA.standards.map((item, idx) => (
              <div
                key={item.label}
                style={{ '--wpc-hero-delay': `${110 + idx * 40}ms` } as CSSProperties}
                className="wpc-hero-stagger wpc-ledger-row pb-3 border-b border-[#e9eff2] transition-colors"
              >
                <dt className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#57626c]">
                  {item.label}
                </dt>
                <dd className="text-base font-semibold text-[#003b4f] mt-1">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Main Interactive Enquiry & Booking System */}
      <section className="py-14 lg:py-20 bg-[#f7f9fa] border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          {/* Dual-Mode Switcher (preserves single canonical /book-appointment/ route) */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-[#dde6eb] bg-white p-2.5 shadow-[0_12px_30px_-24px_rgba(0,59,79,0.2)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
              <button
                type="button"
                aria-pressed={journeyMode === 'enquiry'}
                onClick={() => setJourneyMode('enquiry')}
                className={`min-h-[46px] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  journeyMode === 'enquiry'
                    ? 'bg-[#00749c] text-white shadow-xs'
                    : 'bg-[#f7f9fa] text-[#003b4f] hover:bg-[#e8f4f8]'
                }`}
              >
                <span>Start Project Brief &amp; Service Matcher</span>
              </button>
              <button
                type="button"
                aria-pressed={journeyMode === 'booking'}
                onClick={() => setJourneyMode('booking')}
                className={`min-h-[46px] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                  journeyMode === 'booking'
                    ? 'bg-[#00749c] text-white shadow-xs'
                    : 'bg-[#f7f9fa] text-[#003b4f] hover:bg-[#e8f4f8]'
                }`}
              >
                <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Book a UK Consultation Slot</span>
              </button>
            </div>
            {linkedEnquiryRef && journeyMode === 'booking' && (
              <div className="px-3.5 py-2 rounded-xl border border-[#b3e4cc] bg-[#e7f7ef] text-[11px] font-mono font-semibold text-[#0d653b] shrink-0">
                Linked Brief: {linkedEnquiryRef}
              </div>
            )}
          </div>

          {journeyMode === 'enquiry' ? (
            <ProjectEnquiryPanel
              contactEmail={contactEmail}
              initialSourcePage={enquirySourcePage}
              initialService={serviceInterest}
              initialPlatform={preferredPlatform}
              initialCategory={enquiryCategory}
              initialTechnology={enquiryTechnology}
              onNavigatePath={onNavigatePath}
              onContinueToBooking={(handoff: ProjectEnquiryHandoffContext) => {
                setLinkedEnquiryRef(handoff.enquiryRef);
                setClientName(handoff.clientName);
                setClientEmail(handoff.clientEmail);
                setCompany(handoff.company);
                setWebsiteUrl(handoff.websiteUrl);
                setSelectedTrackId(handoff.recommendedTrackId);
                setServiceInterest(handoff.serviceInterest);
                if (handoff.platformPreference) {
                  setPreferredPlatform(handoff.platformPreference);
                }
                setNotes(handoff.summaryNotes);
                setConsentChecked(true);
                setJourneyMode('booking');
                window.scrollTo({ top: 320, behavior: 'smooth' });
              }}
            />
          ) : confirmedBooking ? (
            <Reveal>
              <SpotlightCard className="wpc-studio-card rounded-3xl border border-[#b3e4cc] bg-white p-6 sm:p-10 shadow-[0_24px_56px_-28px_rgba(0,59,79,0.22)] space-y-8">
                <BorderBeam durationSec={9} />
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 pb-6 border-b border-[#e9eff2]">
                  <div className="space-y-2.5">
                    <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-[#0d653b]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Appointment Confirmed</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-[#003b4f] tracking-tight">
                      Your UK consultation slot is reserved.
                    </h2>
                    <p className="text-sm sm:text-base text-[#2e2e2e] max-w-2xl leading-relaxed">
                      Your slot is booked. Download the `.ics` invite below or add it to Google Calendar.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#dde6eb] bg-[#f7f9fa] px-5 py-4 shrink-0">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                      Booking Reference
                    </p>
                    <p className="mt-1 text-lg font-mono font-bold text-[#003b4f] tabular-nums">
                      {confirmedBooking.bookingRef}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-4">
                    <dt className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                      UK Date &amp; Time
                    </dt>
                    <dd className="mt-1.5 text-sm font-semibold text-[#003b4f] tabular-nums">
                      {formatUkDisplayDate(confirmedBooking.date)} · {confirmedBooking.time} (UK)
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-4">
                    <dt className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                      Consultation Track
                    </dt>
                    <dd className="mt-1.5 text-sm font-semibold text-[#003b4f]">
                      {confirmedBooking.consultationType} ({confirmedBooking.durationMinutes} min)
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-4">
                    <dt className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                      Format &amp; Focus
                    </dt>
                    <dd className="mt-1.5 text-sm font-semibold text-[#003b4f]">
                      {confirmedBooking.meetingChannel} · {confirmedBooking.serviceInterest}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-4">
                    <dt className="text-[11px] font-mono uppercase tracking-wider text-[#57626c]">
                      Booked For
                    </dt>
                    <dd className="mt-1.5 text-sm font-semibold text-[#003b4f] break-all">
                      {confirmedBooking.clientName} · {confirmedBooking.clientEmail}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Button
                    type="button"
                    onClick={() => handleDownloadIcs(confirmedBooking)}
                    variant="primary"
                    size="lg"
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Download .ics Calendar Invite</span>
                  </Button>

                  <Button
                    href={buildGoogleCalendarUrl(confirmedBooking)}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="lg"
                  >
                    <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Add to Google Calendar</span>
                  </Button>

                  <AnimatedCopyButton
                    textToCopy={confirmationSummaryText}
                    label="Copy Summary"
                    copiedLabel="Summary Copied"
                    variant="subtle"
                    size="lg"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedBooking(null);
                      setFormError(null);
                      setNotes('');
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#dde6eb] px-4 py-2 text-sm font-semibold text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                  >
                    Book Another Appointment
                  </button>
                </div>

                <p className="text-xs text-[#57626c] leading-relaxed border-t border-[#e9eff2] pt-5">
                  Need to reschedule or send staging URLs before your appointment? Email{' '}
                  <a
                    href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                      `Booking ${confirmedBooking.bookingRef} — Additional Details`
                    )}`}
                    className="font-semibold text-[#00749c] hover:underline"
                  >
                    {contactEmail}
                  </a>{' '}
                  and quote reference <strong className="font-mono">{confirmedBooking.bookingRef}</strong>.
                </p>
              </SpotlightCard>
            </Reveal>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Consultation Track + Date & Time Slot Selector */}
              <div className="lg:col-span-7 space-y-6">
                {/* Step 1: Consultation Track */}
                <SpotlightCard className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                        Step 1 · Session Type
                      </p>
                      <h2 className="text-xl font-semibold text-[#003b4f] mt-1">
                        Choose your consultation focus
                      </h2>
                    </div>
                    <span className="text-xs font-mono text-[#57626c] tabular-nums">
                      {selectedTrack.durationMinutes} mins · Free scoping
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Consultation type"
                    className="grid grid-cols-1 gap-3"
                  >
                    {CONSULTATION_TRACKS.map((track, idx) => {
                      const active = track.id === selectedTrackId;
                      const handleTrackKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
                        let nextIdx: number | null = null;
                        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                          nextIdx = (idx + 1) % CONSULTATION_TRACKS.length;
                        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                          nextIdx =
                            (idx - 1 + CONSULTATION_TRACKS.length) %
                            CONSULTATION_TRACKS.length;
                        }
                        if (nextIdx !== null) {
                          e.preventDefault();
                          const nextTrack = CONSULTATION_TRACKS[nextIdx];
                          handleTrackSelect(nextTrack);
                          const buttons =
                            e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                              '[role="radio"]'
                            );
                          buttons?.[nextIdx]?.focus();
                        }
                      };
                      return (
                        <button
                          key={track.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          tabIndex={active ? 0 : -1}
                          onClick={() => handleTrackSelect(track)}
                          onKeyDown={handleTrackKeyDown}
                          className={`w-full text-left rounded-2xl border p-4 sm:p-5 transition-[border-color,background-color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                            active
                              ? 'border-[#00749c] bg-[#f2f7f9] shadow-[0_10px_28px_-20px_rgba(0,116,156,0.45)]'
                              : 'border-[#dde6eb] bg-white hover:border-[#00749c]/60 hover:bg-[#f7f9fa]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-base font-semibold text-[#003b4f]">
                                {track.title}
                              </p>
                              <p className="text-xs text-[#57626c] mt-0.5">
                                {track.subtitle}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-mono font-semibold tabular-nums shrink-0 ${
                                active
                                  ? 'bg-[#003b4f] border-[#003b4f] text-white'
                                  : 'bg-[#f7f9fa] border-[#dde6eb] text-[#003b4f]'
                              }`}
                            >
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {track.durationMinutes} mins
                            </span>
                          </div>
                          <p className="text-sm text-[#2e2e2e] mt-3 leading-relaxed">
                            {track.description}
                          </p>
                          <ul className="mt-3 pt-3 border-t border-[#e9eff2] grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {track.deliverables.map((item) => (
                              <li
                                key={item}
                                className="flex items-start gap-1.5 text-xs text-[#4f5d69]"
                              >
                                <Check
                                  className="h-3.5 w-3.5 text-[#00749c] shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </button>
                      );
                    })}
                  </div>

                  {/* Format selector */}
                  <div className="pt-2 border-t border-[#e9eff2]">
                    <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c] mb-2.5">
                      Preferred Format
                    </p>
                    <div
                      role="radiogroup"
                      aria-label="Meeting format"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                    >
                      {BOOKING_CHANNEL_OPTIONS.map((channel, idx) => {
                        const active = selectedChannel === channel.id;
                        const handleChannelKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
                          let nextIdx: number | null = null;
                          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                            nextIdx = (idx + 1) % BOOKING_CHANNEL_OPTIONS.length;
                          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                            nextIdx =
                              (idx - 1 + BOOKING_CHANNEL_OPTIONS.length) %
                              BOOKING_CHANNEL_OPTIONS.length;
                          }
                          if (nextIdx !== null) {
                            e.preventDefault();
                            setSelectedChannel(BOOKING_CHANNEL_OPTIONS[nextIdx].id);
                            const buttons =
                              e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                                '[role="radio"]'
                              );
                            buttons?.[nextIdx]?.focus();
                          }
                        };
                        return (
                          <button
                            key={channel.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            tabIndex={active ? 0 : -1}
                            onClick={() => setSelectedChannel(channel.id)}
                            onKeyDown={handleChannelKeyDown}
                            className={`rounded-xl border p-3.5 text-left transition-[border-color,background-color,color] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                              active
                                ? 'border-[#003b4f] bg-[#003b4f] text-white'
                                : 'border-[#dde6eb] bg-[#f7f9fa] text-[#003b4f] hover:border-[#00749c] hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-2 text-sm font-semibold">
                              {channel.id === 'Google Meet Video Call' ? (
                                <Video className="h-4 w-4 shrink-0" aria-hidden="true" />
                              ) : (
                                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                              )}
                              <span>{channel.label}</span>
                            </div>
                            <p
                              className={`text-xs mt-1.5 leading-relaxed ${
                                active ? 'text-white/85' : 'text-[#57626c]'
                              }`}
                            >
                              {channel.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </SpotlightCard>

                {/* Step 2: Calendar Date & UK Time Slots */}
                <SpotlightCard className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-7 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                        Step 2 · UK Calendar &amp; Open Slots
                      </p>
                      <h2 className="text-xl font-semibold text-[#003b4f] mt-1">
                        Select date and UK time
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => void refreshAvailability()}
                      disabled={availabilityLoading}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3 py-1.5 text-xs font-semibold text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${availabilityLoading ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>Refresh Slots</span>
                    </button>
                  </div>

                  {!schedule.enabled ? (
                    <div
                      role="status"
                      className="rounded-xl border border-[#f6dc9c] bg-[#fef6e4] p-4 text-sm text-[#8a5300]"
                    >
                      Online calendar bookings are temporarily paused. Please write directly to{' '}
                      <a href={`mailto:${contactEmail}`} className="font-semibold underline">
                        {contactEmail}
                      </a>
                      .
                    </div>
                  ) : null}

                  {availabilityNotice ? (
                    <p
                      role="status"
                      aria-live="polite"
                      className="text-xs text-[#57626c] rounded-xl bg-[#f7f9fa] border border-[#e9eff2] px-3.5 py-2.5"
                    >
                      {availabilityNotice}
                    </p>
                  ) : null}

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    {/* Calendar Grid */}
                    <div className="md:col-span-7 rounded-2xl border border-[#e9eff2] bg-[#f7f9fa] p-4">
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <h3 className="text-sm font-semibold text-[#003b4f] tabular-nums">
                          {monthLabel}
                        </h3>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handlePrevMonth}
                            disabled={!canGoPrevMonth}
                            aria-label="Previous month"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#dde6eb] bg-white text-[#003b4f] hover:border-[#00749c] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={handleNextMonth}
                            disabled={!canGoNextMonth}
                            aria-label="Next month"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#dde6eb] bg-white text-[#003b4f] hover:border-[#00749c] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                        {WEEKDAY_HEADERS.map((wd) => (
                          <span
                            key={wd}
                            className="text-[11px] font-mono font-semibold uppercase text-[#57626c] py-1"
                          >
                            {wd}
                          </span>
                        ))}
                      </div>

                      <div
                        role="grid"
                        aria-label={`Choose appointment date in ${monthLabel}`}
                        className="grid grid-cols-7 gap-1"
                      >
                        {monthCells.map((cell) => {
                          const bookable = isDateBookable(cell.dateIso, schedule, slotsByKey);
                          const isSelected = selectedDate === cell.dateIso;
                          const isToday = ukTodayIso === cell.dateIso;
                          return (
                            <button
                              key={cell.dateIso}
                              type="button"
                              disabled={!bookable}
                              aria-label={`Select ${formatUkDisplayDate(cell.dateIso)}${
                                bookable ? '' : ' (unavailable)'
                              }`}
                              aria-pressed={isSelected}
                              onClick={() => {
                                markBookingStarted();
                                setSelectedDate(cell.dateIso);
                              }}
                              className={`min-h-[44px] rounded-xl text-xs font-semibold tabular-nums transition-all flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                                isSelected
                                  ? 'bg-[#003b4f] text-white shadow-xs cursor-pointer'
                                  : bookable
                                    ? 'bg-white border border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] hover:text-[#00749c] cursor-pointer'
                                    : cell.inCurrentMonth
                                      ? 'text-[#57626c] font-normal bg-transparent cursor-not-allowed'
                                      : 'text-[#57626c] font-normal bg-transparent cursor-not-allowed'
                              }`}
                            >
                              <span>{cell.dayNumber}</span>
                              {isToday && (
                                <span
                                  aria-hidden="true"
                                  className={`h-1 w-1 rounded-full mt-0.5 ${
                                    isSelected ? 'bg-[#00b2d4]' : 'bg-[#00749c]'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Time Slots */}
                    <div className="md:col-span-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#003b4f]">
                          {selectedDate
                            ? formatUkShortDate(selectedDate)
                            : 'Select a date'}
                        </p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#57626c]">
                          <Globe className="h-3 w-3 text-[#00749c]" aria-hidden="true" />
                          UK Time
                        </span>
                      </div>

                      {selectedDate ? (
                        <div
                          role="radiogroup"
                          aria-label="Available UK start times"
                          className="grid grid-cols-2 gap-2"
                        >
                          {timeSlotStatuses.map(({ time, available, reason }, idx) => {
                            const active = selectedTime === time && available;
                            const firstAvailableIdx = timeSlotStatuses.findIndex((s) => s.available);
                            const hasSelectedAvailable = timeSlotStatuses.some(
                              (s) => s.available && s.time === selectedTime
                            );
                            const tabIdx = active
                              ? 0
                              : !hasSelectedAvailable && idx === firstAvailableIdx
                                ? 0
                                : -1;
                            const handleSlotKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
                              const step =
                                e.key === 'ArrowRight' || e.key === 'ArrowDown'
                                  ? 1
                                  : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
                                    ? -1
                                    : 0;
                              if (step === 0) return;
                              const enabledIndices = timeSlotStatuses
                                .map((s, i) => (s.available ? i : -1))
                                .filter((i) => i >= 0);
                              const pos = enabledIndices.indexOf(idx);
                              if (pos === -1 || enabledIndices.length === 0) return;
                              e.preventDefault();
                              const nextPos =
                                (pos + step + enabledIndices.length) % enabledIndices.length;
                              const nextSlotIdx = enabledIndices[nextPos];
                              setSelectedTime(timeSlotStatuses[nextSlotIdx].time);
                              const buttons =
                                e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                                  '[role="radio"]'
                                );
                              buttons?.[nextSlotIdx]?.focus();
                            };
                            return (
                              <button
                                key={time}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                tabIndex={available ? tabIdx : -1}
                                disabled={!available}
                                onClick={() => setSelectedTime(time)}
                                onKeyDown={handleSlotKeyDown}
                                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-mono font-semibold tabular-nums transition-[border-color,background-color,color,box-shadow] flex items-center justify-between gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c] ${
                                  active
                                    ? 'bg-[#00749c] border-[#00749c] text-white shadow-xs cursor-pointer'
                                    : available
                                      ? 'bg-white border-[#dde6eb] text-[#003b4f] hover:border-[#00749c] cursor-pointer'
                                      : 'bg-[#eef2f5] border-[#dde6eb] text-[#57626c] font-normal line-through cursor-not-allowed'
                                }`}
                              >
                                <span>{time}</span>
                                {!available && (
                                  <span className="text-[10px] font-sans no-underline uppercase">
                                    {reason === 'blocked'
                                      ? 'Closed'
                                      : reason === 'past'
                                        ? 'Passed'
                                        : 'Taken'}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-[#57626c] rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-4">
                          No open dates are currently available in this range. Please email{' '}
                          <a href={`mailto:${contactEmail}`} className="font-semibold text-[#00749c] underline">
                            {contactEmail}
                          </a>
                          .
                        </p>
                      )}

                      <p className="text-[11px] text-[#57626c] leading-relaxed">
                        {selectedDate
                          ? `${availableSlotCount} open ${
                              availableSlotCount === 1 ? 'slot' : 'slots'
                            } shown for ${formatUkShortDate(selectedDate)} (${schedule.noticeText})`
                          : schedule.noticeText}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </div>

              {/* Right Column: Live Summary + Booking Details Form */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
                <SpotlightCard className="wpc-studio-card rounded-2xl border border-[#dde6eb] bg-white p-6 sm:p-7 space-y-5 shadow-[0_20px_44px_-26px_rgba(0,59,79,0.2)]">
                  <BorderBeam durationSec={10} />
                  <div>
                    <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                      Step 3 · Your Details
                    </p>
                    <h2 className="text-xl font-semibold text-[#003b4f] mt-1">
                      Confirm appointment slot
                    </h2>
                  </div>

                  {/* Live Selection Summary */}
                  <div className="rounded-xl border border-[#dde6eb] bg-[#f7f9fa] p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono uppercase text-[#57626c]">Session</span>
                      <span className="font-semibold text-[#003b4f] text-right">
                        {selectedTrack.title} ({selectedTrack.durationMinutes} min)
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono uppercase text-[#57626c]">Format</span>
                      <span className="font-semibold text-[#003b4f] text-right">
                        {selectedChannel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e9eff2]">
                      <span className="font-mono uppercase text-[#57626c]">When</span>
                      <span className="font-semibold text-[#00749c] text-right tabular-nums">
                        {selectedDate && selectedTime
                          ? `${formatUkShortDate(selectedDate)} · ${selectedTime} UK`
                          : 'Select a date & time'}
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    {formError ? (
                      <div
                        id="booking-form-error"
                        role="alert"
                        className="rounded-xl border border-[#f5c2c7] bg-[#fdf2f3] p-3.5 text-xs text-[#842029] flex items-start gap-2.5"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{formError}</span>
                      </div>
                    ) : null}

                    <div>
                      <label
                        htmlFor="booking-name"
                        className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                      >
                        Full Name <span className="text-[#00749c]">*</span>
                      </label>
                      <input
                        id="booking-name"
                        name="clientName"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={120}
                        aria-describedby={formError ? 'booking-form-error' : undefined}
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g. Sarah Bennett"
                        className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="booking-email"
                        className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                      >
                        Work or Contact Email <span className="text-[#00749c]">*</span>
                      </label>
                      <input
                        id="booking-email"
                        name="clientEmail"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={160}
                        aria-describedby={formError ? 'booking-form-error' : undefined}
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="name@yourcompany.co.uk"
                        className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="booking-company"
                          className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                        >
                          Company / Agency
                        </label>
                        <input
                          id="booking-company"
                          name="company"
                          type="text"
                          autoComplete="organization"
                          maxLength={140}
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          placeholder="Optional"
                          className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="booking-website"
                          className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                        >
                          Website URL
                        </label>
                        <input
                          id="booking-website"
                          name="websiteUrl"
                          type="url"
                          autoComplete="url"
                          maxLength={300}
                          value={websiteUrl}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                          placeholder="https://example.co.uk"
                          className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-service"
                        className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                      >
                        Service Interest <span className="text-[#00749c]">*</span>
                      </label>
                      <select
                        id="booking-service"
                        name="serviceInterest"
                        value={serviceInterest}
                        onChange={(e) => setServiceInterest(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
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
                        htmlFor="booking-platform"
                        className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                      >
                        Preferred Platform or Technology{' '}
                        <span className="font-normal text-[#57626c]">(optional)</span>
                      </label>
                      <select
                        id="booking-platform"
                        name="preferredPlatform"
                        value={preferredPlatform}
                        onChange={(e) => setPreferredPlatform(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                      >
                        {PREFERRED_PLATFORM_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-notes"
                        className="block text-xs font-semibold text-[#003b4f] mb-1.5"
                      >
                        Project Summary or Issue Notes
                      </label>
                      <textarea
                        id="booking-notes"
                        name="notes"
                        rows={3}
                        maxLength={2000}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Share key objectives, hosting setup, or issues you would like us to inspect ahead of your slot."
                        className="w-full rounded-xl border border-[#dde6eb] bg-[#f7f9fa] px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#57626c] focus:bg-white focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/25 transition-colors"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-[#4f5d69] leading-relaxed cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentChecked}
                        onChange={(e) => setConsentChecked(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-[#b9ccd6] text-[#00749c] focus:ring-[#00749c]"
                      />
                      <span>
                        I consent to WPCarePoint UK storing these appointment details under UK GDPR
                        solely to prepare and respond to this consultation.
                      </span>
                    </label>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={submitting || !schedule.enabled}
                      className="w-full justify-between pr-3 pl-5"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {submitting
                            ? 'Reserving UK Slot...'
                            : 'Confirm Appointment Booking'}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-7 w-7 rounded-full bg-white text-[#003b4f] inline-flex items-center justify-center"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Button>
                  </form>

                  <div className="pt-3 border-t border-[#e9eff2] flex items-start gap-2 text-xs text-[#57626c] leading-relaxed">
                    <ShieldCheck
                      className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      Atomic reservation prevents double-bookings—zero cold calls or obligation.
                    </span>
                  </div>
                </SpotlightCard>

                {/* Session-Local Booking Receipts (only this browser's own confirmations) */}
                {recentBookings.length > 0 && (
                  <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 space-y-3">
                    <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#00749c]">
                      Your Confirmed Bookings (This Browser)
                    </p>
                    <ul className="space-y-2.5">
                      {recentBookings.map((b) => (
                        <li
                          key={b.id}
                          className="rounded-xl border border-[#e9eff2] bg-[#f7f9fa] p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[#003b4f] tabular-nums">
                              {b.bookingRef}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDownloadIcs(b)}
                              aria-label={`Download calendar invite (.ics) for booking ${b.bookingRef}`}
                              className="inline-flex min-h-[44px] sm:min-h-[28px] px-1.5 items-center gap-1 font-semibold text-[#00749c] hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              <span>.ics</span>
                            </button>
                          </div>
                          <p className="text-[#2e2e2e] tabular-nums">
                            {formatUkShortDate(b.date)} · {b.time} UK · {b.consultationType}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How Booking Works */}
      <section className="py-18 lg:py-24 bg-[#003b4f] bg-deep-teal-grid text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            eyebrow="Booking Workflow"
            title="Clear UK scheduling from slot reservation to engineering prep."
            description="Every booking enters our technical audit queue before we meet."
            tone="dark"
          />

          <FadeInUpOnScroll className="mt-12">
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
              {BOOKING_PAGE_DATA.processSteps.map((step, idx) => {
                const isSelected = activeProcessStep === idx;
                return (
                  <SpotlightCard
                    as="li"
                    tone="dark"
                    key={step.step}
                    onMouseEnter={() => setActiveProcessStep(idx)}
                    className={`rounded-2xl border transition-[border-color,background-color,transform] duration-200 flex min-h-[200px] ${
                      isSelected
                        ? 'border-[#00b2d4]/80 bg-white/[0.095] -translate-y-1'
                        : 'border-white/15 bg-white/[0.045] hover:bg-white/[0.08] hover:border-[#00b2d4]/65 hover:-translate-y-1'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onFocus={() => setActiveProcessStep(idx)}
                      onClick={() => setActiveProcessStep(idx)}
                      className="w-full h-full p-6 sm:p-7 flex flex-col justify-between text-left cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00b2d4]"
                    >
                      <div>
                        <h3 className="text-xl font-semibold text-white leading-snug">
                          {step.title}
                        </h3>
                        <p className="text-sm text-white/85 mt-3 leading-relaxed">
                          {step.summary}
                        </p>
                      </div>
                      <div className="w-full pt-5 mt-5 border-t border-white/10 flex items-end justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/85">
                          Step
                        </span>
                        <span className="font-display text-3xl font-semibold text-[#5ce1f7] tabular-nums leading-none">
                          .{step.step.replace('.', '')}
                        </span>
                      </div>
                    </button>
                  </SpotlightCard>
                );
              })}
            </ol>
          </FadeInUpOnScroll>
        </div>
      </section>

      {/* Booking FAQs */}
      <section className="py-18 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <SectionHeading
              eyebrow="Booking FAQ"
              title="Practical questions about scheduling with WPCarePoint."
              description="Key details on UK timezones, async scoping, and calendar invites."
            />
          </div>

          <FadeInUpOnScroll className="lg:col-span-8">
            <FaqAccordion items={BOOKING_PAGE_DATA.faqs} />
          </FadeInUpOnScroll>
        </div>
      </section>
    </article>
  );
}
