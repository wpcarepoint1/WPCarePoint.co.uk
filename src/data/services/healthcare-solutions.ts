import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const HEALTHCARE_SOLUTIONS_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'healthcare-solutions',
  routePath: '/industries/healthcare-solutions/',
  canonicalUrl: 'https://wpcarepoint.co.uk/industries/healthcare-solutions/',
  metaTitle: 'Healthcare Website & Software Solutions | WPCarePoint',
  metaDescription:
    'Accessible clinic websites, practitioner directories, online booking and privacy-conscious patient portals for UK healthcare providers.',
  serviceSchemaName: 'Healthcare Website & Software Solutions',
  breadcrumbLabel: 'Healthcare Solutions',
  hero: {
    eyebrow: 'Industry Solutions · Clinics & Private Practices',
    headline: 'Healthcare website & software solutions designed for calm access, clarity, and privacy.',
    description:
      'Accessible clinic websites, practitioner directories, appointment scheduling, patient-facing admin portals, and dashboards built for UK private practices and healthcare service providers.',
    primaryCtaLabel: 'Book Clinic Consultation',
    secondaryCtaLabel: 'Explore Clinic Capabilities',
    secondaryCtaTargetId: 'healthcare-capabilities',
    imageUrl: '/src/assets/images/service_healthcare_solutions_1798554638303.jpg',
    imageAlt:
      'Bright contemporary UK private clinic desk with tablet and monitor showing calm teal patient appointment and care-pathway layouts',
    imageCaption: 'Accessible clinic websites, doctor profiles & privacy-conscious booking flows',
    standards: [
      { label: 'Accessibility', value: 'WCAG 2.2 AA Design Focus' },
      { label: 'Data Approach', value: 'UK GDPR Minimisation' },
      { label: 'Booking & Staff', value: 'Clinician & Room Rules' },
      { label: 'Compliance Scope', value: 'No Unverified Claims' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Challenges', targetId: 'healthcare-problems' },
    { label: 'Capabilities', targetId: 'healthcare-capabilities' },
    { label: 'Privacy & Fit', targetId: 'healthcare-suitability' },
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
  capabilitiesLayout: 'bento-featured',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Calm Digital Care Journeys',
    title: 'Helping patients find trusted information and book appointments without friction.',
    paragraphs: [
      'Patients visiting a clinic website are often stressed, short on time, or browsing on a phone. Confusing navigation, tiny contrast-poor text, outdated practitioner lists, and slow phone-only booking create unnecessary anxiety and heavy reception queues.',
      'We build accessible, trustworthy websites and administrative software tailored for UK private clinics, allied health practices, and healthcare organisations—addressing privacy, security, and UK healthcare data boundaries honestly without claiming NHS approval, clinical certification, or unverified regulatory stamps.',
    ],
    asideEyebrow: 'Responsible Healthcare Scope',
    asideTitle: 'Patient-facing UX with clear clinical boundaries',
    asidePoints: [
      {
        title: 'Accessibility By Default',
        detail: 'High contrast, readable type, keyboard support, and calm mobile layouts.',
      },
      {
        title: 'Minimal Web Data Capture',
        detail: 'Avoid collecting sensitive clinical notes inside basic website contact forms.',
      },
      {
        title: 'Approved API Integrations',
        detail: 'Connect solely with practice management platforms you approve and licence.',
      },
    ],
  },
  problemsSection: {
    id: 'healthcare-problems',
    eyebrow: 'Clinic Digital Friction Solved',
    title: 'Reducing reception bottlenecks while improving patient clarity and trust.',
    description: 'Practical improvements across accessibility, clinician discovery, and scheduling.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Hard-to-Read or Inaccessible Clinic Websites',
        impact: 'Small fonts, poor contrast, and cramped menus lock out older or impaired patients.',
        solution: 'Apply WCAG 2.2 AA contrast, clear headings, plain English, and 44px+ tap targets.',
        boundaryNote: 'Inclusive patient UX',
      },
      {
        index: '02.',
        problem: 'Overloaded Reception Phones for Routine Bookings',
        impact: 'Staff spend hours answering opening-hour, location, and basic slot availability calls.',
        solution: 'Combine clear treatment pages with structured online booking or request flows.',
        boundaryNote: 'Clinician & room rules',
      },
      {
        index: '03.',
        problem: 'Outdated Practitioner & Service Directories',
        impact: 'Patients cannot quickly verify clinician specialties, locations, or consultation options.',
        solution: 'Build searchable, easy-to-update practitioner profiles and clinic location pages.',
        boundaryNote: 'Simple CMS control',
      },
      {
        index: '04.',
        problem: 'Oversharing Sensitive Info via Standard Web Forms',
        impact: 'Basic email forms are poorly suited for detailed medical histories or clinical triage.',
        solution: 'Route minimal admin enquiries safely and integrate approved external patient systems.',
        boundaryNote: 'UK GDPR minimisation',
      },
    ],
  },
  capabilitiesSection: {
    id: 'healthcare-capabilities',
    eyebrow: 'Healthcare Industry Capabilities',
    title: 'Websites, scheduling, and administrative portals built for modern practices.',
    description: 'Tailored around multi-practitioner clinics, consultants, and wellbeing providers.',
    items: [
      {
        index: '01.',
        title: 'Clinic & Practice Websites',
        subtitle: 'Accessible · Plain English · Fast',
        summary: 'Calm, credible websites presenting treatments, fees, locations, and FAQs clearly.',
        points: [
          'WCAG 2.2 AA colour contrast, typography, and keyboard support',
          'Fast mobile performance for patients searching locally',
          'Clear local clinic details, directions, and accessible contact options',
        ],
      },
      {
        index: '02.',
        title: 'Doctor & Practitioner Directories',
        subtitle: 'Profiles · Specialisms · Locations',
        summary: 'Help patients browse consultants, qualifications, clinic days, and languages easily.',
        points: [
          'Clean filterable profiles managed easily by non-technical staff',
          'Direct links from clinician bios to matching appointment types',
          'Consistent structured data describing practice services factually',
        ],
      },
      {
        index: '03.',
        title: 'Appointment Booking & Intake Journeys',
        subtitle: 'Multi-Clinician · Reminders · Deposits',
        summary: 'Coordinate consultation types, clinic rooms, prep notices, and reminders smoothly.',
        points: [
          'Room, practitioner, and consultation buffer conflict checks',
          'Automated booking confirmations and timely pre-visit reminders',
          'Minimal intake capture keeping sensitive notes out of raw email',
        ],
      },
      {
        index: '04.',
        title: 'Patient-Facing Portals & Clinic Dashboards',
        subtitle: 'Admin Tools · Approved APIs',
        summary: 'Custom admin interfaces and integrations connecting approved third-party clinic software.',
        points: [
          'Role-scoped dashboards supporting reception and practice managers',
          'Documented API bridges to approved external practice systems',
          'Clear boundaries separating website admin from clinical records',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'healthcare-suitability',
    eyebrow: 'Governance & Industry Fit',
    title: 'Clear scope boundaries supporting safe UK healthcare digital projects.',
    description: 'We pair practical web engineering with transparent regulatory honesty.',
    goodFitTitle: 'These solutions fit cleanly for:',
    goodFit: [
      {
        title: 'Private Clinics & Specialist Consultants',
        detail: 'Dental, physiotherapy, dermatology, counselling, diagnostics, and multi-site practices.',
      },
      {
        title: 'Practices Modernising Online Access',
        detail: 'Replacing dated brochure sites with fast, accessible, booking-ready journeys.',
      },
      {
        title: 'Operations Teams Connecting Approved Tools',
        detail: 'Linking websites and admin dashboards cleanly to existing software with documented APIs.',
      },
    ],
    considerOtherTitle: 'Combine with core WPCarePoint capabilities:',
    considerOther: [
      {
        label: 'Booking & Appointment Systems',
        routePath: '/services/booking-appointment-systems/',
        note: 'Dive deeper into multi-staff calendars, reminders, buffers, and deposit handling.',
      },
      {
        label: 'Cybersecurity & Website Protection',
        routePath: '/services/cybersecurity-website-protection/',
        note: 'Harden clinic websites with MFA, access hygiene, firewall tuning, and tested backups.',
      },
      {
        label: 'Custom Software Development',
        routePath: '/services/custom-software-development/',
        note: 'Scope bespoke administrative dashboards or patient-facing workflow portals.',
      },
    ],
  },
  technicalSection: {
    id: 'healthcare-technical',
    eyebrow: 'Privacy, Security & Compliance Honesty',
    title: 'Thoughtful UK healthcare data hygiene without unverified endorsements.',
    description: 'Transparency matters deeply when patients trust your organisation online.',
    pillars: [
      {
        id: 'hc-compliance-honesty',
        index: '01.',
        eyebrow: 'Regulatory Transparency',
        title: 'Supporting your internal governance—not replacing specialist certification',
        summary: 'We build security-minded web tools aligned with sound engineering practice.',
        bullets: [
          'We do not claim NHS approval, NHS Digital accreditation, or CQC certification',
          'Clinical record storage and diagnostic systems belong in certified specialist platforms',
          'We collaborate cleanly with your data protection adviser on web-layer boundaries',
        ],
        calloutLabel: 'Honest Positioning',
        calloutText: 'Zero unverified healthcare compliance, approval, or clinical claims.',
      },
      {
        id: 'hc-privacy-security',
        index: '02.',
        eyebrow: 'Privacy & Protection',
        title: 'UK GDPR minimisation, TLS encryption, and hardened access',
        summary: 'Every form, portal, and API route keeps patient-facing exposure tightly limited.',
        bullets: [
          'Minimal enquiry fields with explicit notices against entering sensitive medical history',
          'TLS encryption, least-privilege admin roles, and server-side API secret isolation',
          'Clean cookie consent discipline without invasive tracking bloat',
        ],
        calloutLabel: 'Patient Trust',
        calloutText: 'Accessible, calm design backed by restrained data collection.',
      },
    ],
  },
  processSection: {
    id: 'healthcare-process',
    eyebrow: 'How Clinic Projects Run',
    title: 'Four structured phases keeping patients, staff, and privacy aligned.',
    description: 'Every form and integration boundary is reviewed with practice stakeholders upfront.',
    steps: [
      {
        step: '01.',
        title: 'Patient Journey & Privacy Review',
        summary: 'Audit treatments, practitioner structures, booking workflows, and data boundaries.',
        deliverable: 'Clinic digital & privacy brief',
      },
      {
        step: '02.',
        title: 'Accessible UX & Content Structure',
        summary: 'Design high-contrast templates, clear practitioner bios, and plain-English pathways.',
        deliverable: 'Accessible layout blueprint',
      },
      {
        step: '03.',
        title: 'Build, Booking & API QA',
        summary: 'Develop site, connect approved booking or software APIs, and test accessibility thoroughly.',
        deliverable: 'Verified staging clinic platform',
      },
      {
        step: '04.',
        title: 'Launch & Reception Handover',
        summary: 'Go live cleanly with simple instructions for updating clinics, fees, and clinician hours.',
        deliverable: 'Live site & staff guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-healthcare',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Calm, accessible design paired with disciplined security engineering.',
    description: 'A thoughtful partner for clinics wanting clarity rather than flashy marketing gimmicks.',
    items: [
      {
        index: '01.',
        title: 'Accessibility Embedded Early',
        summary: 'Contrast, readability, and keyboard usability built in from day one.',
        standard: 'WCAG 2.2 AA Focus',
      },
      {
        index: '02.',
        title: 'Clear Privacy Boundaries',
        summary: 'We distinguish administrative web tools cleanly from sensitive clinical records.',
        standard: 'UK GDPR Aware',
      },
      {
        index: '03.',
        title: 'Honest Claims Only',
        summary: 'No fabricated NHS badges, medical testimonials, or unverified compliance stamps.',
        standard: 'Transparent Trust',
      },
      {
        index: '04.',
        title: 'Long-Term Technical Care',
        summary: 'Keep clinic sites fast, backed up, and hardened with ongoing WordPress support.',
        standard: 'Reliable Upkeep',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Healthcare Solutions FAQ',
    title: 'Key questions on privacy, NHS claims, booking, and clinic portals.',
    description: 'Clear expectations for private clinics and healthcare teams across the UK.',
    faqs: [
      {
        id: 'hc-faq-1',
        question: 'Are you NHS-approved or certified for medical device software?',
        answer:
          'No—and we state that transparently. WPCarePoint builds accessible clinic websites, practitioner directories, online booking journeys, and privacy-conscious administrative interfaces, integrating cleanly with approved third-party healthcare software where APIs exist.',
      },
      {
        id: 'hc-faq-2',
        question: 'Should patients submit medical histories through a website contact form?',
        answer:
          'We strongly advise against collecting detailed clinical information in standard web contact or email forms. Website forms should stay minimal for administrative contact, routing sensitive intake inside your approved practice management system.',
      },
      {
        id: 'hc-faq-3',
        question: 'Can you connect online booking to our existing practice management tool?',
        answer:
          'Where your clinic software exposes documented APIs or approved booking embeds, yes. We verify technical compatibility, security headers, and mobile usability carefully before recommending an approach.',
      },
      {
        id: 'hc-faq-4',
        question: 'How do you make clinic websites easier for older or impaired patients?',
        answer:
          'We prioritise generous body sizing, high colour contrast (WCAG 2.2 AA), plain-English navigation, clear button labels, keyboard focus indicators, and clean mobile layouts free of intrusive pop-ups.',
      },
      {
        id: 'hc-faq-5',
        question: 'Can our reception team update clinician profiles and clinic hours easily?',
        answer:
          'Yes. Practitioner profiles, specialties, clinic locations, and treatment FAQs are structured cleanly so authorised staff can update details safely without touching layout code.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Services for Clinics',
    title: 'Pair accessible clinic websites with scheduling, protection, and care',
    items: [
      {
        eyebrow: 'Online Scheduling',
        title: 'Booking & Appointment Systems',
        description:
          'Multi-practitioner schedules, room rules, reminders, and optional deposit workflows.',
        ctaLabel: 'Explore booking systems',
        targetType: 'route',
        href: '/services/booking-appointment-systems/',
      },
      {
        eyebrow: 'Security & Hardening',
        title: 'Cybersecurity & Website Protection',
        description:
          'Access hygiene, MFA, hardening, firewall tuning, and tested off-site recovery.',
        ctaLabel: 'Explore website protection',
        targetType: 'route',
        href: '/services/cybersecurity-website-protection/',
      },
      {
        eyebrow: 'Portals & Dashboards',
        title: 'Custom Software Development',
        description:
          'Role-based internal dashboards and approved third-party API integrations.',
        ctaLabel: 'Explore custom software',
        targetType: 'route',
        href: '/services/custom-software-development/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Support Your Practice Online',
    headline: 'Planning a calmer, more accessible website or booking flow for your clinic?',
    description:
      'Book a focused clinic consultation or email wpcarepoint@gmail.com with your practice website URL and key priorities.',
    mailtoSubject: 'Healthcare Website & Software Solutions Enquiry',
    primaryButtonLabel: 'Book Clinic Consultation',
  },
};
