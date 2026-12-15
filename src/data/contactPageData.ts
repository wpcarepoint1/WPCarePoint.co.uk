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
    'Scope a WordPress or Next.js build, WooCommerce tuning, or Care & Quick Fixes straight with engineering.',
  imageUrl: '/src/assets/images/hero_wp_studio_1795994143557.jpg',
  imageAlt:
    'WPCarePoint Surrey workspace showing agency web UI design and clean code editor side by side',
  imageCaption:
    'Nutfield, Surrey (RH1 4HW) · Serving Redhill, Gatwick, Crawley, London & UK',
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
      description: 'Send your URL, platform goals, and target integrations.',
      mailtoSubject: 'Website / WooCommerce / Speed Project Enquiry',
      suggestedPoints: [
        'Current website URL or staging link',
        'WordPress / WooCommerce vs React / Next.js goals',
        'Required integrations (Stripe, Xero, HubSpot, couriers)',
      ],
    },
    {
      index: '02.',
      title: 'Website Care Plans & One-Off WordPress Fixes',
      description: 'Request Care Plan pricing or report an urgent WordPress fault.',
      mailtoSubject: 'Website Care / WordPress Quick Fix Enquiry',
      suggestedPoints: [
        'Website URL and UK host (e.g. 20i, Krystal)',
        'Monthly Care Plan vs standalone Quick Fix',
        'Error messages or plugin conflicts noticed',
      ],
    },
    {
      index: '03.',
      title: 'AI Workflows, Technical SEO & AI Search Optimisation',
      description: 'Share manual bottlenecks, CRM tools, or search indexing goals.',
      mailtoSubject: 'AI Automation / SEO & AI Search Enquiry',
      suggestedPoints: [
        'Software or CRM platforms involved',
        'Manual task or Search Console issue to fix',
        'UK GDPR and human sign-off limits',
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
      summary: 'Write to contact@wpcarepoint.co.uk with your URL and priorities.',
    },
    {
      step: '02.',
      title: 'Direct Engineering Review',
      summary: 'We check your live setup, hosting, plugins, and commercial brief.',
    },
    {
      step: '03.',
      title: 'Written Scope & Next Steps',
      summary: 'Receive written technical options, deliverables, and clear pricing.',
    },
  ] as ContactExpectationStep[],
  faqs: [
    {
      id: 'contact-faq-1',
      question: 'Why does WPCarePoint communicate by email instead of telephone?',
      answer:
        'URL checks, error logs, and written scopes require precision. Email at contact@wpcarepoint.co.uk keeps every technical requirement documented.',
    },
    {
      id: 'contact-faq-2',
      question: 'Why is there no embedded web form on this page?',
      answer:
        'Direct mailto email ensures enquiries land straight in our inbox without broken form scripts or lost submissions.',
    },
    {
      id: 'contact-faq-3',
      question: 'Do you scope fixed pricing for Care Plans or builds over email?',
      answer:
        'Yes. Written quotes follow a brief review of your site size, WooCommerce complexity, and support needs.',
    },
    {
      id: 'contact-faq-4',
      question: 'Which UK regions do you support?',
      answer:
        'From Nutfield, Surrey (RH1 4HW)—beside Redhill, Gatwick, and Crawley—we work remotely with UK businesses across London, Manchester, Birmingham, and Edinburgh.',
    },
  ] as FaqEntry[],
  relatedLinks: [
    {
      eyebrow: 'Core Web Builds',
      title: 'Website Design & Development',
      description: 'Lean WordPress blocks and React/Next.js builds with 100% ownership.',
      ctaLabel: 'Explore Web Development',
      href: '/services/website-development/',
    },
    {
      eyebrow: 'Ongoing Support',
      title: 'Website Care & Technical Support',
      description: 'Staging updates, off-site backups, Care Plans, and Quick Fixes.',
      ctaLabel: 'Explore Website Care',
      href: '/services/website-care-support/',
    },
    {
      eyebrow: 'Core Web Vitals',
      title: 'WordPress Speed Optimisation',
      description: 'Staging-safe fixes for media, scripts, database bloat, and TTFB.',
      ctaLabel: 'Explore Speed Optimisation',
      href: '/wordpress-speed-optimisation/',
    },
  ],
};
