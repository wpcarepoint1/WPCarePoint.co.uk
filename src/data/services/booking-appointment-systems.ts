import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const BOOKING_APPOINTMENT_SYSTEMS_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'booking-appointment-systems',
  routePath: '/services/booking-appointment-systems/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/booking-appointment-systems/',
  metaTitle: 'Booking & Appointment Systems UK | WPCarePoint',
  metaDescription:
    'Online booking and appointment scheduling systems with staff availability, calendar sync, reminders and optional deposits for UK teams.',
  serviceSchemaName: 'Booking & Appointment Systems',
  breadcrumbLabel: 'Booking & Appointment Systems',
  hero: {
    eyebrow: 'Business Systems & Automation · Online Scheduling',
    headline: 'Booking & appointment systems that cut diary admin and prevent double-bookings.',
    description:
      'Tailored online scheduling for clinics, consultants, and service businesses—handling staff availability, resource rules, calendar sync, reminders, and optional deposits cleanly.',
    primaryCtaLabel: 'Scope Your Booking System',
    secondaryCtaLabel: 'See Common Challenges',
    secondaryCtaTargetId: 'booking-problems',
    imageUrl: '/src/assets/images/service_booking_systems_1798554632366.jpg',
    imageAlt:
      'Minimalist consultation desk showing a laptop with a clean teal scheduling grid for UK online booking and appointment management',
    imageCaption: 'Real-time availability, calendar sync & calm mobile booking flows',
    standards: [
      { label: 'Availability', value: 'Staff · Rooms · Buffers' },
      { label: 'Calendar Sync', value: 'Google · Outlook · iCal' },
      { label: 'Payments', value: 'Optional Deposits (SCA)' },
      { label: 'Timezone Handling', value: 'UK GMT / BST Safe' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Challenges', targetId: 'booking-problems' },
    { label: 'Capabilities', targetId: 'booking-capabilities' },
    { label: 'Suitability', targetId: 'booking-suitability' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  sectionOrder: [
    'intro',
    'problems',
    'capabilities',
    'suitability',
    'technical',
    'process',
    'whyChoose',
  ],
  capabilitiesLayout: 'grid-2x2',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Why Structured Scheduling Matters',
    title: 'Replace back-and-forth emails with clear, self-service booking.',
    paragraphs: [
      'Manual appointment scheduling drains reception hours and loses enquiries outside office hours. Generic off-the-shelf widgets often clash with brand design, miss buffer rules, or struggle with multiple staff members, rooms, and locations.',
      'We implement and customise online booking platforms—either cleanly integrated inside WordPress or built as bespoke web scheduling flows—so clients can pick valid times, receive clear confirmations, and pay deposits securely where needed.',
    ],
    asideEyebrow: 'Built For Service Teams',
    asideTitle: 'Calm scheduling for staff and clients',
    asidePoints: [
      {
        title: 'Clinics & Private Practices',
        detail: 'Match appointment types to specific practitioners, rooms, and prep guidance.',
      },
      {
        title: 'Consultants & Advisers',
        detail: 'Offer discovery calls, paid strategy sessions, and automatic calendar holds.',
      },
      {
        title: 'Local & Professional Services',
        detail: 'Reduce missed slots using timely reminders and straightforward rescheduling.',
      },
    ],
  },
  problemsSection: {
    id: 'booking-problems',
    eyebrow: 'Scheduling Bottlenecks Solved',
    title: 'Fixing clashes, slow phone intake, and missed appointments.',
    description: 'Thoughtful booking rules protect your team calendar before a slot is confirmed.',
    layout: 'comparison-rows',
    items: [
      {
        index: '01.',
        problem: 'Double-Bookings Across Staff or Rooms',
        impact: 'Manual calendars fall out of sync when phone enquiries overlap web requests.',
        solution: 'Enforce real-time staff, room, and buffer availability before slots appear.',
        boundaryNote: 'Two-way sync verified',
      },
      {
        index: '02.',
        problem: 'Back-and-Forth Email Tag',
        impact: 'Prospects drop off waiting days for a team member to suggest open times.',
        solution: 'Let visitors confirm valid slots 24/7 with concise intake questions upfront.',
        boundaryNote: 'Mobile-first flow',
      },
      {
        index: '03.',
        problem: 'High No-Show Rates & Late Cancellations',
        impact: 'Unconfirmed bookings leave empty diary gaps that cannot be refilled easily.',
        solution: 'Automate confirmations, reminders, rescheduling rules, and optional deposits.',
        boundaryNote: 'Clear policy checkpoints',
      },
      {
        index: '04.',
        problem: 'Timezone & BST Confusion',
        impact: 'Meetings shift by an hour across seasonal clock changes or international clients.',
        solution: 'Standardise Europe/London DST handling and clear timezone summaries on receipts.',
        boundaryNote: 'UK GMT/BST compliant',
      },
    ],
  },
  capabilitiesSection: {
    id: 'booking-capabilities',
    eyebrow: 'Booking System Capabilities',
    title: 'Flexible scheduling architecture fitted to your exact operational rules.',
    description: 'Integrated cleanly with your brand, website speed, and team workflow.',
    items: [
      {
        index: '01.',
        title: 'Multi-Staff & Resource Scheduling',
        subtitle: 'Roles · Rooms · Buffers · Breaks',
        summary: 'Control exactly who and what must be available before offering a time slot.',
        points: [
          'Individual working hours, holidays, and minimum notice rules',
          'Shared room, equipment, or treatment-bay conflict prevention',
          'Multi-location selection with accurate travel or prep buffers',
        ],
      },
      {
        index: '02.',
        title: 'Calendar & Meeting Integrations',
        subtitle: 'Google · Outlook · Video Links',
        summary: 'Keep personal work calendars and client invites synchronised automatically.',
        points: [
          'Two-way busy-slot checks with approved calendar APIs',
          'ICS calendar attachments inside confirmation emails',
          'Automated online meeting links where supported by your plan',
        ],
      },
      {
        index: '03.',
        title: 'Notifications, Reminders & Intake Forms',
        subtitle: 'Email · Conditional Fields · Rescheduling',
        summary: 'Gather useful context upfront and keep clients informed without manual chasing.',
        points: [
          'Tailored intake questions per service or consultation tier',
          'Automated confirmation, reminder, and follow-up email sequences',
          'Self-service reschedule and cancellation links within policy rules',
        ],
      },
      {
        index: '04.',
        title: 'Payment & Deposit Integrations',
        subtitle: 'Stripe SCA · GBP Receipts · Refunds',
        summary: 'Collect upfront deposits or full session fees securely inside the booking flow.',
        points: [
          '3D Secure / SCA payment checkpoints before slot confirmation',
          'Configurable deposit, full-payment, or pay-on-arrival options',
          'Clear VAT-ready GBP receipts and cancellation policy acknowledgements',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'booking-suitability',
    eyebrow: 'Platform Fit & Alternatives',
    title: 'Choosing embedded booking, plugin setup, or custom scheduling software.',
    description: 'We avoid rebuilding what a reliable platform already handles well.',
    goodFitTitle: 'This service fits cleanly when:',
    goodFit: [
      {
        title: 'Your Team Manages Structured Time Slots',
        detail: 'Consultations, clinics, assessments, classes, or multi-staff appointments.',
      },
      {
        title: 'Generic Embeds Feel Clunky or Slow',
        detail: 'You want fast mobile UX matched cleanly to your domain and brand identity.',
      },
      {
        title: 'Bookings Need to Feed Other Tools',
        detail: 'Sync confirmed appointments into CRMs, calendars, or finance workflows safely.',
      },
    ],
    considerOtherTitle: 'Related WPCarePoint solutions:',
    considerOther: [
      {
        label: 'Healthcare Website & Software Solutions',
        routePath: '/industries/healthcare-solutions/',
        note: 'Explore clinic-focused websites, practitioner directories, and patient journeys.',
      },
      {
        label: 'Custom Software Development',
        routePath: '/services/custom-software-development/',
        note: 'Best if you need a full multi-role client portal or bespoke operational app.',
      },
      {
        label: 'AI Chatbot Development',
        routePath: '/services/ai-chatbot-development/',
        note: 'Add a guided assistant that qualifies enquiries and routes straight to booking.',
      },
    ],
  },
  technicalSection: {
    id: 'booking-technical',
    eyebrow: 'Reliability, Accessibility & Performance',
    title: 'Booking journeys engineered to load quickly and stay accessible.',
    description: 'Avoid heavy third-party widgets slowing every page across your site.',
    pillars: [
      {
        id: 'booking-perf-a11y',
        index: '01.',
        eyebrow: 'Speed & Usability',
        title: 'Accessible calendar flows with crisp mobile controls',
        summary: 'Every date picker, slot button, and form field supports keyboard and touch cleanly.',
        bullets: [
          'Minimum 44px touch targets for mobile date and time selection',
          'Clear validation feedback and focus handling (WCAG 2.2 AA)',
          'Booking scripts loaded strictly on scheduling pages to protect site speed',
        ],
        calloutLabel: 'UX Baseline',
        calloutText: 'Fast on mobile data, usable with keyboard or screen reader.',
      },
      {
        id: 'booking-data-privacy',
        index: '02.',
        eyebrow: 'Security & Privacy',
        title: 'Minimal data capture and verified email deliverability',
        summary: 'Confirmation emails and appointment records are protected cleanly.',
        bullets: [
          'UK GDPR data minimisation on intake forms',
          'Authenticated SMTP/SPF/DKIM checks so reminders avoid spam folders',
          'Server-side validation preventing manipulated slot prices or durations',
        ],
        calloutLabel: 'Deliverability',
        calloutText: 'Proper mail routing reduces missed booking confirmations.',
      },
    ],
  },
  processSection: {
    id: 'booking-process',
    eyebrow: 'Delivery Roadmap',
    title: 'Four structured phases from diary rules to live bookings.',
    description: 'Every edge case—bank holidays, cancellations, and buffers—is tested before launch.',
    steps: [
      {
        step: '01.',
        title: 'Service & Diary Mapping',
        summary: 'Document services, staff schedules, durations, buffers, payments, and cancellation policies.',
        deliverable: 'Booking rules specification',
      },
      {
        step: '02.',
        title: 'Platform Selection & UX',
        summary: 'Decide between WordPress integration, configured SaaS, or custom React/API flow.',
        deliverable: 'Architecture & flow blueprint',
      },
      {
        step: '03.',
        title: 'Build, Sync & Payment QA',
        summary: 'Configure calendars, reminders, test deposits, and check DST/edge conflicts on staging.',
        deliverable: 'Verified staging booking system',
      },
      {
        step: '04.',
        title: 'Launch & Staff Handover',
        summary: 'Go live cleanly with concise instructions for updating hours, leave, and blocked slots.',
        deliverable: 'Live system & team guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-booking',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Engineering judgement focused on real day-to-day reception workflows.',
    description: 'Practical scheduling built for UK teams, not over-complicated software.',
    items: [
      {
        index: '01.',
        title: 'Zero Unnecessary Custom Bloat',
        summary: 'Use proven tools where they fit; write custom logic only where workflows demand it.',
        standard: 'Pragmatic Stack Choice',
      },
      {
        index: '02.',
        title: 'Seamless Brand Continuity',
        summary: 'Booking steps look and feel part of your site rather than a jarred pop-up.',
        standard: 'Cohesive Design',
      },
      {
        index: '03.',
        title: 'Reliable Deliverability & Sync',
        summary: 'Emails, calendar blocks, and CRM pushes are sandbox-tested end to end.',
        standard: 'Tested Reliability',
      },
      {
        index: '04.',
        title: 'Full Team Ownership',
        summary: 'Calendars, payment accounts, and customer booking records remain in your name.',
        standard: 'Client Owned',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Booking & Appointment Systems FAQ',
    title: 'Key questions on scheduling integrations, deposits, and reminders.',
    description: 'Practical details for clinics, consultants, and UK service organisations.',
    faqs: [
      {
        id: 'book-faq-1',
        question: 'Can the booking system handle multiple staff members and rooms?',
        answer:
          'Yes. We can configure individual staff hours, holiday blocks, service eligibility, buffer times, and shared room or equipment rules so conflicting slots are hidden automatically.',
      },
      {
        id: 'book-faq-2',
        question: 'Can we take deposits or full payment online during booking?',
        answer:
          'Yes, via supported payment providers such as Stripe using Strong Customer Authentication (SCA / 3D Secure). Deposit rules and cancellation notice windows are agreed clearly during scoping.',
      },
      {
        id: 'book-faq-3',
        question: 'Will it sync with Google Calendar or Outlook?',
        answer:
          'Where your chosen platform or account tier exposes documented calendar APIs, we configure two-way availability syncing so existing meetings block website slots automatically.',
      },
      {
        id: 'book-faq-4',
        question: 'Can you integrate booking directly into our existing WordPress website?',
        answer:
          'Usually yes. Following a quick staging review of your theme and plugins, we can integrate scheduling directly onto your domain without slowing down unrelated pages.',
      },
      {
        id: 'book-faq-5',
        question: 'What about sensitive healthcare or client intake details?',
        answer:
          'We recommend keeping web booking intake minimal and avoiding unnecessary sensitive data inside standard email confirmations. For clinics, we map clear boundaries with approved practice management software.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Solutions',
    title: 'Combine online booking with stronger industry UX and automation',
    items: [
      {
        eyebrow: 'Industry Focus',
        title: 'Healthcare Website & Software Solutions',
        description:
          'Accessible clinic websites, practitioner profiles, and appointment-first patient journeys.',
        ctaLabel: 'Explore healthcare solutions',
        targetType: 'route',
        href: '/industries/healthcare-solutions/',
      },
      {
        eyebrow: 'Conversational Intake',
        title: 'AI Chatbot Development',
        description:
          'Answer routine FAQs instantly and guide qualified visitors directly into open booking slots.',
        ctaLabel: 'Explore AI chatbots',
        targetType: 'route',
        href: '/services/ai-chatbot-development/',
      },
      {
        eyebrow: 'Workflow Sync',
        title: 'AI & Business Automation',
        description:
          'Automate CRM updates, post-booking follow-up prep, and admin routing cleanly.',
        ctaLabel: 'Explore workflow automation',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Streamline Your Diary',
    headline: 'Ready to replace manual booking emails with reliable online scheduling?',
    description:
      'Share your service types, staff count, and calendar tools via consultation booking or email wpcarepoint@gmail.com.',
    mailtoSubject: 'Booking & Appointment System Enquiry',
    primaryButtonLabel: 'Scope Booking System',
  },
};
