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
    'Reliable, completely invisible WordPress and WooCommerce engineering behind your agency brand. We handle staging-tested updates, encrypted off-site backups, restore verification, and plain-English branded reporting while you keep full client ownership.',
  pillars: [
    {
      index: '01.',
      title: 'Staging-First Update Workflow',
      summary:
        'Core, theme, and plugin updates are tested on staging clones before touching production—including WooCommerce cart and checkout verification.',
    },
    {
      index: '02.',
      title: 'Off-Site Daily Backups & Restore Tests',
      summary:
        'Separate encrypted off-site archives paired with scheduled test restores so recoverability is verified rather than assumed.',
    },
    {
      index: '03.',
      title: 'Mutual NDA & Strict No-Poach Clause',
      summary:
        'Written confidentiality and non-solicitation commitments. We never contact your clients directly or place WPCarePoint branding in reports.',
    },
    {
      index: '04.',
      title: 'Branded Monthly Client Reports',
      summary:
        'Clean, agency-branded update logs detailing versions applied, backup verification status, security posture, and upcoming PHP/plugin notes.',
    },
    {
      index: '05.',
      title: 'Written Response Expectations',
      summary:
        'Agreed written triage priorities for urgent production faults, standard tickets, and routine changes—scoped clearly per partner agreement.',
    },
    {
      index: '06.',
      title: 'Full Code & Access Ownership',
      summary:
        'Zero proprietary lock-in plugins or opaque licences. Your agency and clients retain complete repository, hosting, and domain control.',
    },
  ],
  volumeTiers: [
    {
      tier: 'Starter Partner',
      sites: '3–9 Client Sites',
      workflow: 'Weekly staging-tested updates, off-site backups, uptime monitoring',
      reporting: 'Unbranded / agency-branded monthly summary',
      pricingLabel: 'Enquire for Partner Pricing',
    },
    {
      tier: 'Growth Partner',
      sites: '10–24 Client Sites',
      workflow: 'Daily backups, WooCommerce update checks, scheduled restore tests, security hardening',
      reporting: 'Custom-branded monthly report pack + quarterly tech review',
      pricingLabel: 'Enquire for Partner Pricing',
    },
    {
      tier: 'Scale Partner',
      sites: '25+ Client Sites',
      workflow: 'Dedicated maintenance windows, overflow dev support, priority triage',
      reporting: 'Full white-label reporting + dedicated single point of contact',
      pricingLabel: 'Enquire for Partner Pricing',
    },
  ],
  checklist: [
    'Mutual NDA signed prior to sharing any staging credentials or client URLs',
    'Dedicated Git / staging / production workflow documented during onboarding',
    'Direct email escalation channel for your account managers (never client-facing)',
    'Clear written partner pricing agreed in GBP (£) following portfolio review',
    'Optional overflow engineering for speed optimisation, WooCommerce, and Quick Fixes',
  ],
  onboardingWorkflow: [
    {
      step: '01.',
      title: 'Mutual NDA & Stack Audit',
      summary:
        'We execute your mutual NDA and review active client themes, plugins, hosting access, and WooCommerce requirements in writing.',
    },
    {
      step: '02.',
      title: 'Staging & Off-Site Backup Setup',
      summary:
        'Every partner site gets isolated staging testing, encrypted off-site backups, and documented rollback notes before routine changes run.',
    },
    {
      step: '03.',
      title: 'Invisible Delivery & Agency Reporting',
      summary:
        'Routine updates and overflow builds ship on schedule while your account team receives clean unbranded or white-label monthly summaries.',
    },
  ],
  monthlyReportSections: [
    'WordPress core, theme, and plugin update changelog with staging test outcomes',
    'Encrypted off-site backup schedule and periodic test-restore status',
    'Security audit notes, PHP compatibility advisories, and inactive plugin checks',
    'Core Web Vitals speed or WooCommerce recommendations queued for agency approval',
  ],
  faqs: [
    {
      id: 'wl-contact',
      question: 'Will WPCarePoint ever contact our agency clients directly?',
      answer:
        'No. Our white-label partnership agreements include a mutual NDA and explicit no-poach clause. All communication runs solely through your agency team, and monthly reports carry your branding only.',
    },
    {
      id: 'wl-pricing',
      question: 'How is white-label partner pricing structured?',
      answer:
        'Partner rates are quoted in GBP (£) on a written per-site ladder (3–9, 10–24, and 25+ sites) after we inspect site complexity, WooCommerce footprint, and hosting environment.',
    },
    {
      id: 'wl-updates',
      question: 'Do you update live client sites directly?',
      answer:
        'No. Routine WordPress core, theme, and plugin updates follow a staging-first workflow with verified off-site backups and post-release smoke tests covering forms and WooCommerce checkouts.',
    },
    {
      id: 'wl-hosting',
      question: 'Do our clients need to move to specific hosting?',
      answer:
        'No. We work comfortably across your existing UK and managed WordPress hosts. If a specific server causes recurring bottlenecks, we document findings privately for your agency to decide.',
    },
    {
      id: 'wl-report',
      question: 'Can we review a sample white-label monthly report before committing?',
      answer: `Yes. Email ${BRAND_INFO.email} with your agency name and approximate WordPress site count, and we will share a sample white-label maintenance report layout and onboarding summary.`,
    },
  ],
};
