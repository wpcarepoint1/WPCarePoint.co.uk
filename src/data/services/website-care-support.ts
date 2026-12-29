import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const WEBSITE_CARE_SUPPORT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'website-care-support',
  routePath: '/services/website-care-support/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/website-care-support/',
  metaTitle: 'WordPress Maintenance & Care Plans UK | WPCarePoint',
  metaDescription:
    'UK WordPress maintenance and support plans: staging-tested updates, off-site backups, security hardening and one-off Quick Fixes. Enquire for pricing.',
  serviceSchemaName: 'Website Care & Technical Support',
  breadcrumbLabel: 'Website Care & Technical Support',
  hero: {
    eyebrow: '04 · Website Care & Technical Support',
    headline: 'WordPress maintenance & care plans keeping UK sites secure and updated.',
    description:
      'Staging-tested updates, encrypted off-site backups, malware cleanup, and standalone WordPress Quick Fixes with zero lock-in.',
    primaryCtaLabel: 'Book a Care Consultation',
    secondaryCtaLabel: 'View Care Tiers',
    secondaryCtaTargetId: 'care-plan-tiers',
    imageUrl: '/src/assets/images/wp_care_support_desk_1795994146455.jpg',
    imageAlt:
      'Developer workstation showing WordPress staging dashboard, automated cloud backup checks, and clean code maintenance',
    imageCaption: 'Staging updates · Encrypted off-site backups · UK email support',
    standards: [
      { label: 'Update Workflow', value: 'Tested on Staging First' },
      { label: 'Backup Discipline', value: 'Encrypted Off-Site Copies' },
      { label: 'Care Plan Pricing', value: 'Scoped Honestly in Writing' },
      { label: 'Quick Fix & Triage', value: 'One-Off & Emergency Scope' },
    ],
  },
  jumpLinks: [
    { label: 'Why Care Matters', targetId: 'service-intro' },
    { label: 'Care Scope', targetId: 'care-capabilities' },
    { label: 'Plan Tiers & Quick Fix', targetId: 'care-plan-tiers' },
    { label: 'Emergency & Malware Triage', targetId: 'care-emergency' },
    { label: 'Technical Safeguards', targetId: 'care-safeguards' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  introSection: {
    id: 'service-intro',
    eyebrow: 'Why Ongoing Website Maintenance Matters',
    title: 'Preventing WordPress decay costs far less than emergency recovery.',
    paragraphs: [
      'Blind live "Update All" clicks regularly break themes, contact forms, or WooCommerce baskets.',
      'We test updates on staging first, keep independent encrypted off-site backups, monitor uptime, and scope standalone Quick Fixes by email.',
    ],
    asideEyebrow: 'Honest Stewardship Standard',
    asideTitle: 'Clear terms without invented SLA gimmicks',
    asidePoints: [
      {
        title: 'No Arbitrary Response Promises',
        detail: 'Hours and scope are confirmed in writing—zero fake round-the-clock SLA slogans.',
      },
      {
        title: 'Fair Scope-Led Pricing',
        detail: 'Brochure sites and WooCommerce shops get right-sized backup and QA cycles.',
      },
      {
        title: 'Emergency Help by Availability',
        detail: 'Urgent faults or malware requests assessed via wpcarepoint@gmail.com.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'care-capabilities',
    eyebrow: 'Maintenance, Security & Support Capabilities',
    title: 'Technical care protecting uptime, backups, and daily peace of mind.',
    description: 'Patching, off-site restore points, hardening, and PHP error debugging handled systematically.',
    items: [
      {
        index: '01.',
        title: 'WordPress Maintenance & Staging Updates',
        subtitle: 'Core · Themes · Vetted Plugins',
        summary:
          'Updates verified on staging before live release so layouts, forms, and checkouts stay intact.',
        points: [
          'Core, theme, and plugin updates validated in staging',
          'Visual and form regression checks post-update',
          'PHP compatibility tracked with your UK host',
        ],
      },
      {
        index: '02.',
        title: 'Website Security & Hardening',
        subtitle: 'Access Hygiene · Firewall · Cleanup',
        summary:
          'Practical hardening closing common login, permission, and plugin attack vectors.',
        points: [
          'Hardened wp-admin logins, role audits, and XML-RPC locks',
          'Malware, spam injection, and file integrity checks',
          'Cloudflare edge rules and SSL certificate checks',
        ],
      },
      {
        index: '03.',
        title: 'Encrypted Off-Site Backups & Recovery',
        subtitle: 'Independent Storage · Tested Restores',
        summary:
          'Encrypted file and database backups stored off-host with verified restore paths.',
        points: [
          'Scheduled off-site backups isolated from primary host',
          'High-frequency DB snapshots for WooCommerce orders',
          'Tested restore process if server faults occur',
        ],
      },
      {
        index: '04.',
        title: 'Monitoring, Bug Fixes & Troubleshooting',
        subtitle: 'Uptime Checks · Error Logs · Triage',
        summary:
          'Continuous uptime alerting paired with code-level PHP, plugin, and caching debugging.',
        points: [
          'Uptime monitoring and SSL expiry alerts',
          'Fixing white-screen errors, layout breaks, and form failures',
          'Emergency triage subject to verified capacity',
        ],
      },
    ],
  },
  carePlansSection: {
    id: 'care-plan-tiers',
    eyebrow: 'Essential, Advanced & Elite Care Overview',
    title: 'Three structured stewardship tiers—scoped around your platform.',
    description: 'Transparent written scopes matched to your site size rather than bloated flat retainers.',
    plans: [
      {
        id: 'essential',
        name: 'Essential Care',
        audience: 'For brochure sites & small UK businesses',
        pricingLabel: 'Enquire for Pricing',
        summary:
          'Core security hardening, off-site backups, and staging-tested updates.',
        highlights: [
          'Encrypted off-site backups and restore points',
          'Staging-tested core, theme, and plugin updates',
          'Uptime monitoring and security hardening',
          'Direct email engineering support',
        ],
      },
      {
        id: 'advanced',
        name: 'Advanced Care',
        audience: 'For growing service & lead-gen websites',
        pricingLabel: 'Enquire for Pricing',
        highlighted: true,
        summary:
          'More frequent backups, Core Web Vitals oversight, and monthly engineering time.',
        highlights: [
          'Higher-frequency encrypted off-site backups',
          'WordPress speed checks and Core Web Vitals care',
          'Priority malware triage and clean remediation',
          'Monthly engineering hours for UI or content edits',
        ],
      },
      {
        id: 'elite',
        name: 'Elite Care',
        audience: 'For WooCommerce stores & critical platforms',
        pricingLabel: 'Enquire for Pricing',
        summary:
          'High-frequency DB snapshots, checkout regression QA, and tailored roadmap hours.',
        highlights: [
          'Frequent database backups for live eCommerce orders',
          'Basket, Stripe checkout, and critical-path QA checks',
          'Structured monthly allocation for ongoing builds',
          'Bespoke retainer terms agreed in writing',
        ],
      },
    ],
    quickFixEyebrow: 'One-Off WordPress Fixes',
    quickFixTitle: 'Need a standalone fix without an ongoing Care Plan?',
    quickFixDescription:
      'Commission a single scoped WordPress Quick Fix by email for plugin conflicts, broken layouts, SSL warnings, or database errors—zero ongoing tie-in.',
    quickFixButtonLabel: 'Enquire About a Quick Fix',
    quickFixSubject: 'One-Off WordPress Quick Fix Enquiry',
  },
  technicalSection: {
    id: 'care-safeguards',
    eyebrow: 'Operational & Support Safeguards',
    title: 'Protecting live business websites during routine care and urgent repairs.',
    description: 'Staging discipline, triage boundaries, and zero agency lock-in.',
    pillars: [
      {
        id: 'care-staging',
        index: '01.',
        eyebrow: 'Staging-First Update Discipline',
        title: 'Testing plugin and theme updates away from public visitors',
        summary:
          'Staging isolation catches broken CSS, forms, or gateways before visitors ever see them.',
        bullets: [
          'Off-site backup taken before every update cycle',
          'Visual check of homepage, header, and mobile menus',
          'Form, search, and WooCommerce cart checks on staging',
          'Controlled live rollout with rapid rollback path',
        ],
        calloutLabel: 'Update Safety',
        calloutText: 'Zero blind "Update All" clicks on live sites.',
      },
      {
        id: 'care-emergency',
        index: '02.',
        eyebrow: 'Emergency & Malware Triage',
        title: 'Structured triage when a site goes down or faces suspected malware',
        summary:
          'Urgent PHP crashes or redirect hacks are assessed rapidly by email against current capacity.',
        bullets: [
          'Email URL, symptoms, and host details to wpcarepoint@gmail.com',
          'Forensic snapshot preserved before modifying files or DB',
          'Root-cause check across logs, scripts, plugins, and DNS',
          'Clean file removal and written hardening summary',
        ],
        calloutLabel: 'Availability Clarity',
        calloutText: 'Subject to verified capacity and written scope.',
      },
      {
        id: 'care-monitoring',
        index: '03.',
        eyebrow: 'Monitoring, Backups & Host Coordination',
        title: 'Independent off-site resilience paired with UK hosting visibility',
        summary:
          'External backups keep your site recoverable even during primary host hardware faults.',
        bullets: [
          'Automated outage and SSL expiry alerting',
          'Off-site encrypted archives outside host storage',
          'Direct liaison with UK hosts (20i, Krystal, SiteGround UK, Cloudflare)',
          'Routine DNS and domain expiry health checks',
        ],
        calloutLabel: 'Data Residency',
        calloutText: 'Backup schedules confirmed clearly at onboarding.',
      },
      {
        id: 'care-quickfix',
        index: '04.',
        eyebrow: 'One-Off Fixes & Transparent Exit',
        title: 'No captive contracts—commission standalone repairs or step away cleanly',
        summary:
          'Standalone fixes and monthly Care Plans both preserve 100% client code and host access.',
        bullets: [
          'Written Quick Fix scope agreed before work starts',
          'Zero proprietary lock-in plugins tied to retainers',
          'Plain-English notes documenting every change made',
          'Easy pairing with WordPress Speed or SEO tracks',
        ],
        calloutLabel: 'Zero Lock-In',
        calloutText: 'Hosting, backups, and code remain fully yours.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Care Onboarding & Maintenance Cycle',
    title: 'Four methodical steps from onboarding audit to steady monthly care.',
    description: 'Every plan or Quick Fix begins with a verified baseline and safe backup.',
    steps: [
      {
        step: '01.',
        title: 'Baseline Audit & Access Check',
        summary: 'Inspect core, plugins, PHP, SSL, and take an encrypted backup before any changes.',
        deliverable: 'Site health & risk summary',
      },
      {
        step: '02.',
        title: 'Clean Staging & Security Setup',
        summary: 'Configure staging workflow, remove stale users/plugins, and test backup restores.',
        deliverable: 'Staging & backup pipeline',
      },
      {
        step: '03.',
        title: 'Managed Updates & Regression QA',
        summary: 'Test core, theme, and plugin updates on staging across key views, forms, and checkouts.',
        deliverable: 'Tested live updates',
      },
      {
        step: '04.',
        title: 'Ongoing Support & Troubleshooting',
        summary: 'Handle email support, included engineering updates, and ongoing speed/security checks.',
        deliverable: 'Update logs & direct email support',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-care',
    eyebrow: 'Why Trust WPCarePoint With Maintenance',
    title: 'Direct senior engineering support without bloated helpdesk queues.',
    description: 'Communicate directly with the WordPress engineers debugging your codebase.',
    items: [
      {
        index: '01.',
        title: 'No Unverified SLA Marketing Gimmicks',
        summary: 'Clear written support hours and scope—never fake round-the-clock SLA slogans.',
        standard: 'Transparent Written Terms',
      },
      {
        index: '02.',
        title: 'Real Engineering Debugging',
        summary: 'Inspect PHP logs, wp_options autoloads, hooks, and cache rules instead of guessing.',
        standard: 'Code-Level Troubleshooting',
      },
      {
        index: '03.',
        title: 'Fair Scope-Led Pricing',
        summary: 'Right-sized plans for brochure sites, lead-gen hubs, and active WooCommerce shops.',
        standard: 'Enquire for Accurate Scoping',
      },
      {
        index: '04.',
        title: 'Unified Speed & Security Oversight',
        summary: 'Maintenance integrates directly with Core Web Vitals speed and technical SEO.',
        standard: 'Care · Speed · Stability',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Website Care & Support FAQ',
    title: 'Clear answers about Care Plans, Quick Fixes, backups, and pricing.',
    description: 'Transparent expectations for UK WordPress and WooCommerce maintenance.',
    faqs: [
      {
        id: 'wc-faq-1',
        question: 'Why do Essential, Advanced, and Elite Care show "Enquire for Pricing"?',
        answer:
          'Needs differ sharply between a 5-page brochure site and a busy WooCommerce store requiring checkout QA and frequent DB backups. Written scoping keeps pricing fair with zero hidden fees.',
      },
      {
        id: 'wc-faq-2',
        question: 'Do you guarantee 24/7 phone support or a fixed 30-minute SLA?',
        answer:
          'No. We do not publish unverified round-the-clock phone claims or minute-by-minute SLA gimmicks. Support runs directly via wpcarepoint@gmail.com with honest written terms.',
      },
      {
        id: 'wc-faq-3',
        question: 'Can we book a one-off WordPress fix without joining a monthly Care Plan?',
        answer:
          'Yes. Email your website URL and symptoms to wpcarepoint@gmail.com for a standalone WordPress Quick Fix scoped cleanly in writing with zero ongoing tie-in.',
      },
      {
        id: 'wc-faq-4',
        question: 'Are updates tested on staging before touching our live website?',
        answer:
          'Yes. We capture an encrypted off-site backup and validate WordPress core, theme, and plugin updates on staging so forms and checkouts stay intact.',
      },
      {
        id: 'wc-faq-5',
        question: 'Can you help if our WordPress website has already been compromised or hacked?',
        answer:
          'Yes, subject to verified capacity. Email your domain to wpcarepoint@gmail.com—we take forensic snapshots, remove injected malware/spam paths, harden logins, and check indexing.',
      },
      {
        id: 'wc-faq-6',
        question: 'What happens if we already host with 20i, Krystal, SiteGround UK, or Cloudflare?',
        answer:
          'We work seamlessly alongside 20i, Krystal, SiteGround UK, Cloudflare, and all standard UK hosts while you retain 100% account ownership.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Care & Engineering Services',
    title: 'Pair ongoing stewardship with performance and partner support',
    items: [
      {
        eyebrow: 'Performance Engineering',
        title: 'WordPress Speed Optimisation',
        description:
          'One-off bottleneck audits, WebP media conversion, database cleanup, and Core Web Vitals tuning.',
        ctaLabel: 'Diagnose slow WordPress load times',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'UK Agency Partners',
        title: 'White-Label WordPress Support UK',
        description:
          'Confidential NDA maintenance, staging updates, and unbranded reports for UK agencies.',
        ctaLabel: 'Explore white-label agency support',
        targetType: 'route',
        href: '/white-label-wordpress-support-uk/',
      },
      {
        eyebrow: 'UK Technical Guide',
        title: 'UK WordPress Maintenance Checklist',
        description:
          'Step-by-step guide to off-site backups, staging clones, smoke tests, and hardening.',
        ctaLabel: 'Read the UK maintenance checklist',
        targetType: 'route',
        href: '/blog/wordpress-maintenance-checklist-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Enquire About Website Care or Quick Fixes',
    headline: 'Keep your WordPress or WooCommerce site updated, backed up, and dependable.',
    description:
      'Email your URL, UK host, and chosen Care tier or Quick Fix issue to wpcarepoint@gmail.com.',
    mailtoSubject: 'Website Care & Technical Support Enquiry',
    primaryButtonLabel: 'Enquire by Email',
  },
};
