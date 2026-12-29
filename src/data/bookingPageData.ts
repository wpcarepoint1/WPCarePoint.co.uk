import { BRAND_INFO, type FaqEntry } from './homepageData.ts';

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
  noticeText: 'UK hours (Europe/London, GMT/BST) · .ics calendar invite included.',
};

export const CONSULTATION_TRACKS: readonly ConsultationTrack[] = [
  {
    id: 'quick-check',
    durationMinutes: 15,
    title: 'Quick WordPress & Care Triage',
    subtitle: 'Triage for care plans, PHP errors, or plugin conflicts',
    description: 'Check an active WordPress fault, plugin issue, or matching Care Plan tier.',
    deliverables: [
      'Symptom & host triage',
      'Care Plan vs Quick Fix advice',
      'Written staging checklist',
    ],
    recommendedService: 'Website Care & Technical Support',
  },
  {
    id: 'project-scoping',
    durationMinutes: 30,
    title: 'Project & WooCommerce Scoping',
    subtitle: 'Scoping for new websites, redesigns, and UK retail',
    description: 'Plan a custom WordPress build, WooCommerce HPOS store, Next.js app, or API bridge.',
    deliverables: [
      'Stack & ownership review',
      'Stripe SCA, Xero & VAT scope',
      'Written milestone roadmap',
    ],
    recommendedService: 'Website Design & Development',
  },
  {
    id: 'architecture-audit',
    durationMinutes: 45,
    title: 'Speed, SEO & AI Search Review',
    subtitle: 'Technical review of Core Web Vitals, crawlability, and GEO',
    description: 'Diagnose LCP/INP/CLS speed bottlenecks, technical SEO, and Schema.org gaps.',
    deliverables: [
      'Core Web Vitals walkthrough',
      'Schema.org & SEO priority map',
      'Staging remediation plan',
    ],
    recommendedService: 'WordPress Speed Optimisation',
  },
] as const;

export const BOOKING_SERVICE_OPTIONS = [
  'Website Design & Development',
  'WooCommerce Development',
  'Website Care & Technical Support',
  'Cybersecurity & Website Protection',
  'WordPress Speed Optimisation',
  'SEO & AI Search Optimisation',
  'Booking & Appointment Systems',
  'AI Chatbot Development',
  'AI & Business Automation',
  'Custom Software Development',
  'ERP & Business Management Systems',
  'Mobile App Development',
  'Healthcare Website & Software Solutions',
  'White-Label Agency Support',
] as const;

export const BOOKING_CHANNEL_OPTIONS = [
  {
    id: 'Google Meet Video Call' as const,
    label: 'Google Meet Video Call',
    description: 'Live UK screen-share call covering staging, speed, or store admin.',
  },
  {
    id: 'Written Scoping Reply' as const,
    label: 'Written Scoping Reply',
    description: 'Dedicated slot reserved for site review and a structured email plan.',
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
    'Pick a session length and UK time slot with WPCarePoint engineering—zero obligation or sales layers.',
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
      summary: 'Select 15, 30, or 45 minutes in UK weekday hours.',
    },
    {
      step: '02.',
      title: 'Instant Slot Reservation',
      summary: 'Receive an instant reference and downloadable .ics calendar invite.',
    },
    {
      step: '03.',
      title: 'Prepared Engineering Session',
      summary: 'We review your URL beforehand so the session focuses straight on fixes.',
    },
  ],
  faqs: [
    {
      id: 'booking-faq-1',
      question: 'Is there any charge or obligation for a scoping appointment?',
      answer:
        'No. Initial technical scoping appointments are free with zero obligation and include a written summary afterwards.',
    },
    {
      id: 'booking-faq-2',
      question: 'Can I book an asynchronous written technical review instead of a video call?',
      answer:
        'Yes. Select "Written Scoping Reply" when booking—we inspect your site in that reserved window and email your report.',
    },
    {
      id: 'booking-faq-3',
      question: 'How do double-bookings and UK time zones work?',
      answer:
        'All slots run in Europe/London time (GMT/BST) and lock immediately on confirmation so two clients cannot claim one slot.',
    },
    {
      id: 'booking-faq-4',
      question: 'What if I need to reschedule or send files beforehand?',
      answer: `Email ${BRAND_INFO.email} quoting your WPC-APT-... reference anytime to move your slot or send briefs.`,
    },
  ] as FaqEntry[],
};
