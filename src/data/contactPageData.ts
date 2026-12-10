import { BRAND_INFO, type FaqEntry } from './homepageData';

export interface ContactEnquiryGuide {
  index: string;
  title: string;
  description: string;
  mailtoSubject: string;
  suggestedPoints: string[];
}

export interface ContactExpectationStep {
  step: string;
  title: string;
  summary: string;
}

export const CONTACT_PAGE_DATA = {
  routePath: '/contact/',
  canonicalUrl: 'https://wpcarepoint.co.uk/contact/',
  metaTitle: 'Contact WPCarePoint — UK WordPress Enquiries',
  metaDescription:
    'Start a UK WordPress, WooCommerce or care plan enquiry at contact@wpcarepoint.co.uk. Direct written scoping from Surrey RH1 4HW. Get in touch.',
  eyebrow: 'Contact WPCarePoint · United Kingdom',
  headline: 'Direct scoping by email—with zero sales queues.',
  description:
    'Commissioning a WordPress or Next.js build, tuning WooCommerce speed, or booking Care or a Quick Fix? Write directly to engineering.',
  imageUrl: '/src/assets/images/hero_wp_studio_1795994143557.jpg',
  imageAlt:
    'WPCarePoint Surrey workspace showing agency web UI design and clean code editor side by side',
  imageCaption:
    'Nutfield, Surrey (RH1 4HW) · Remote UK delivery for Surrey, Redhill, Gatwick, Crawley & London',
  standards: [
    { label: 'Official Email', value: BRAND_INFO.email },
    { label: 'Contact Channel', value: 'Email Enquiries Only' },
    { label: 'UK Location', value: 'Nutfield, Surrey RH1 4HW' },
    { label: 'Commercial Practice', value: 'Written Scope Before Build' },
  ],
  enquiryGuides: [
    {
      index: '01.',
      title: 'Website Design, WooCommerce & Speed Optimisation',
      description:
        'Share your existing URL, platform goals, and required integrations.',
      mailtoSubject: 'Website / WooCommerce / Speed Project Enquiry',
      suggestedPoints: [
        'Existing website URL or staging link',
        'WordPress / WooCommerce vs React / Next.js goals',
        'Required integrations (Stripe, Xero, HubSpot, shipping)',
      ],
    },
    {
      index: '02.',
      title: 'Website Care Plans & One-Off WordPress Fixes',
      description:
        'Request Care Plan scoping or describe an urgent WordPress error or security concern.',
      mailtoSubject: 'Website Care / WordPress Quick Fix Enquiry',
      suggestedPoints: [
        'Website URL and current UK host (e.g. 20i, Krystal)',
        'Ongoing monthly care vs one-off Quick Fix',
        'Specific error symptoms or plugin issues noticed',
      ],
    },
    {
      index: '03.',
      title: 'AI Workflows, Technical SEO & AI Search Optimisation',
      description:
        'Share workflow bottlenecks, CRM targets, or search audit priorities.',
      mailtoSubject: 'AI Automation / SEO & AI Search Enquiry',
      suggestedPoints: [
        'Primary tools or CRM systems involved',
        'Manual process or crawl issue to address',
        'UK GDPR and human-approval boundaries',
      ],
    },
  ] as ContactEnquiryGuide[],
  emailBriefTemplate: `Hello WPCarePoint team,

Website URL (if applicable): 
Service Area (Build / WooCommerce / Speed / Care / Automation / SEO): 
Summary of Goals or Issue: 
Key Integrations or Hosting Context: 
Target Timeframe: 

Best regards,
`,
  processSteps: [
    {
      step: '01.',
      title: 'Send Your Brief by Email',
      summary:
        'Email contact@wpcarepoint.co.uk with your URL, objectives, or technical fault.',
    },
    {
      step: '02.',
      title: 'Direct Engineering Review',
      summary:
        'We inspect live site structure, hosting setup, plugins, and commercial goals.',
    },
    {
      step: '03.',
      title: 'Written Scope & Next Steps',
      summary:
        'Receive clear written technical options, deliverables, and next-stage milestones.',
    },
  ] as ContactExpectationStep[],
  faqs: [
    {
      id: 'contact-faq-1',
      question: 'Why does WPCarePoint communicate by email instead of telephone?',
      answer:
        'URL audits, error logs, and written scopes require precision. Email at contact@wpcarepoint.co.uk keeps technical requirements clear on record.',
    },
    {
      id: 'contact-faq-2',
      question: 'Why is there no embedded web form on this page?',
      answer:
        'We use direct mailto correspondence rather than web forms so enquiries reach our inbox directly with zero lost submissions.',
    },
    {
      id: 'contact-faq-3',
      question: 'Do you scope fixed pricing for Care Plans or builds over email?',
      answer:
        'Yes. Written pricing follows inspection of your platform size, WooCommerce complexity, and support needs.',
    },
    {
      id: 'contact-faq-4',
      question: 'Which UK regions do you support?',
      answer:
        'Based in Nutfield, Surrey (RH1 4HW)—adjacent to Redhill and close to Gatwick and Crawley—we work remotely with organisations across Surrey, London, Manchester, Birmingham, Edinburgh, and the wider UK.',
    },
  ] as FaqEntry[],
  relatedLinks: [
    {
      eyebrow: 'Core Web Builds',
      title: 'Website Design & Development',
      description:
        'Custom WordPress blocks and React / Next.js platforms built for full ownership.',
      ctaLabel: 'Explore Web Development',
      href: '/services/website-development/',
    },
    {
      eyebrow: 'Ongoing Support',
      title: 'Website Care & Technical Support',
      description:
        'Staging updates, encrypted off-site backups, Care Plans, and Quick Fixes.',
      ctaLabel: 'Explore Website Care',
      href: '/services/website-care-support/',
    },
    {
      eyebrow: 'Core Web Vitals',
      title: 'WordPress Speed Optimisation',
      description:
        'Targeted fixes for images, caching, scripts, databases, and UK hosting.',
      ctaLabel: 'Explore Speed Optimisation',
      href: '/wordpress-speed-optimisation/',
    },
  ],
};
