import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const ECOMMERCE_DEVELOPMENT_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'ecommerce-development',
  routePath: '/services/ecommerce-development/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/ecommerce-development/',
  metaTitle: 'WooCommerce Development Agency UK',
  metaDescription:
    'Dependable WooCommerce and custom eCommerce stores for UK retail. GBP pricing, UK VAT logic, Stripe SCA checkout and HPOS speed. Start your brief.',
  serviceSchemaName: 'eCommerce & WooCommerce Development',
  breadcrumbLabel: 'eCommerce & WooCommerce Development',
  hero: {
    eyebrow: '02 · eCommerce & WooCommerce Development',
    headline: 'UK online stores built for fast checkouts, VAT clarity, and scale.',
    description:
      'WooCommerce and custom storefronts built around GBP (£), UK VAT logic, Stripe 3D Secure checkouts, and clean stock control.',
    primaryCtaLabel: 'Book a Store Consultation',
    secondaryCtaLabel: 'Explore eCommerce Architecture',
    secondaryCtaTargetId: 'service-intro',
    imageUrl: '/src/assets/images/ecommerce_checkout_studio_1795994146946.jpg',
    imageAlt:
      'Laptop and tablet displaying a clean UK WooCommerce retail store and GBP checkout basket screen',
    imageCaption: 'WooCommerce HPOS & bespoke retail builds · Engineered for UK commerce',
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
      'We build lean WooCommerce stores using custom theme templates and High-Performance Order Storage (HPOS)—plus custom storefronts when trade rules require it.',
      'From GBP VAT rules and postage zones to optional Stripe, Xero, or HubSpot integrations, every store is scoped cleanly around your actual fulfilment workflow.',
    ],
    asideEyebrow: 'Built for UK Retail Operations',
    asideTitle: 'Practical fundamentals in every store build',
    asidePoints: [
      {
        title: 'Clean Catalogue & Order Data',
        detail:
          'Thoughtful SKU structure and WooCommerce HPOS indexing keep order management snappy.',
      },
      {
        title: 'Frictionless Mobile Purchasing',
        detail:
          'Streamlined basket drawers, express wallets, and clean UK address fields.',
      },
      {
        title: 'Scoped Integrations Only',
        detail:
          'Accounting, CRM, and courier links scoped explicitly—no heavy plugin bloat.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'ecommerce-platforms',
    eyebrow: 'Storefront Capabilities & Catalogue Structure',
    title: 'Flexible eCommerce engineering across WooCommerce and bespoke retail platforms.',
    description:
      'Whether upgrading an established WooCommerce shop or scoping custom online store logic, we design every layer around operational clarity.',
    items: [
      {
        index: '01.',
        title: 'WooCommerce Store Development',
        subtitle: 'HPOS · Custom Block Themes · B2C & B2B',
        summary:
          'Lightweight WooCommerce builds free from sluggish commercial page builders—retaining WordPress dashboard familiarity while keeping cart and checkout scripts lean.',
        points: [
          'WooCommerce High-Performance Order Storage (HPOS) readiness',
          'Clean custom product, archive, and basket templates',
          'Strict cache exclusion rules protecting dynamic baskets and accounts',
        ],
      },
      {
        index: '02.',
        title: 'Custom Online Store Functionality',
        subtitle: 'React / Next.js · Trade Pricing · Bespoke Rules',
        summary:
          'Custom store builds and tailored retail modules when standard off-the-shelf shop settings cannot support trade tiers, configurable products, or bespoke quoting.',
        points: [
          'Trade-account pricing tiers, minimum order rules, and VAT-exempt workflows',
          'Product configurators, bundled kits, and sample-order options',
          'Custom headless React / Next.js storefronts backed by clean commerce APIs',
        ],
      },
      {
        index: '03.',
        title: 'Product, Category & Catalogue Management',
        subtitle: 'Taxonomy · Faceted Filtering · CSV / API Sync',
        summary:
          'Structured store navigation helping UK customers filter sizes, materials, compatibility, or attributes rapidly without generating duplicate SEO URL clutter.',
        points: [
          'Logical category/attribute architecture and canonical filter handling',
          'Clean variable-product data structures with Product & Offer Schema.org',
          'Reliable import pipelines for large or multi-supplier SKUs',
        ],
      },
      {
        index: '04.',
        title: 'Responsive Shopping Experience',
        subtitle: 'Mobile UX · Core Web Vitals · WCAG 2.2 AA',
        summary:
          'Every product card, image gallery, variant selector, and basket control is verified across desktop, tablet, and narrow UK mobile devices down to 320px.',
        points: [
          'Fast WebP product photography with reserved image proportions (zero CLS)',
          'Keyboard-navigable variant selectors and generous mobile tap targets',
          'Clear delivery expectations, subtotal clarity, and accessible error prompts',
        ],
      },
    ],
  },
  technicalSection: {
    id: 'ecommerce-pillars',
    eyebrow: 'Checkout, Fulfilment & Store Automation',
    title: 'Four core commercial pillars engineered for reliability at checkout.',
    description:
      'Every payment gateway, tax rule, courier setting, and optional business sync is verified end-to-end on staging before going live.',
    pillars: [
      {
        id: 'checkout-payments',
        index: '01.',
        eyebrow: 'Checkout & Payment Integrations',
        title: 'GBP (£) checkouts engineered around UK buyer trust and SCA security',
        summary:
          'We design clean, distraction-reduced checkout sequences built for UK postcodes, VAT invoices, and reliable payment processing.',
        bullets: [
          'Stripe payment integration supporting Strong Customer Authentication (3D Secure)',
          'Express wallet support such as Apple Pay and Google Pay where enabled cleanly',
          'UK VAT inclusive/exclusive display logic and crisp automated order confirmation emails',
          'Tested webhook handling preventing duplicate orders or lost confirmation states',
        ],
        calloutLabel: 'Checkout Hygiene',
        calloutText: 'Every payment step is test-driven in sandbox mode before live keys are connected.',
      },
      {
        id: 'shipping-orders',
        index: '02.',
        eyebrow: 'Shipping, Delivery & Order Management',
        title: 'Accurate UK postage zones, carrier rules, and clean order workflows',
        summary:
          'Unexpected shipping rules drive basket abandonment. We configure clear postcode zoning, weight/band shipping logic, and practical back-office order statuses.',
        bullets: [
          'Flat-rate, weight-tiered, spend-threshold free delivery, and local collection options',
          'UK mainland, Highlands & Islands, and Northern Ireland zone rules where required',
          'Scoped dispatch integrations with providers such as Royal Mail or DPD when required',
          'Clean order notes, packing workflow clarity, and automated customer dispatch updates',
        ],
        calloutLabel: 'Delivery Clarity',
        calloutText: 'Courier rules and regional exclusions are mapped upfront with your fulfilment team.',
      },
      {
        id: 'store-integrations',
        index: '03.',
        eyebrow: 'eCommerce Integrations & Automation',
        title: 'Scoped connectivity with accounting, CRM, and operational systems',
        summary:
          'Where operationally beneficial, we scope targeted integrations linking online orders cleanly with finance and CRM systems—without over-complicating smaller stores.',
        bullets: [
          'Optional Xero accounting reconciliation scoped accurately around UK VAT coding',
          'Optional HubSpot CRM contact and order lifecycle syncs where customer follow-up helps',
          'Server-side webhook validation ensuring private API keys stay off frontend templates',
          'Clear error notifications rather than silent sync failures during busy sales periods',
        ],
        calloutLabel: 'Scoped Per Project',
        calloutText:
          'Integrations such as Xero, HubSpot, or courier APIs are scoped specifically to your store needs—never forced as unnecessary add-ons.',
      },
      {
        id: 'store-stewardship',
        index: '04.',
        eyebrow: 'Performance, Security & Migration Care',
        title: 'Keeping transactional stores fast, safe, and protected during upgrades',
        summary:
          'An active store cannot afford broken plugins or database lockups. We structure clean maintenance safeguards and careful URL preservation during store rebuilds.',
        bullets: [
          'Staging-first WooCommerce and gateway regression testing before live plugin updates',
          '301 URL preservation protecting existing product and category rankings during migrations',
          'Compressed catalogue media and lean frontend scripts preserving fast page loads',
          'Optional transition to WPCarePoint Elite Care or dedicated WordPress Speed tuning',
        ],
        calloutLabel: 'Live Store Protection',
        calloutText: 'Orders and customer records remain isolated cleanly with zero blind live edits.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'eCommerce Development Process',
    title: 'Four structured stages from commercial scoping to test-verified store launch.',
    description:
      'Every product catalogue, tax rule, shipping band, and sandbox payment flow is tested on staging prior to public release.',
    steps: [
      {
        step: '01.',
        title: 'Commercial & Catalogue Discovery',
        summary:
          'We review SKU count, product variations, UK VAT rules, postage bands, and any required accounting or CRM integrations before drafting technical scope.',
        deliverable: 'Written store architecture & integration scope',
      },
      {
        step: '02.',
        title: 'UX Storefront & Checkout Design',
        summary:
          'Category navigation, product pages, filters, and streamlined mobile basket/checkout steps are structured around clarity and effortless conversion.',
        deliverable: 'Storefront UI & checkout flow blueprint',
      },
      {
        step: '03.',
        title: 'Staging Build & Sandbox Gateway Testing',
        summary:
          'We engineer the storefront on staging, migrate or structure catalogues, configure shipping zones, and run sandbox Stripe 3D Secure transaction checks.',
        deliverable: 'Interactive staging shop with sandbox tests',
      },
      {
        step: '04.',
        title: 'Security QA, Launch & Team Handover',
        summary:
          'We verify SSL, 301 redirects, transactional emails, and Core Web Vitals before coordinated launch, editor training, and ongoing care handover.',
        deliverable: 'Live UK online store & operations guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-ecommerce',
    eyebrow: 'Why Choose WPCarePoint for eCommerce',
    title: 'Engineering precision designed specifically around UK retail realities.',
    description:
      'We treat checkout speed, tax accuracy, and maintainability as core business infrastructure rather than afterthoughts.',
    items: [
      {
        index: '01.',
        title: 'Built Without Heavy Builder Bloat',
        summary:
          'Replacing bulky retail page-builder stacks with lean custom WooCommerce code keeps mobile category browsing and basket updates crisp.',
        standard: 'Clean Storefront Code',
      },
      {
        index: '02.',
        title: 'UK Commercial Literacy',
        summary:
          'GBP currency handling, UK VAT rules, British postcode addressing, and SCA card authentication are engineered properly from day one.',
        standard: 'UK VAT · GBP (£) · 3D Secure',
      },
      {
        index: '03.',
        title: 'Honest Integration Scoping',
        summary:
          'Only the accounting, CRM, or shipping connections your operation genuinely uses are integrated—saving ongoing plugin licensing and complexity.',
        standard: 'Tailored Per Project Scope',
      },
      {
        index: '04.',
        title: 'Full Store & Customer Data Ownership',
        summary:
          'No SaaS platform lock-in or revenue-share penalties: your store codebase, database, and domain remain 100% under your business ownership.',
        standard: '100% Business Ownership',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'eCommerce Development FAQ',
    title: 'Clear answers for UK retailers planning a WooCommerce or custom store.',
    description:
      'Practical detail on platform fit, payments, integrations, speed, and ongoing maintenance.',
    faqs: [
      {
        id: 'ec-faq-1',
        question: 'Should we choose WooCommerce or a custom eCommerce build?',
        answer:
          'WooCommerce is an ideal fit when you want deep WordPress editorial flexibility alongside full ownership of your store, GBP/VAT logic, and catalogue data without per-transaction platform fees. A custom React / Next.js or bespoke storefront makes sense when you have highly specialised configurators, headless systems, or non-standard trade ordering workflows.',
      },
      {
        id: 'ec-faq-2',
        question: 'Are integrations like Xero, HubSpot, Stripe, or courier APIs included in every build?',
        answer:
          'No—each store is scoped around what your team genuinely needs. Core GBP checkout and Stripe integration are common foundations, while accounting links (such as Xero), CRM syncs (such as HubSpot), or specific shipping integrations (such as Royal Mail or DPD workflows) are scoped cleanly based on your operational brief.',
      },
      {
        id: 'ec-faq-3',
        question: 'Can you migrate our products, customers, and URLs from an older store without losing SEO?',
        answer:
          'Yes. We map existing product and category slugs, preserve ranking URLs wherever possible, configure clean single-hop 301 redirects for any changed routes, and migrate structured product data safely on staging before DNS cut-over.',
      },
      {
        id: 'ec-faq-4',
        question: 'How do you keep WooCommerce sites fast as our catalogue and order history grow?',
        answer:
          'We avoid heavy visual page builders, use lean custom templates, configure WooCommerce High-Performance Order Storage (HPOS), compress catalogue photography to WebP, and separate static browse caching cleanly from dynamic basket/checkout endpoints.',
      },
      {
        id: 'ec-faq-5',
        question: 'How is an eCommerce website priced and scoped?',
        answer:
          'Store complexity depends on SKU structure, bespoke shipping/tax rules, trade accounts, data migration, and external integrations. Send your requirements or current store URL to contact@wpcarepoint.co.uk and we will prepare a clear written proposal.',
      },
      {
        id: 'ec-faq-6',
        question: 'Do you support stores after launch with updates and checkout testing?',
        answer:
          'Yes. Our Website Care & Technical Support service (especially our Elite Care scope) includes staging-tested plugin updates, high-frequency backups, and checkout/payment regression checks before changes touch your live store.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Related eCommerce Capabilities',
    title: 'Support performance, stability, and search visibility for your store',
    items: [
      {
        eyebrow: 'Store Performance',
        title: 'WordPress Speed Optimisation',
        description:
          'Diagnostic Core Web Vitals tuning, cart-safe caching rules, and WooCommerce database hygiene for faster mobile checkouts.',
        ctaLabel: 'Explore Speed Optimisation',
        targetType: 'route',
        href: '/wordpress-speed-optimisation/',
      },
      {
        eyebrow: 'Store Protection',
        title: 'Website Care & Technical Support',
        description:
          'Staging-tested updates, database snapshots, and regression testing designed to keep transactional checkouts dependable.',
        ctaLabel: 'Explore Website Care',
        targetType: 'route',
        href: '/services/website-care-support/',
      },
      {
        eyebrow: 'Workflow Efficiency',
        title: 'AI & Business Automation',
        description:
          'Connect enquiries, order milestones, CRM updates, and operational notifications cleanly with human oversight.',
        ctaLabel: 'Explore Business Automation',
        targetType: 'route',
        href: '/services/ai-business-automation/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Online Store',
    headline: 'Planning a new WooCommerce store or upgrading an underperforming shop?',
    description:
      'Email your current store URL (if applicable), catalogue overview, shipping model, and target integrations to contact@wpcarepoint.co.uk for clear written scoping.',
    mailtoSubject: 'eCommerce & WooCommerce Store Scope Enquiry',
    primaryButtonLabel: 'Send eCommerce Enquiry',
  },
};
