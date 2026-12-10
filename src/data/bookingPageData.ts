import { BRAND_INFO, type FaqEntry } from './homepageData';

export interface ConsultationTrack {
  id: 'quick-check' | 'project-scoping' | 'architecture-audit';
  durationMinutes: 15 | 30 | 45;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  recommendedService: string;
}

export interface DefaultBookingSchedule {
  enabled: boolean;
  timezone: 'Europe/London';
  workingDays: number[];
  timeSlots: string[];
  blockedDates: string[];
  leadDaysAhead: number;
  noticeText: string;
}

export const DEFAULT_BOOKING_SCHEDULE: DefaultBookingSchedule = {
  enabled: true,
  timezone: 'Europe/London',
  workingDays: [1, 2, 3, 4, 5],
  timeSlots: ['09:30', '10:30', '11:30', '14:00', '15:00', '16:00'],
  blockedDates: [],
  leadDaysAhead: 30,
  noticeText:
    'UK business hours (Europe/London, GMT/BST). All confirmed bookings include a downloadable calendar invite.',
};

export const CONSULTATION_TRACKS: readonly ConsultationTrack[] = [
  {
    id: 'quick-check',
    durationMinutes: 15,
    title: 'Quick WordPress & Care Triage',
    subtitle: 'Focused triage for care plans, urgent errors, or plugin issues',
    description:
      'Ideal for reviewing an existing site error, plugin conflict, staging update workflow, or selecting the right Website Care Plan.',
    deliverables: [
      'Initial symptom and host environment triage',
      'Clear recommendation: Care Plan vs one-off Quick Fix',
      'Written follow-up summary with staging checklist',
    ],
    recommendedService: 'Website Care & Technical Support',
  },
  {
    id: 'project-scoping',
    durationMinutes: 30,
    title: 'Project & WooCommerce Scoping',
    subtitle: 'Structured scoping for new websites, redesigns, and UK retail',
    description:
      'For UK businesses planning a custom WordPress build, WooCommerce storefront, React / Next.js application, or API integration.',
    deliverables: [
      'Platform, theme, and code-ownership architecture review',
      'Integration scoping (Stripe SCA, Xero, HubSpot, UK VAT)',
      'Clear milestone roadmap and written proposal next steps',
    ],
    recommendedService: 'Website Design & Development',
  },
  {
    id: 'architecture-audit',
    durationMinutes: 45,
    title: 'Speed, SEO & AI Search Review',
    subtitle: 'Deep technical review of Core Web Vitals, crawlability, and GEO',
    description:
      'Designed for sites needing measurable LCP, INP, and CLS speed improvements, technical SEO cleanup, or Schema.org AI search readiness.',
    deliverables: [
      'Live Core Web Vitals and asset bottleneck walkthrough',
      'Schema.org entity and technical SEO priority map',
      'Staging-first remediation plan without theme bloat',
    ],
    recommendedService: 'WordPress Speed Optimisation',
  },
] as const;

export const BOOKING_SERVICE_OPTIONS = [
  'Website Design & Development',
  'WooCommerce Development',
  'Website Care & Technical Support',
  'WordPress Speed Optimisation',
  'SEO & AI Search Optimisation',
  'AI & Business Automation',
  'White-Label Agency Support',
] as const;

export const BOOKING_CHANNEL_OPTIONS = [
  {
    id: 'Google Meet Video Call' as const,
    label: 'Google Meet Video Call',
    description:
      'Live UK engineering conversation with screen-sharing for staging, analytics, or store admin.',
  },
  {
    id: 'Written Scoping Reply' as const,
    label: 'Written Scoping Reply',
    description:
      'Reserve this dedicated engineering slot for an async deep-dive inspection and detailed written plan sent to your email.',
  },
] as const;

export const BOOKING_PAGE_DATA = {
  routePath: '/book-appointment/',
  canonicalUrl: 'https://wpcarepoint.co.uk/book-appointment/',
  metaTitle: 'Book an Appointment | WPCarePoint UK',
  metaDescription:
    'Schedule a scoping call or written WordPress consultation with WPCarePoint UK. Pick an open UK time slot and download your calendar invite.',
  eyebrow: 'UK Consultation Booking · Europe/London',
  headline: 'Book a WordPress, WooCommerce or AI scoping slot.',
  description:
    'Select your session length, choose an open UK date and time, and confirm your appointment directly with WPCarePoint engineering—zero sales queues or obligation.',
  standards: [
    { label: 'Timezone', value: 'UK Time (Europe/London)' },
    { label: 'Format', value: 'Google Meet or Written Review' },
    { label: 'Commercial Practice', value: 'Free Scoping · No Obligation' },
    { label: 'Office Base', value: 'Nutfield, Surrey RH1 4HW' },
  ],
  processSteps: [
    {
      step: '01.',
      title: 'Choose Session & Time',
      summary:
        'Pick 15, 30, or 45 minutes and lock an open weekday slot in UK business hours.',
    },
    {
      step: '02.',
      title: 'Instant Slot Reservation',
      summary:
        'Your chosen time slot is reserved immediately with a booking reference and downloadable .ics calendar file.',
    },
    {
      step: '03.',
      title: 'Prepared Engineering Session',
      summary:
        'We inspect your website URL ahead of the slot so every minute focuses on practical solutions and clear next steps.',
    },
  ],
  faqs: [
    {
      id: 'booking-faq-1',
      question: 'Is there any charge or obligation for a scoping appointment?',
      answer:
        'No. Initial discovery and technical scoping consultations are free and carry zero obligation. You receive clear technical advice and a written summary afterwards.',
    },
    {
      id: 'booking-faq-2',
      question: 'Can I book an asynchronous written technical review instead of a video call?',
      answer:
        'Yes. Select "Written Scoping Reply" as your preferred format when booking your slot. Our engineering team will use that dedicated window to inspect your site and email a structured written report.',
    },
    {
      id: 'booking-faq-3',
      question: 'How do double-bookings and UK time zones work?',
      answer:
        'All slots display in UK business time (Europe/London, handling GMT and BST automatically). Once confirmed, a slot is locked immediately so nobody else can book the same window.',
    },
    {
      id: 'booking-faq-4',
      question: 'What if I need to reschedule or send files beforehand?',
      answer:
        `Reply or email ${BRAND_INFO.email} quoting your booking reference (WPC-APT-...) at any time to adjust your slot or attach screenshots and brief documents.`,
    },
  ] as FaqEntry[],
};
