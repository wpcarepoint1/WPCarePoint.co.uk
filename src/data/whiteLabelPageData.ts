import { BRAND_INFO } from './homepageData';

export const WHITE_LABEL_PAGE_DATA = {
  routePath: '/white-label-wordpress-support-uk/',
  canonicalUrl: 'https://wpcarepoint.co.uk/white-label-wordpress-support-uk/',
  metaTitle: 'White-Label WordPress Support UK',
  metaDescription:
    'NDA-backed white-label WordPress maintenance for UK agencies: staging-first updates, off-site backups, restore tests and branded reports. Enquire.',
  eyebrow: 'Agency Partner Channel · WPCarePoint UK',
  headline: 'White-Label WordPress Support for UK Digital Agencies',
  description:
    'Invisible WordPress and WooCommerce engineering behind your brand—staging-first updates, off-site restore tests, and unbranded reports.',
  pillars: [
    {
      index: '01.',
      title: 'Staging-First Update Workflow',
      summary:
        'Core, theme, and plugin updates tested on staging clones first, including WooCommerce carts.',
    },
    {
      index: '02.',
      title: 'Off-Site Daily Backups & Restore Tests',
      summary:
        'Encrypted off-site archives paired with scheduled test restores so recovery is verified.',
    },
    {
      index: '03.',
      title: 'Mutual NDA & Strict No-Poach Clause',
      summary:
        'Written non-solicitation commitments—we never contact clients or brand reports.',
    },
    {
      index: '04.',
      title: 'Branded Monthly Client Reports',
      summary:
        'Agency-branded logs covering plugin updates, backup checks, and PHP/security notes.',
    },
    {
      index: '05.',
      title: 'Written Response Expectations',
      summary:
        'Clear written triage priorities for urgent faults and routine tickets per partner agreement.',
    },
    {
      index: '06.',
      title: 'Full Code & Access Ownership',
      summary:
        'Zero proprietary lock-in plugins—your agency and clients keep full repo and host control.',
    },
  ],
  volumeTiers: [
    {
      tier: 'Starter Partner',
      sites: '3–9 Client Sites',
      workflow: 'Weekly staging updates, off-site backups, uptime monitoring',
      reporting: 'Unbranded / agency-branded monthly summary',
      pricingLabel: 'Enquire for Partner Pricing',
    },
    {
      tier: 'Growth Partner',
      sites: '10–24 Client Sites',
      workflow: 'Daily backups, WooCommerce checks, restore tests, hardening',
      reporting: 'Branded monthly pack + quarterly review',
      pricingLabel: 'Enquire for Partner Pricing',
    },
    {
      tier: 'Scale Partner',
      sites: '25+ Client Sites',
      workflow: 'Dedicated update windows, overflow builds, priority triage',
      reporting: 'Full white-label reporting + single contact point',
      pricingLabel: 'Enquire for Partner Pricing',
    },
  ],
  checklist: [
    'Mutual NDA signed before sharing staging access or client URLs',
    'Documented Git, staging, and production rollout workflow',
    'Direct agency-only email escalation (never client-facing)',
    'Transparent GBP (£) partner pricing agreed after portfolio audit',
    'Optional overflow engineering for speed, WooCommerce, and Quick Fixes',
  ],
  onboardingWorkflow: [
    {
      step: '01.',
      title: 'Mutual NDA & Stack Audit',
      summary: 'Sign mutual NDA and audit themes, plugins, UK hosting, and WooCommerce stores.',
    },
    {
      step: '02.',
      title: 'Staging & Off-Site Backup Setup',
      summary: 'Configure isolated staging QA, encrypted off-site backups, and rollback notes.',
    },
    {
      step: '03.',
      title: 'Invisible Delivery & Agency Reporting',
      summary: 'Ship updates and overflow builds cleanly with unbranded monthly summaries.',
    },
  ],
  monthlyReportSections: [
    'WordPress core, theme, and plugin changelog with staging QA status',
    'Encrypted off-site backup log and periodic test-restore outcome',
    'Security checks, PHP version advisories, and stale plugin flags',
    'Core Web Vitals or WooCommerce improvements for agency sign-off',
  ],
  faqs: [
    {
      id: 'wl-contact',
      question: 'Will WPCarePoint ever contact our agency clients directly?',
      answer:
        'No. Our partner terms include a mutual NDA and explicit no-poach clause. All contact runs through your team under your agency branding.',
    },
    {
      id: 'wl-pricing',
      question: 'How is white-label partner pricing structured?',
      answer:
        'Rates are quoted in GBP (£) across 3–9, 10–24, and 25+ site tiers after reviewing site complexity and WooCommerce footprint.',
    },
    {
      id: 'wl-updates',
      question: 'Do you update live client sites directly?',
      answer:
        'No. Core, theme, and plugin updates run on staging first with off-site backups and post-release form and checkout QA.',
    },
    {
      id: 'wl-hosting',
      question: 'Do our clients need to move to specific hosting?',
      answer:
        'No. We work on your existing UK and managed hosts and report any server bottlenecks privately to your agency.',
    },
    {
      id: 'wl-report',
      question: 'Can we review a sample white-label monthly report before committing?',
      answer: `Yes. Email ${BRAND_INFO.email} with your agency name and site count for a sample unbranded report and onboarding pack.`,
    },
  ],
};
