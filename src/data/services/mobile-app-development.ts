import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const MOBILE_APP_DEVELOPMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'mobile-app-development',
  routePath: '/services/mobile-app-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/mobile-app-development/',
  metaTitle: 'Mobile App Development UK | WPCarePoint',
  metaDescription:
    'Cross-platform mobile apps, booking companions and API-connected customer interfaces built for clarity and ongoing care in the UK.',
  serviceSchemaName: 'Mobile App Development',
  breadcrumbLabel: 'Mobile App Development',
  hero: {
    eyebrow: 'Industry & Mobile Solutions · Cross-Platform Apps',
    headline: 'Mobile app development connecting customers and teams through fast cross-platform interfaces.',
    description:
      'Cross-platform mobile apps, booking companions, customer account interfaces, and API-connected business tools—built pragmatically without unnecessary dual-codebase overhead.',
    primaryCtaLabel: 'Scope a Mobile App',
    secondaryCtaLabel: 'See Challenges Solved',
    secondaryCtaTargetId: 'mobile-problems',
    imageUrl: '/src/assets/images/service_mobile_apps_1798554636056.jpg',
    imageAlt:
      'Two matte frameless smartphones resting on pale travertine stone displaying calm teal mobile application interface cards',
    imageCaption: 'Cross-platform mobile apps, booking companions & API-connected accounts',
    standards: [
      { label: 'Approach', value: 'Cross-Platform & Web-Backed' },
      { label: 'UI Standard', value: 'Thumb-Friendly · WCAG AA' },
      { label: 'Connectivity', value: 'REST APIs & Live Sync' },
      { label: 'Maintenance', value: 'Phased Updates & Support' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Challenges', targetId: 'mobile-problems' },
    { label: 'Capabilities', targetId: 'mobile-capabilities' },
    { label: 'Suitability', targetId: 'mobile-suitability' },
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
    eyebrow: 'Practical Cross-Platform Engineering',
    title: 'Give mobile users a fast, dependable experience from one maintainable codebase.',
    paragraphs: [
      'Many businesses need smoother mobile booking, quick customer account access, or simple field-team dashboards—without funding two separate native engineering teams. Cross-platform web-backed mobile apps and progressive mobile web applications (PWAs) deliver clean speed and shared maintenance.',
      'We are upfront about technical fit: we specialise in cross-platform mobile experiences and API-connected web/mobile applications rather than bespoke low-level native OS hardware apps. Where specialist native development or formal store-compliance publishing is required, we advise clearly before any build begins.',
    ],
    asideEyebrow: 'Honest Technical Fit',
    asideTitle: 'Right format before writing code',
    asidePoints: [
      {
        title: 'PWA vs Cross-Platform App',
        detail: 'Often a fast installable web app achieves 90% of value with lower upkeep.',
      },
      {
        title: 'Shared API Architecture',
        detail: 'Mobile screens stay aligned with your website, booking rules, and database.',
      },
      {
        title: 'Zero Fake Store Claims',
        detail: 'We confirm exact release ownership and third-party review timelines honestly.',
      },
    ],
  },
  problemsSection: {
    id: 'mobile-problems',
    eyebrow: 'Mobile Experience Friction Solved',
    title: 'Fixing cramped desktop dashboards shrunk onto small phone screens.',
    description: 'Designed around real one-handed use, patchy connections, and clear tap targets.',
    layout: 'comparison-rows',
    items: [
      {
        index: '01.',
        problem: 'Desktop Portals Unusable on Mobile',
        impact: 'Tiny buttons, sideways scrolling, and buried forms frustrate customers on phones.',
        solution: 'Design mobile-first cards, 44px+ tap targets, and thumb-reachable navigation.',
        boundaryNote: 'WCAG 2.2 AA touch UX',
      },
      {
        index: '02.',
        problem: 'Disconnected Data Between Website & App',
        impact: 'Bookings or account edits appear differently depending on the device used.',
        solution: 'Power both web and mobile interfaces from one validated server-side API layer.',
        boundaryNote: 'Single source of truth',
      },
      {
        index: '03.',
        problem: 'Bloated Dual-Platform Maintenance Costs',
        impact: 'Maintaining separate codebases doubles cost for every minor text or workflow change.',
        solution: 'Use a shared cross-platform architecture keeping updates predictable and fast.',
        boundaryNote: 'Efficient upkeep',
      },
      {
        index: '04.',
        problem: 'Fragile Behaviour on Weak Connections',
        impact: 'Forms silently lose input or show blank white screens on patchy UK mobile signal.',
        solution: 'Include clear loading states, graceful retries, and actionable offline messaging.',
        boundaryNote: 'Resilient UX states',
      },
    ],
  },
  capabilitiesSection: {
    id: 'mobile-capabilities',
    eyebrow: 'Mobile App Capabilities',
    title: 'Focused mobile applications connected cleanly to your business systems.',
    description: 'Scoped around real customer and staff tasks—not bloated feature checklists.',
    items: [
      {
        index: '01.',
        title: 'Cross-Platform Business & Customer Apps',
        subtitle: 'Shared Codebase · Responsive UI',
        summary: 'Clean, modern mobile applications tailored for everyday customer and team workflows.',
        points: [
          'Cohesive visual system matching your website and brand identity',
          'Accessible typography, contrast, and predictable screen navigation',
          'Pragmatic choice between installable PWA or cross-platform wrapper',
        ],
      },
      {
        index: '02.',
        title: 'Booking & Scheduling Mobile Experiences',
        subtitle: 'Slots · Rescheduling · Alerts',
        summary: 'Make booking, checking upcoming appointments, and managing changes effortless on phones.',
        points: [
          'Connected live to your booking engine and calendar availability',
          'Clear confirmation screens and timely reminder notifications',
          'Streamlined mobile-friendly intake and cancellation flows',
        ],
      },
      {
        index: '03.',
        title: 'API-Connected Account & Dashboard Interfaces',
        subtitle: 'Auth · Status Views · Forms',
        summary: 'Give clients or remote staff secure mobile access to live orders, tickets, or job updates.',
        points: [
          'Token-based server-validated sign-in and role permissions',
          'Fast list views, filtering, and concise action drawers',
          'Zero private API keys stored inside client bundles',
        ],
      },
      {
        index: '04.',
        title: 'Mobile Testing, Updates & Maintenance',
        subtitle: 'QA · Bug Fixes · Enhancements',
        summary: 'Keep mobile apps stable, responsive, and compatible as devices and APIs evolve.',
        points: [
          'Viewport, touch-target, and workflow testing prior to releases',
          'Payload and image tuning keeping mobile data usage light',
          'Ongoing maintenance plans covering updates and incremental features',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'mobile-suitability',
    eyebrow: 'Should You Build an App?',
    title: 'Honest guidance on mobile app vs fast responsive web portal.',
    description: 'Sometimes improving your mobile website outperforms maintaining a separate app.',
    goodFitTitle: 'Cross-platform mobile development fits cleanly when:',
    goodFit: [
      {
        title: 'Users Return Frequently On Their Phones',
        detail: 'Repeat booking, customer account tracking, or daily staff status updates.',
      },
      {
        title: 'You Already Have Structured Web APIs',
        detail: 'Extending WordPress, custom software, or booking data into a sleek mobile UI.',
      },
      {
        title: 'You Want Predictable Single-Team Upkeep',
        detail: 'Prefer shared cross-platform engineering over maintaining two native apps.',
      },
    ],
    considerOtherTitle: 'Compare related WPCarePoint solutions:',
    considerOther: [
      {
        label: 'Custom Software Development',
        routePath: '/services/custom-software-development/',
        note: 'Build the responsive client portal, dashboard, or backend API powering your mobile app.',
      },
      {
        label: 'Booking & Appointment Systems',
        routePath: '/services/booking-appointment-systems/',
        note: 'Implement mobile-first online scheduling without requiring users to install an app.',
      },
      {
        label: 'Website Design & Development',
        routePath: '/services/website-development/',
        note: 'Upgrade your core mobile website speed, accessibility, and conversion UX first.',
      },
    ],
  },
  technicalSection: {
    id: 'mobile-technical',
    eyebrow: 'Scope Transparency & Security',
    title: 'Clear technical boundaries before development starts.',
    description: 'Protecting your budget, user privacy, and release schedule.',
    pillars: [
      {
        id: 'mob-honest-platform',
        index: '01.',
        eyebrow: 'Cross-Platform Scope',
        title: 'Upfront clarity on native features and app store governance',
        summary: 'We scope honestly to cross-platform web-backed and React mobile architectures.',
        bullets: [
          'Ideal for booking apps, portals, directories, dashboards, and customer accounts',
          'We flag early if low-level hardware APIs or heavy native gaming demand specialist teams',
          'Developer accounts and app store ownership always stay under your business entity',
        ],
        calloutLabel: 'Honest Positioning',
        calloutText: 'No unverified native OS or guaranteed store-approval promises.',
      },
      {
        id: 'mob-security-perf',
        index: '02.',
        eyebrow: 'Security & Efficiency',
        title: 'Secure API sessions and lightweight mobile payloads',
        summary: 'Every request is validated server-side with minimal data stored on device.',
        bullets: [
          'HTTPS/TLS enforcement and least-privilege session tokens',
          'Optimised image sizing and lazy views for slower mobile networks',
          'UK GDPR minimisation limiting unnecessary device permissions',
        ],
        calloutLabel: 'User Privacy',
        calloutText: 'Request only the data and permissions your workflow truly needs.',
      },
    ],
  },
  processSection: {
    id: 'mobile-process',
    eyebrow: 'Delivery Roadmap',
    title: 'Four milestone phases taking mobile ideas from concept to tested release.',
    description: 'Validate flows interactively before committing full engineering time.',
    steps: [
      {
        step: '01.',
        title: 'Format & Workflow Scoping',
        summary: 'Compare responsive web app, installable PWA, or cross-platform app against user goals.',
        deliverable: 'Platform recommendation brief',
      },
      {
        step: '02.',
        title: 'Mobile UX & API Mapping',
        summary: 'Map screens, tap flows, error/offline states, auth boundaries, and backend endpoints.',
        deliverable: 'Interactive flow spec',
      },
      {
        step: '03.',
        title: 'Cross-Platform Build & QA',
        summary: 'Develop screens, connect live APIs, and test across representative mobile viewports.',
        deliverable: 'Testable staging build',
      },
      {
        step: '04.',
        title: 'Release Support & Maintenance',
        summary: 'Assist with launch handover, documentation, and ongoing post-launch iteration.',
        deliverable: 'Live mobile experience & docs',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-mobile',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Web-engineering precision applied thoughtfully to mobile interfaces.',
    description: 'Practical, maintainable apps built around your existing site and APIs.',
    items: [
      {
        index: '01.',
        title: 'Honest PWA vs App Guidance',
        summary: 'If a faster responsive web app saves money and friction, we will tell you.',
        standard: 'Pragmatic Advice',
      },
      {
        index: '02.',
        title: 'Unified Backend Continuity',
        summary: 'Seamless alignment with WordPress, WooCommerce, booking, and custom APIs.',
        standard: 'API Connected',
      },
      {
        index: '03.',
        title: 'Calm, Accessible Design',
        summary: 'High-contrast typography, generous touch targets, and clear state feedback.',
        standard: 'WCAG 2.2 AA Focus',
      },
      {
        index: '04.',
        title: 'Long-Term Code Ownership',
        summary: 'Clean TypeScript repositories and clear runbooks belong solely to your company.',
        standard: 'Zero Lock-In',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Mobile App Development FAQ',
    title: 'Straight answers on cross-platform builds, app stores, and upkeep.',
    description: 'What UK teams ask before investing in a mobile application.',
    faqs: [
      {
        id: 'mob-faq-1',
        question: 'Do you build native iOS/Android apps or cross-platform apps?',
        answer:
          'We focus on cross-platform mobile applications and installable progressive web apps (PWAs) connected to clean web APIs. If your project demands specialist low-level native Swift/Kotlin hardware engineering, we flag that honestly upfront.',
      },
      {
        id: 'mob-faq-2',
        question: 'Do we need an app-store listing, or is a progressive web app better?',
        answer:
          'Often an installable PWA delivers faster launch, instant updates, and zero app-store friction for booking or portal use cases. We compare both routes clearly during scoping based on how your customers return.',
      },
      {
        id: 'mob-faq-3',
        question: 'Can a mobile app connect directly to our WordPress site or booking calendar?',
        answer:
          'Yes, provided clean REST API endpoints are available or built safely server-side. Users see consistent accounts, bookings, and content across both desktop and mobile.',
      },
      {
        id: 'mob-faq-4',
        question: 'Do you guarantee App Store or Google Play approval?',
        answer:
          'No agency can guarantee third-party store approval decisions. Where store distribution is in scope, apps are built thoughtfully around standard guidelines, and developer accounts remain owned directly by your business.',
      },
      {
        id: 'mob-faq-5',
        question: 'Can you maintain and update the app after launch?',
        answer:
          'Yes. We offer structured maintenance covering API compatibility updates, bug fixes, performance checks, and incremental feature work.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Mobile & Portal Solutions',
    title: 'Combine mobile interfaces with portals, scheduling, and fast websites',
    items: [
      {
        eyebrow: 'Backend & Portals',
        title: 'Custom Software Development',
        description:
          'Full web applications, client portals, and REST APIs powering your mobile experience.',
        ctaLabel: 'Explore custom software',
        targetType: 'route',
        href: '/services/custom-software-development/',
      },
      {
        eyebrow: 'Online Scheduling',
        title: 'Booking & Appointment Systems',
        description:
          'Mobile-friendly online booking flows synced cleanly with calendars and reminders.',
        ctaLabel: 'Explore booking systems',
        targetType: 'route',
        href: '/services/booking-appointment-systems/',
      },
      {
        eyebrow: 'Healthcare Focus',
        title: 'Healthcare Website & Software Solutions',
        description:
          'Accessible clinic websites, practitioner profiles, and mobile patient journeys.',
        ctaLabel: 'Explore healthcare solutions',
        targetType: 'route',
        href: '/industries/healthcare-solutions/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Plan Your Mobile Experience',
    headline: 'Exploring a mobile app, booking companion, or customer portal?',
    description:
      'Email your core user journey and existing systems to wpcarepoint@gmail.com for honest format and feasibility feedback.',
    mailtoSubject: 'Mobile App Development Enquiry',
    primaryButtonLabel: 'Scope Mobile App',
  },
};
