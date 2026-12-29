import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const CYBERSECURITY_WEBSITE_PROTECTION_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'cybersecurity-website-protection',
  routePath: '/services/cybersecurity-website-protection/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/cybersecurity-website-protection/',
  metaTitle: 'Cybersecurity & Website Protection UK | WPCarePoint',
  metaDescription:
    'WordPress hardening, security audits, malware cleanup, firewall setup and recovery planning to protect UK business websites safely.',
  serviceSchemaName: 'Cybersecurity & Website Protection',
  breadcrumbLabel: 'Cybersecurity & Website Protection',
  hero: {
    eyebrow: 'Security & Technical Care · Hardening, Cleanup & Recovery',
    headline: 'Website cybersecurity & protection built to prevent incidents before they disrupt trade.',
    description:
      'Dedicated security assessments, WordPress hardening, malware detection and cleanup, firewall configuration, and tested recovery planning—distinct from routine monthly maintenance.',
    primaryCtaLabel: 'Request Security Review',
    secondaryCtaLabel: 'Explore Protection Layers',
    secondaryCtaTargetId: 'security-problems',
    imageUrl: '/src/assets/images/wp_security_staging_lab_1796933257458.jpg',
    imageAlt:
      'WordPress security monitoring laptop displaying backup verification beside clean staging server hardware in Surrey',
    imageCaption: 'Isolated staging audits, access hardening & verified recovery plans',
    standards: [
      { label: 'Focus', value: 'Audits · Hardening · Recovery' },
      { label: 'Access Control', value: 'MFA & Least-Privilege Roles' },
      { label: 'Edge Defence', value: 'WAF · Rate Limits · Headers' },
      { label: 'Recovery Posture', value: 'Tested Off-Site Backups' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Risks Solved', targetId: 'security-problems' },
    { label: 'Capabilities', targetId: 'security-capabilities' },
    { label: 'Suitability', targetId: 'security-suitability' },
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
    eyebrow: 'Why Dedicated Website Protection Matters',
    title: 'General updates keep software current. Security engineering closes real attack paths.',
    paragraphs: [
      'Routine WordPress maintenance focuses on safe updates, backups, and minor editorial support. Dedicated cybersecurity protection goes further—assessing exposed credentials, outdated server configurations, vulnerable plugins, bot pressure, and incident recovery gaps.',
      'We work methodically inside staging and server boundaries to harden live websites without disrupting genuine UK visitors, search crawling, or checkout reliability. No honest engineer can promise 100% immunity from every emerging threat, so our focus is reducing attack surface and ensuring clean, rapid recovery.',
    ],
    asideEyebrow: 'Transparent Scope',
    asideTitle: 'Practical defence without scare tactics',
    asidePoints: [
      {
        title: 'Evidence-First Assessments',
        detail: 'Findings are documented clearly by priority, impact, and recommended fix.',
      },
      {
        title: 'Zero Destructive guesswork',
        detail: 'Every hardening rule and cleanup step runs alongside verified backups.',
      },
      {
        title: 'Plain-English Runbooks',
        detail: 'Your team receives clear guidance on access hygiene and escalation steps.',
      },
    ],
  },
  problemsSection: {
    id: 'security-problems',
    eyebrow: 'Common Website Vulnerabilities',
    title: 'Closing the practical weaknesses automated bots target every day.',
    description:
      'Most WordPress compromises come from predictable gaps rather than targeted zero-days.',
    layout: 'guardrail-cards',
    items: [
      {
        index: '01.',
        problem: 'Shared Logins & Over-Privileged Admin Accounts',
        impact: 'One compromised password or former contractor account exposes your entire site.',
        solution: 'Enforce individual accounts, MFA, least-privilege roles, and stale user cleanup.',
        boundaryNote: 'Access hygiene baseline',
      },
      {
        index: '02.',
        problem: 'Abandoned Plugins & Unpatched Vulnerabilities',
        impact: 'Legacy add-ons and old PHP versions leave known entry points open publicly.',
        solution: 'Audit every plugin and theme, replace risky bloat, and verify safe updates.',
        boundaryNote: 'Vulnerability triage',
      },
      {
        index: '03.',
        problem: 'Malware Injections, Spam Redirects & Blacklisting',
        impact: 'Injected scripts damage search trust, trigger browser warnings, and drop enquiries.',
        solution: 'Isolate infected files, clean database injections, rotate keys, and harden entry points.',
        boundaryNote: 'Incident cleanup & review',
      },
      {
        index: '04.',
        problem: 'Untested Backups When Something Breaks',
        impact: 'Discovering a corrupted or missing backup during an outage extends downtime badly.',
        solution: 'Configure encrypted off-site backups and rehearse isolated restore verification.',
        boundaryNote: 'Recovery planning',
      },
    ],
  },
  capabilitiesSection: {
    id: 'security-capabilities',
    eyebrow: 'Security Protection Capabilities',
    title: 'Layered technical safeguards for WordPress and business web platforms.',
    description: 'Scoped honestly around your current hosting, plugin stack, and risk profile.',
    items: [
      {
        index: '01.',
        title: 'Security Assessment & Vulnerability Audit',
        subtitle: 'Code · Plugins · Access · Headers',
        summary: 'Structured inspection highlighting exposed risks ranked by severity and effort.',
        points: [
          'Core, theme, plugin, and PHP runtime version audit',
          'File integrity, hidden admin user, and cron inspection',
          'HTTP security headers, TLS, and DNS posture checks',
        ],
      },
      {
        index: '02.',
        title: 'WordPress Hardening & Access Protection',
        subtitle: 'MFA · Permissions · Endpoint Control',
        summary: 'Practical configuration changes that remove default attack surfaces cleanly.',
        points: [
          'Least-privilege role setup and multi-factor authentication',
          'File editing disabled, tightened permissions, and XML-RPC control',
          'Login protection, brute-force limits, and salt/key rotation',
        ],
      },
      {
        index: '03.',
        title: 'Malware Detection, Cleanup & Post-Breach Hardening',
        subtitle: 'Forensic Triage · Clean Rebuild',
        summary: 'Methodical containment and removal of malicious payloads without losing clean content.',
        points: [
          'Isolation of rogue files, obfuscated PHP, and database spam',
          'Credential rotation across WordPress, SFTP, database, and APIs',
          'Follow-up hardening to prevent reinfection from the same gap',
        ],
      },
      {
        index: '04.',
        title: 'Firewall Tuning, Monitoring & Recovery Planning',
        subtitle: 'WAF · Alerts · Off-Site Backups',
        summary: 'Balanced edge filtering paired with clear incident playbooks and restore readiness.',
        points: [
          'Web application firewall rules tuned to minimise false blocks',
          'Uptime, SSL expiry, and suspicious-change monitoring guidance',
          'Written recovery plan with tested backup restoration steps',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'security-suitability',
    eyebrow: 'Choosing the Right Level of Care',
    title: 'When you need dedicated security protection versus ongoing maintenance.',
    description: 'Many UK businesses pair a one-off hardening audit with a steady Care Plan.',
    goodFitTitle: 'Dedicated website protection fits when:',
    goodFit: [
      {
        title: 'Your Site Handles Enquiries, Bookings or Orders',
        detail: 'Downtime, checkout tampering, or spam redirects directly impact revenue and trust.',
      },
      {
        title: 'You Suspect Suspicious Activity or Past Hacks',
        detail: 'Unknown admin users, pop-ups, slowdowns, or unexpected redirects need careful triage.',
      },
      {
        title: 'You Need Clearer Governance Without Hype',
        detail: 'Teams want documented controls, MFA hygiene, and practical UK GDPR-aligned practices.',
      },
    ],
    considerOtherTitle: 'Compare adjacent WPCarePoint services:',
    considerOther: [
      {
        label: 'WordPress Maintenance & Support',
        routePath: '/services/website-care-support/',
        note: 'Choose ongoing Care Plans for routine staging updates, backups, and support tickets.',
      },
      {
        label: 'Website Speed Optimisation',
        routePath: '/wordpress-speed-optimisation/',
        note: 'Best when slow Core Web Vitals or bloated scripts are your primary bottleneck.',
      },
      {
        label: 'Custom Web Solutions & Integrations',
        routePath: '/services/custom-web-solutions-integrations/',
        note: 'Replace risky third-party plugins with clean, version-controlled custom code.',
      },
    ],
  },
  technicalSection: {
    id: 'security-technical',
    eyebrow: 'Engineering Controls & Honest Boundaries',
    title: 'Reducing real risk while respecting realistic operational limits.',
    description: 'Security is a disciplined process—not a single plugin switch.',
    pillars: [
      {
        id: 'sec-honest-limits',
        index: '01.',
        eyebrow: 'Scope Transparency',
        title: 'Clear distinction between web hardening and enterprise SOC services',
        summary: 'We harden websites, WordPress stacks, and web-facing server configs responsibly.',
        bullets: [
          'Focused on websites, WordPress, WooCommerce, and custom web apps',
          'No misleading promises of "unhackable" sites or instant compliance stamps',
          'Clear escalation recommendations if host-level or specialist forensics are needed',
        ],
        calloutLabel: 'Honest Positioning',
        calloutText: 'Risk reduction, access discipline, and tested recovery.',
      },
      {
        id: 'sec-data-care',
        index: '02.',
        eyebrow: 'UK Data Hygiene',
        title: 'Protecting credentials, forms, and customer boundaries',
        summary: 'Every review considers least-privilege data exposure across site integrations.',
        bullets: [
          'Secrets isolated in server environment files, never client bundles',
          'Spam protection tuned without breaking accessible form entry',
          'Minimal data retention across enquiry forms and staging copies',
        ],
        calloutLabel: 'Staging Safety',
        calloutText: 'Production data is handled carefully and staging remains noindexed.',
      },
    ],
  },
  processSection: {
    id: 'security-process',
    eyebrow: 'How Protection Projects Run',
    title: 'Four structured phases from baseline audit to verified recovery.',
    description: 'Clear written checkpoints before any live firewall or access change rolls out.',
    steps: [
      {
        step: '01.',
        title: 'Baseline Audit & Backup',
        summary: 'Capture an isolated backup first, then inspect code, roles, plugins, and headers.',
        deliverable: 'Prioritised security audit summary',
      },
      {
        step: '02.',
        title: 'Cleanup & Hardening Plan',
        summary: 'Confirm exact changes, credential rotations, and any risky plugins needing replacement.',
        deliverable: 'Written remediation checklist',
      },
      {
        step: '03.',
        title: 'Staging & Controlled Rollout',
        summary: 'Apply fixes, harden permissions, tune firewall rules, and test critical flows live.',
        deliverable: 'Hardened site & QA verification',
      },
      {
        step: '04.',
        title: 'Recovery Playbook & Handover',
        summary: 'Verify restore procedures and hand over simple ongoing hygiene rules for your team.',
        deliverable: 'Recovery guide & change log',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-security',
    eyebrow: 'Why Choose WPCarePoint',
    title: 'Calm, methodical security work grounded in real WordPress engineering.',
    description: 'No fear-mongering alerts or bloated security suites fighting each other.',
    items: [
      {
        index: '01.',
        title: 'Lean Protection Without Speed Penalties',
        summary: 'Avoid stacking overlapping security plugins that drain PHP memory and TTFB.',
        standard: 'Performance Aware',
      },
      {
        index: '02.',
        title: 'Root-Cause Remediation First',
        summary: 'We trace how an issue happened rather than masking symptoms temporarily.',
        standard: 'Clean Diagnostics',
      },
      {
        index: '03.',
        title: 'Direct Access & Clear Language',
        summary: 'Plain-English reports business owners and developers can both act on.',
        standard: 'Transparent Reporting',
      },
      {
        index: '04.',
        title: 'Seamless Handover to Care Plans',
        summary: 'Keep hardened sites healthy over time with safe staged updates and backups.',
        standard: 'Ongoing Resilience',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Cybersecurity & Protection FAQ',
    title: 'Straight answers on website hardening, malware cleanup, and monitoring.',
    description: 'Clear expectations covering recovery, maintenance differences, and hosting scope.',
    faqs: [
      {
        id: 'sec-faq-1',
        question: 'How is this different from your WordPress Maintenance & Support service?',
        answer:
          'WordPress Maintenance & Support covers ongoing routine updates, backups, uptime checks, and small site edits. Cybersecurity & Website Protection is dedicated risk-reduction work: security assessments, access hardening, firewall tuning, malware cleanup, and incident recovery planning.',
      },
      {
        id: 'sec-faq-2',
        question: 'Can you clean a hacked WordPress website?',
        answer:
          'Yes, in most cases. We inspect infected files and database entries, back up evidence safely, clean or replace compromised core and plugin code, rotate credentials, and harden the site. Severely compromised shared servers may also require moving to clean hosting.',
      },
      {
        id: 'sec-faq-3',
        question: 'Can you guarantee my website will never be hacked?',
        answer:
          'No responsible security provider can guarantee 100% immunity against all future threats or zero-day vulnerabilities. We focus on removing common attack vectors, reducing blast radius, spotting anomalies promptly, and ensuring tested backups allow clean recovery.',
      },
      {
        id: 'sec-faq-4',
        question: 'Will adding firewall rules or hardening slow down my website?',
        answer:
          'Configured properly, no. Edge firewalls and clean server-level hardening actually reduce wasted bot traffic hitting PHP and your database. We test key pages, forms, and checkout flows carefully after changes.',
      },
      {
        id: 'sec-faq-5',
        question: 'How do we start a website security review?',
        answer:
          'Email your website URL, hosting provider, and any specific concerns (such as recent warnings, spam, or upcoming compliance questionnaires) to wpcarepoint@gmail.com or book a short consultation slot.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related Protection & Care',
    title: 'Keep protected websites fast, updated, and resilient',
    items: [
      {
        eyebrow: 'Ongoing Support',
        title: 'WordPress Maintenance & Support',
        description:
          'Routine staging-tested updates, off-site backups, and responsive UK support plans.',
        ctaLabel: 'Compare WordPress Care Plans',
        targetType: 'route',
        href: '/services/website-care-support/',
      },
      {
        eyebrow: 'Performance',
        title: 'Website Speed Optimisation',
        description:
          'Diagnose Core Web Vitals bottlenecks, database bloat, and heavy third-party scripts.',
        ctaLabel: 'Review speed diagnostics',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'Architecture',
        title: 'Custom Web Solutions & Integrations',
        description:
          'Replace brittle plugin stacks with lean, audited custom modules and server-side APIs.',
        ctaLabel: 'Explore custom web engineering',
        targetType: 'route',
        href: '/services/custom-web-solutions-integrations/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Protect Your Website',
    headline: 'Concerned about WordPress vulnerabilities, access hygiene, or recovery readiness?',
    description:
      'Book a focused security review or email wpcarepoint@gmail.com with your URL for calm, written next steps.',
    mailtoSubject: 'Cybersecurity & Website Protection Enquiry',
    primaryButtonLabel: 'Request Security Review',
  },
};
