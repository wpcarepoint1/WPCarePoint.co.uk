import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const WEBSITE_CARE_SUPPORT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'website-care-support',
  routePath: '/services/website-care-support/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/website-care-support/',
  metaTitle: 'WordPress Maintenance Plans UK',
  metaDescription:
    'UK WordPress maintenance plans: staging-tested updates, daily off-site backups, security hardening and one-off Quick Fixes. Enquire for pricing.',
  serviceSchemaName: 'Website Care & Technical Support',
  breadcrumbLabel: 'Website Care & Technical Support',
  hero: {
    eyebrow: '04 · Website Care & Technical Support',
    headline: 'Proactive website care keeping WordPress updated and protected.',
    description:
      'Staging-tested updates, encrypted off-site backups, malware cleanup triage, plus one-off WordPress Quick Fixes.',
    primaryCtaLabel: 'Book a Care Consultation',
    secondaryCtaLabel: 'View Care Tiers',
    secondaryCtaTargetId: 'care-plan-tiers',
    imageUrl: '/src/assets/images/wp_care_support_desk_1795994146455.jpg',
    imageAlt:
      'Developer workstation showing WordPress staging dashboard, automated cloud backup checks, and clean code maintenance',
    imageCaption: 'Staging-first updates · Encrypted off-site backups · Direct email support',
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
      'Blind "Update All" clicks on live sites often break forms, styling, or checkouts mid-week.',
      'We test updates on staging first, maintain independent encrypted off-site backups, monitor uptime, and handle standalone bug or security triage by email.',
    ],
    asideEyebrow: 'Honest Stewardship Standard',
    asideTitle: 'Clear terms without invented SLA gimmicks',
    asidePoints: [
      {
        title: 'No Arbitrary Response Promises',
        detail:
          'Support hours and scope boundaries are confirmed transparently in writing—never invented "24/7" claims.',
      },
      {
        title: 'Fair Scope-Led Pricing',
        detail:
          'Brochure sites and active WooCommerce shops receive tailored backup and testing schedules.',
      },
      {
        title: 'Emergency Help by Availability',
        detail:
          'Urgent faults or malware requests are assessed directly via contact@wpcarepoint.co.uk.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'care-capabilities',
    eyebrow: 'Maintenance, Security & Support Capabilities',
    title: 'Comprehensive technical care built to protect uptime, data integrity, and peace of mind.',
    description:
      'Every core layer—from routine plugin patching and encrypted restore points to bug investigation—is handled systematically.',
    items: [
      {
        index: '01.',
        title: 'WordPress Maintenance & Staging Updates',
        subtitle: 'Core · Themes · Vetted Plugins',
        summary:
          'Managed updates verified in an isolated staging environment before deployment so visual layouts, menus, and forms never break silently in production.',
        points: [
          'WordPress core, theme, and plugin update cycles validated on staging',
          'Functional inspection of key pages, forms, and checkout routes post-update',
          'PHP version compatibility tracking alongside your UK hosting environment',
        ],
      },
      {
        index: '02.',
        title: 'Website Security & Hardening',
        subtitle: 'Access Hygiene · Firewall · Cleanup Readiness',
        summary:
          'Practical security layers reducing common WordPress attack vectors across login endpoints, file permissions, and vulnerable extensions.',
        points: [
          'Hardened wp-admin access controls, user role audits, and XML-RPC review',
          'Malware, injected spam file, and integrity scanning hygiene',
          'Cloudflare edge security alignment and SSL certificate verification',
        ],
      },
      {
        index: '03.',
        title: 'Encrypted Off-Site Backups & Recovery',
        subtitle: 'Independent Storage · Tested Restores',
        summary:
          'Your backup should never live solely on the same hosting account as your live site. We maintain independent encrypted restore points for files and databases.',
        points: [
          'Scheduled off-site encrypted backups separated from primary host storage',
          'Higher-frequency database snapshots available for WooCommerce stores',
          'Documented restoration workflow ready if hosting or code failures occur',
        ],
      },
      {
        index: '04.',
        title: 'Monitoring, Bug Fixes & Troubleshooting',
        subtitle: 'Uptime Checks · Error Diagnosis · Emergency Scope',
        summary:
          'Ongoing availability checks paired with direct engineering debugging when plugin conflicts, fatal PHP errors, or unexpected site faults occur.',
        points: [
          'Continuous uptime checks and broken certificate alerting',
          'Troubleshooting white-screen errors, layout regressions, and form issues',
          'Priority incident and WordPress emergency support subject to verified capacity',
        ],
      },
    ],
  },
  carePlansSection: {
    id: 'care-plan-tiers',
    eyebrow: 'Essential, Advanced & Elite Care Overview',
    title: 'Three structured stewardship tiers—scoped fairly around your platform.',
    description:
      'All ongoing plans are billed cleanly with transparent written scopes. Request tailored pricing for your website rather than paying arbitrary one-size-fits-all rates.',
    plans: [
      {
        id: 'essential',
        name: 'Essential Care',
        audience: 'For brochure websites & small UK businesses',
        pricingLabel: 'Enquire for Pricing',
        summary:
          'Core security hygiene, scheduled off-site backups, and tested staging updates to keep business websites dependable.',
        highlights: [
          'Off-site encrypted backups with structured restore points',
          'Core, theme, and plugin updates tested before deployment',
          'Continuous availability checks and security hardening',
          'Direct email technical support from WPCarePoint',
        ],
      },
      {
        id: 'advanced',
        name: 'Advanced Care',
        audience: 'For growing service companies & lead-gen sites',
        pricingLabel: 'Enquire for Pricing',
        highlighted: true,
        summary:
          'Proactive speed oversight, priority incident remediation, and recurring engineering time for continuous site improvements.',
        highlights: [
          'More frequent encrypted off-site backups and staging checks',
          'WordPress performance tuning and Core Web Vitals review',
          'Priority malware investigation and clean site remediation',
          'Dedicated monthly engineering hours for content or UI updates',
        ],
      },
      {
        id: 'elite',
        name: 'Elite Care',
        audience: 'For WooCommerce stores & business-critical platforms',
        pricingLabel: 'Enquire for Pricing',
        summary:
          'Comprehensive technical governance, transactional checkout checks, and tailored roadmap support for revenue-critical sites.',
        highlights: [
          'High-frequency database snapshots for active eCommerce orders',
          'Checkout, payment gateway, and critical-path regression checks',
          'Structured monthly engineering allocation for feature delivery',
          'Bespoke retainer scope agreed around operational requirements',
        ],
      },
    ],
    quickFixEyebrow: 'One-Off WordPress Fixes',
    quickFixTitle: 'Need a standalone fix without an ongoing Care Plan?',
    quickFixDescription:
      'Whether dealing with a critical plugin conflict, broken layout, SSL certificate warning, database connection error, or post-migration fault, you can commission a single scoped WordPress Quick Fix directly by email.',
    quickFixButtonLabel: 'Enquire About a Quick Fix',
    quickFixSubject: 'One-Off WordPress Quick Fix Enquiry',
  },
  technicalSection: {
    id: 'care-safeguards',
    eyebrow: 'Operational & Support Safeguards',
    title: 'How we protect live business websites during routine maintenance and urgent repairs.',
    description:
      'Clarity on staging workflow, emergency assistance boundaries, and handover independence.',
    pillars: [
      {
        id: 'care-staging',
        index: '01.',
        eyebrow: 'Staging-First Update Discipline',
        title: 'Testing plugin and theme updates away from public visitors',
        summary:
          'Blind updates inside the live WordPress dashboard remain the most common cause of sudden website breakage. Our care workflow enforces isolation first.',
        bullets: [
          'Full backup taken immediately prior to staging update cycles',
          'Visual inspection of homepage, header navigation, and mobile menus',
          'Contact page, search, and WooCommerce basket verification on test copy',
          'Controlled production rollout with quick-rollback readiness',
        ],
        calloutLabel: 'Update Safety',
        calloutText: 'Zero blind "Update All" clicks on live business websites.',
      },
      {
        id: 'care-emergency',
        index: '02.',
        eyebrow: 'Emergency & Malware Triage',
        title: 'Structured triage when a site goes down or faces suspected malware',
        summary:
          'When a fatal PHP fault, redirect hack, or security incident hits, methodical triage matters more than empty marketing slogans. Urgent requests are assessed by email against verified engineering capacity.',
        bullets: [
          'Email contact@wpcarepoint.co.uk with your website URL, error code, and host context',
          'Immediate forensic snapshot preservation before touching affected files or databases',
          'Root-cause isolation across error logs, injected scripts, plugins, DNS, or host rules',
          'Clean remediation and post-incident hardening notes delivered clearly in writing',
        ],
        calloutLabel: 'Availability Clarity',
        calloutText:
          'Emergency & Malware Triage is provided subject to verified engineering availability and written scope confirmation.',
      },
      {
        id: 'care-monitoring',
        index: '03.',
        eyebrow: 'Monitoring, Backups & Host Coordination',
        title: 'Independent off-site resilience paired with clear UK hosting visibility',
        summary:
          'If your web host has a hardware fault or billing hiccup, an external backup copy protects your business continuity.',
        bullets: [
          'Automated uptime alerts notifying engineering on extended outages',
          'Off-site encrypted archive copies retained outside single-host failure zones',
          'Coordinating calmly with UK hosts (20i, Krystal, SiteGround UK, Cloudflare) if server-side issues arise',
          'Periodic checks verifying expired domains or DNS mismatches do not slip unnoticed',
        ],
        calloutLabel: 'Data Residency',
        calloutText: 'Backups and restoration procedures are agreed clearly in your onboarding scope.',
      },
      {
        id: 'care-quickfix',
        index: '04.',
        eyebrow: 'One-Off Fixes & Transparent Exit',
        title: 'No captive contracts—commission standalone repairs or step away cleanly',
        summary:
          'Good stewardship earns trust through reliability, not restrictive cancellation hurdles. Both one-off fixes and monthly plans respect full ownership.',
        bullets: [
          'Standalone WordPress Quick Fixes scoped in writing before repair work begins',
          'Zero proprietary plugins holding site layouts hostage if you cancel',
          'Written summary after technical interventions documenting what changed and why',
          'Direct pathway to combine Care Plans with WordPress Speed or SEO improvements',
        ],
        calloutLabel: 'Zero Lock-In',
        calloutText: 'Your hosting, backups, and codebase stay fully accessible to your business.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Care Onboarding & Maintenance Cycle',
    title: 'Four methodical steps from technical onboarding audit to steady monthly care.',
    description:
      'Whether joining a Care Plan or commissioning a one-off WordPress fix, everything starts with a verified baseline.',
    steps: [
      {
        step: '01.',
        title: 'Baseline Audit & Access Check',
        summary:
          'We verify WordPress, plugin, PHP, SSL, and hosting health while establishing encrypted off-site backups before touching any code.',
        deliverable: 'Written site health & risk summary',
      },
      {
        step: '02.',
        title: 'Clean Staging & Security Setup',
        summary:
          'We establish isolated staging workflow rules, clean stale plugins/users, and verify monitoring and backup restoration paths.',
        deliverable: 'Active backup & staging pipeline',
      },
      {
        step: '03.',
        title: 'Managed Updates & Regression QA',
        summary:
          'Scheduled core, theme, and plugin updates run on staging first, checked across mobile/desktop layouts, forms, and checkouts.',
        deliverable: 'Tested live maintenance updates',
      },
      {
        step: '04.',
        title: 'Ongoing Support & Troubleshooting',
        summary:
          'Direct email technical support handles troubleshooting, minor engineering updates (on eligible scopes), and speed/security hygiene.',
        deliverable: 'Written update notes & direct support',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-care',
    eyebrow: 'Why Trust WPCarePoint With Maintenance',
    title: 'Direct senior engineering support without bloated support queues.',
    description:
      'When something breaks, you communicate directly with engineers who build and debug WordPress code every day.',
    items: [
      {
        index: '01.',
        title: 'No Unverified SLA Marketing Gimmicks',
        summary:
          'We confirm honest support coverage, hours, and terms clearly in writing rather than overpromising unrealistic 24/7 response guarantees.',
        standard: 'Transparent Written Terms',
      },
      {
        index: '02.',
        title: 'Real Engineering Debugging',
        summary:
          'Rather than merely re-installing plugins, we inspect PHP logs, database autoloads, theme hooks, and edge caching rules cleanly.',
        standard: 'Code-Level Troubleshooting',
      },
      {
        index: '03.',
        title: 'Fair Scope-Led Pricing',
        summary:
          'Brochure websites, lead-gen hubs, and busy WooCommerce stores receive right-sized stewardship without overpaying for unused extras.',
        standard: 'Enquire for Accurate Scoping',
      },
      {
        index: '04.',
        title: 'Unified Speed & Security Oversight',
        summary:
          'Maintenance pairs cleanly with Core Web Vitals speed engineering and technical SEO protection so your site stays fast as well as safe.',
        standard: 'Care · Speed · Stability',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Website Care & Support FAQ',
    title: 'Clear answers about Care Plans, Quick Fixes, backups, and pricing.',
    description:
      'Transparent expectations on how WPCarePoint maintains UK WordPress and WooCommerce sites.',
    faqs: [
      {
        id: 'wc-faq-1',
        question: 'Why do Essential, Advanced, and Elite Care show "Enquire for Pricing"?',
        answer:
          'Website care requirements vary significantly between a compact 5-page WordPress site, a custom multi-API platform, and an active WooCommerce store needing checkout regression testing and frequent database backups. Scoping in writing ensures transparent pricing without hidden extras.',
      },
      {
        id: 'wc-faq-2',
        question: 'Do you guarantee 24/7 phone support or a fixed 30-minute SLA?',
        answer:
          'No. We do not publish unverified 24/7 support claims, call-centre phone lines, or fixed minute-by-minute SLA promises. All technical communication runs by email at contact@wpcarepoint.co.uk with clear written scope agreements tailored to your site tier.',
      },
      {
        id: 'wc-faq-3',
        question: 'Can we book a one-off WordPress fix without joining a monthly Care Plan?',
        answer:
          'Yes. If you have an urgent error, broken plugin update, SSL issue, or layout bug, email your website URL and symptoms to contact@wpcarepoint.co.uk for standalone Quick Fix scoping with zero ongoing tie-in.',
      },
      {
        id: 'wc-faq-4',
        question: 'Are updates tested on staging before touching our live website?',
        answer:
          'Yes. Prior to updating production WordPress core, themes, or plugins, we secure an off-site backup and validate updates cleanly so menus, forms, and WooCommerce checkouts remain intact.',
      },
      {
        id: 'wc-faq-5',
        question: 'Can you help if our WordPress website has already been compromised or hacked?',
        answer:
          'Yes, subject to verified engineering assessment and capacity. Email your domain and symptoms to contact@wpcarepoint.co.uk—we preserve forensic snapshots, audit injected files/spam URLs, clean the codebase, harden access, and advise on Google indexing recovery.',
      },
      {
        id: 'wc-faq-6',
        question: 'What happens if we already host with 20i, Krystal, SiteGround UK, or Cloudflare?',
        answer:
          'We work comfortably alongside all major UK hosting providers and Cloudflare DNS setups. You keep full account ownership while we manage backups, staging checks, and security hygiene.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Care & Engineering Services',
    title: 'Pair ongoing stewardship with performance and architecture improvements',
    items: [
      {
        eyebrow: 'Performance Engineering',
        title: 'WordPress Speed Optimisation',
        description:
          'Standalone bottleneck audits, WebP media conversion, database cleanup, and Core Web Vitals tuning on staging.',
        ctaLabel: 'Explore Speed Optimisation',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'UK Agency Partners',
        title: 'White-Label WordPress Support UK',
        description:
          'Confidential NDA-backed maintenance, staging updates, and branded client reporting built for UK digital agencies.',
        ctaLabel: 'Explore Agency Partnerships',
        targetType: 'route',
        href: '/white-label-wordpress-support-uk/',
      },
      {
        eyebrow: 'Technical Guide',
        title: 'UK WordPress Maintenance Checklist',
        description:
          'Our engineering checklist covering encrypted off-site backups, staging clones, smoke tests, and security hygiene.',
        ctaLabel: 'Read Maintenance Guide',
        targetType: 'route',
        href: '/blog/wordpress-maintenance-checklist-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Enquire About Website Care or Quick Fixes',
    headline: 'Keep your WordPress or WooCommerce site updated, backed up, and dependable.',
    description:
      'Email your website URL, hosting setup, and whether you are looking for Essential/Advanced/Elite Care or a one-off fix to contact@wpcarepoint.co.uk.',
    mailtoSubject: 'Website Care & Technical Support Enquiry',
    primaryButtonLabel: 'Enquire by Email',
  },
};
