import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const ECOMMERCE_DEVELOPMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ecommerce-development',
  routePath: '/services/ecommerce-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ecommerce-development/',
  metaTitle: 'WooCommerce & eCommerce Development UK | WPCarePoint',
  metaDescription:
    'Custom WooCommerce and online stores for UK retailers. GBP pricing, UK VAT logic, Stripe SCA checkout and HPOS speed tuning. Start your store brief.',
  serviceSchemaName: 'eCommerce & WooCommerce Development',
  breadcrumbLabel: 'eCommerce & WooCommerce Development',
  hero: {
    eyebrow: '02 · eCommerce & WooCommerce Development',
    headline: 'WooCommerce & UK online stores built for fast checkout and VAT clarity.',
    description:
      'Custom WooCommerce HPOS and headless storefronts engineered for GBP (£), UK VAT rules, and Stripe 3D Secure payments.',
    primaryCtaLabel: 'Book a Store Consultation',
    secondaryCtaLabel: 'Explore eCommerce Architecture',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
    imageAlt:
      'Laptop and tablet displaying a clean UK WooCommerce retail store and GBP checkout basket screen',
    imageCaption: 'WooCommerce HPOS & UK retail architecture',
    standards: [
      { label: 'Core Stack', value: 'WooCommerce HPOS · Next.js' },
      { label: 'UK Tax & Currency', value: 'GBP (£) & UK VAT Ready' },
      { label: 'Payment Discipline', value: 'Stripe SCA · Apple / Google Pay' },
      { label: 'Performance Focus', value: 'Fast Mobile Catalogue & Cart' },
    ],
  },
  jumpLinks: [
    { label: 'Introduction', targetId: 'service-intro' },
    { label: 'Store Platforms', targetId: 'ecommerce-platforms' },
    { label: 'Checkout & Integrations', targetId: 'ecommerce-pillars' },
    { label: 'Process', targetId: 'delivery-process' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  introSection: {
    id: 'service-intro',
    eyebrow: 'Introduction to eCommerce Development',
    title: 'Online stores engineered for mobile buyers and dependable fulfilment.',
    paragraphs: [
      'We build lean WooCommerce HPOS stores without page builders—plus custom React/Next.js storefronts for specialised trade rules.',
      'GBP VAT logic, UK courier zones, and optional Stripe, Xero, or HubSpot links are scoped cleanly around your actual fulfilment.',
    ],
    asideEyebrow: 'Built for UK Retail Operations',
    asideTitle: 'Practical fundamentals in every store build',
    asidePoints: [
      {
        title: 'Clean Catalogue & Order Data',
        detail: 'Structured SKUs and WooCommerce HPOS keep admin orders fast.',
      },
      {
        title: 'Frictionless Mobile Purchasing',
        detail: 'Streamlined baskets, express wallets, and clean UK postcode fields.',
      },
      {
        title: 'Scoped Integrations Only',
        detail: 'Finance, CRM, and courier links built strictly to brief.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'ecommerce-platforms',
    eyebrow: 'Storefront Capabilities & Catalogue Structure',
    title: 'Flexible eCommerce engineering across WooCommerce and bespoke retail platforms.',
    description: 'Every layer structured around mobile speed, tax accuracy, and daily store admin.',
    items: [
      {
        index: '01.',
        title: 'WooCommerce Store Development',
        subtitle: 'HPOS · Custom Block Themes · B2C & B2B',
        summary:
          'Lightweight WooCommerce builds free from sluggish page builders, keeping carts and checkouts crisp.',
        points: [
          'WooCommerce High-Performance Order Storage (HPOS) enabled',
          'Custom product, archive, and basket templates',
          'Strict cache exclusions protecting live carts and accounts',
        ],
      },
      {
        index: '02.',
        title: 'Custom Online Store Functionality',
        subtitle: 'React / Next.js · Trade Pricing · Bespoke Rules',
        summary:
          'Tailored commerce builds when standard settings cannot handle trade tiers or bespoke quoting.',
        points: [
          'B2B trade pricing tiers, minimum orders, and VAT-exempt logic',
          'Product configurators, bundled kits, and sample orders',
          'Headless React / Next.js storefronts via clean APIs',
        ],
      },
      {
        index: '03.',
        title: 'Product, Category & Catalogue Management',
        subtitle: 'Taxonomy · Faceted Filtering · CSV / API Sync',
        summary:
          'Structured navigation letting UK buyers filter attributes fast without duplicate SEO URL clutter.',
        points: [
          'Canonical attribute filtering avoiding index bloat',
          'Variable products with Product & Offer Schema.org JSON-LD',
          'Clean SKU import pipelines for multi-supplier catalogues',
        ],
      },
      {
        index: '04.',
        title: 'Responsive Shopping Experience',
        subtitle: 'Mobile UX · Core Web Vitals · WCAG 2.2 AA',
        summary:
          'Product galleries, variant selectors, and checkouts verified across 320px UK smartphones and desktops.',
        points: [
          'WebP imagery with explicit dimensions preventing CLS jumps',
          'Keyboard-accessible selectors and 44px mobile touch targets',
          'Clear delivery costs, GBP VAT subtotals, and inline validation',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'ecommerce-pillars',
    eyebrow: 'Checkout, Fulfilment & Store Automation',
    title: 'Four core commercial pillars engineered for reliability at checkout.',
    description: 'Payment gateways, tax rules, shipping zones, and webhooks verified in sandbox first.',
    pillars: [
      {
        id: 'checkout-payments',
        index: '01.',
        eyebrow: 'Checkout & Payment Integrations',
        title: 'GBP (£) checkouts engineered around UK buyer trust and SCA security',
        summary:
          'Distraction-free checkouts tailored for UK postcodes, VAT invoices, and card security.',
        bullets: [
          'Stripe UK payments with Strong Customer Authentication (3D Secure)',
          'Apple Pay and Google Pay express wallet support',
          'UK VAT inclusive/exclusive logic and clean email receipts',
          'Verified webhook handling preventing duplicate orders',
        ],
        calloutLabel: 'Checkout Hygiene',
        calloutText: 'Full sandbox payment testing before connecting live keys.',
      },
      {
        id: 'shipping-orders',
        index: '02.',
        eyebrow: 'Shipping, Delivery & Order Management',
        title: 'Accurate UK postage zones, carrier rules, and clean order workflows',
        summary:
          'Transparent UK postcode zoning and weight rules reduce checkout drop-offs.',
        bullets: [
          'Flat-rate, weight bands, free-delivery thresholds, and click-and-collect',
          'UK mainland, Highlands & Islands, and NI shipping rules',
          'Scoped Royal Mail or DPD dispatch connections where required',
          'Clear packing notes and automated dispatch emails',
        ],
        calloutLabel: 'Delivery Clarity',
        calloutText: 'Courier rules and regional exclusions mapped upfront.',
      },
      {
        id: 'store-integrations',
        index: '03.',
        eyebrow: 'eCommerce Integrations & Automation',
        title: 'Scoped connectivity with accounting, CRM, and operational systems',
        summary:
          'Targeted syncs connecting orders with finance or CRM tools—without over-complicating small shops.',
        bullets: [
          'Optional Xero invoice sync scoped around UK VAT codes',
          'Optional HubSpot CRM contact and order lifecycle triggers',
          'Server-side webhook validation isolating private keys',
          'Immediate failure alerts instead of silent sync drops',
        ],
        calloutLabel: 'Scoped Per Project',
        calloutText: 'Xero, HubSpot, or courier APIs added only where useful.',
      },
      {
        id: 'store-stewardship',
        index: '04.',
        eyebrow: 'Performance, Security & Migration Care',
        title: 'Keeping transactional stores fast, safe, and protected during upgrades',
        summary:
          'Active shops need staging regression checks and 301 preservation during upgrades or rebuilds.',
        bullets: [
          'Staging-first WooCommerce and gateway regression tests',
          'Single-hop 301 redirects protecting product and category rankings',
          'Compressed WebP media and lean scripts for fast mobile loads',
          'Optional Elite Care Plan or WordPress Speed tuning',
        ],
        calloutLabel: 'Live Store Protection',
        calloutText: 'Zero blind live edits on active revenue stores.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'eCommerce Development Process',
    title: 'Four structured stages from scoping to sandbox-tested launch.',
    description: 'Catalogues, UK VAT, shipping bands, and payments verified on staging before release.',
    steps: [
      {
        step: '01.',
        title: 'Commercial & Catalogue Discovery',
        summary: 'Confirm SKU count, variations, UK VAT rules, postage bands, and required APIs.',
        deliverable: 'Written store & integration scope',
      },
      {
        step: '02.',
        title: 'UX Storefront & Checkout Design',
        summary: 'Structure categories, product templates, filters, and streamlined mobile checkouts.',
        deliverable: 'Storefront UI & checkout flow',
      },
      {
        step: '03.',
        title: 'Staging Build & Sandbox Gateway Testing',
        summary: 'Migrate products on staging, set shipping zones, and run sandbox Stripe 3D Secure tests.',
        deliverable: 'Sandbox-tested staging shop',
      },
      {
        step: '04.',
        title: 'Security QA, Launch & Team Handover',
        summary: 'Verify SSL, 301 redirects, order emails, and Core Web Vitals prior to launch and training.',
        deliverable: 'Live UK shop & team guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-ecommerce',
    eyebrow: 'Why Choose WPCarePoint for eCommerce',
    title: 'Engineering precision designed around UK retail realities.',
    description: 'Checkout speed, tax accuracy, and long-term maintainability built in.',
    items: [
      {
        index: '01.',
        title: 'Built Without Heavy Builder Bloat',
        summary: 'Custom WooCommerce templates keep mobile browsing and cart updates fast.',
        standard: 'Clean Storefront Code',
      },
      {
        index: '02.',
        title: 'UK Commercial Literacy',
        summary: 'GBP (£), UK VAT, postcode validation, and Stripe 3D Secure engineered properly.',
        standard: 'UK VAT · GBP (£) · SCA',
      },
      {
        index: '03.',
        title: 'Honest Integration Scoping',
        summary: 'Only the accounting, CRM, or courier links your store uses—saving licence bloat.',
        standard: 'Tailored Per Project Scope',
      },
      {
        index: '04.',
        title: 'Full Store & Customer Data Ownership',
        summary: 'Zero SaaS lock-in or transaction fees: store code, DB, and domain stay 100% yours.',
        standard: '100% Business Ownership',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'eCommerce Development FAQ',
    title: 'Clear answers for UK retailers planning a WooCommerce or custom store.',
    description: 'Practical facts on platforms, integrations, migrations, speed, and support.',
    faqs: [
      {
        id: 'ec-faq-1',
        question: 'Should we choose WooCommerce or a custom eCommerce build?',
        answer:
          'WooCommerce fits best for editorial control, GBP/VAT rules, and full ownership without per-sale SaaS fees. Choose custom React/Next.js for bespoke configurators or complex trade portals.',
      },
      {
        id: 'ec-faq-2',
        question: 'Are integrations like Xero, HubSpot, Stripe, or courier APIs included in every build?',
        answer:
          'No. Stripe GBP checkout is standard for most shops, while Xero, HubSpot, Royal Mail, or DPD links are scoped individually around your operations.',
      },
      {
        id: 'ec-faq-3',
        question: 'Can you migrate our products, customers, and URLs from an older store without losing SEO?',
        answer:
          'Yes. We preserve matching product and category slugs, map single-hop 301 redirects for changed URLs, and validate migrated data on staging before cut-over.',
      },
      {
        id: 'ec-faq-4',
        question: 'How do you keep WooCommerce sites fast as our catalogue and order history grow?',
        answer:
          'We eliminate visual page builders, enable WooCommerce HPOS, serve WebP catalogue images, and exclude dynamic cart/checkout endpoints from static page caching.',
      },
      {
        id: 'ec-faq-5',
        question: 'How is an eCommerce website priced and scoped?',
        answer:
          'Pricing depends on SKU count, shipping/VAT rules, trade tiers, migrations, and APIs. Email your brief or store URL to wpcarepoint@gmail.com for a written quote.',
      },
      {
        id: 'ec-faq-6',
        question: 'Do you support stores after launch with updates and checkout testing?',
        answer:
          'Yes. Our Website Care plans (including Elite Care) cover staging-tested updates, frequent database backups, and checkout regression checks.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related eCommerce Capabilities & Guides',
    title: 'Support checkout speed, brand clarity, and UK VAT compliance',
    items: [
      {
        eyebrow: 'Store Performance',
        title: 'WordPress Speed Optimisation',
        description:
          'Core Web Vitals tuning, cart-safe caching rules, and WooCommerce database cleanup.',
        ctaLabel: 'Optimise WooCommerce checkout speed',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'Retail UI Identity',
        title: 'Branding & Brand Identity',
        description:
          'Accessible colour tokens, clear typography, and cohesive product-to-checkout UI.',
        ctaLabel: 'Explore retail UI & brand tokens',
        targetType: 'route',
        href: '/services/branding-brand-identity/',
      },
      {
        eyebrow: 'UK Technical Guide',
        title: 'WooCommerce Checkout: UK VAT & Stripe SCA',
        description:
          'Practical checklist covering UK VAT rules, postcode fields, and Stripe 3D Secure.',
        ctaLabel: 'Read UK VAT & Stripe SCA guide',
        targetType: 'route',
        href: '/blog/woocommerce-checkout-uk-vat-stripe-sca/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Online Store',
    headline: 'Planning a new WooCommerce store or upgrading an underperforming shop?',
    description:
      'Email your URL, SKU overview, postage rules, and integrations to wpcarepoint@gmail.com for written scoping.',
    mailtoSubject: 'eCommerce & WooCommerce Store Scope Enquiry',
    primaryButtonLabel: 'Send eCommerce Enquiry',
  },
};
