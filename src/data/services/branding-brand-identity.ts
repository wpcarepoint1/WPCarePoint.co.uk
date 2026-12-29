import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const BRANDING_IDENTITY_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'branding-brand-identity',
  routePath: '/services/branding-brand-identity/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/branding-brand-identity/',
  metaTitle: 'Web Branding & UI Design Systems UK | WPCarePoint',
  metaDescription:
    'Coherent web branding and visual identity systems for UK companies. WCAG 2.2 AA colour palettes, typography scales and reusable Gutenberg UI tokens.',
  serviceSchemaName: 'Branding & Brand Identity',
  breadcrumbLabel: 'Branding & Brand Identity',
  hero: {
    eyebrow: 'Supporting Service · Digital Visual Systems (UK)',
    headline: 'Web branding & visual identity systems built for accessible UI.',
    description:
      'WCAG 2.2 AA colour palettes, readable typography scales, and reusable Gutenberg UI tokens engineered for modern websites and WooCommerce stores.',
    primaryCtaLabel: 'Discuss Visual Direction',
    secondaryCtaLabel: 'Explore Visual Pillars',
    secondaryCtaTargetId: 'brand-capabilities',
    imageUrl: '/src/assets/images/gutenberg_block_system_1796933257519.jpg',
    imageAlt:
      'UI design desk showing teal colour token swatches, typography specimen grid, and WordPress Gutenberg layout system',
    imageCaption: 'Web-first visual identity · WCAG 2.2 AA contrast & UI tokens',
    standards: [
      { label: 'Accessibility', value: 'WCAG 2.2 AA Contrast Verified' },
      { label: 'Core Focus', value: 'Digital & Web Identity Systems' },
      { label: 'Typography', value: 'Readable Cross-Device Scales' },
      { label: 'Handover Output', value: 'Clean Reusable UI Tokens' },
    ],
  },
  jumpLinks: [
    { label: 'Overview', targetId: 'service-intro' },
    { label: 'Capabilities', targetId: 'brand-capabilities' },
    { label: 'Suitability', targetId: 'brand-suitability' },
    { label: 'Design Standards', targetId: 'brand-technical' },
    { label: 'Problems Fixed', targetId: 'brand-problems' },
    { label: 'FAQ', targetId: 'service-faq' },
    { label: 'Enquire', targetId: 'contact' },
  ],
  sectionOrder: [
    'intro',
    'capabilities',
    'suitability',
    'technical',
    'problems',
    'process',
    'whyChoose',
  ],
  capabilitiesLayout: 'bento-featured',
  introSection: {
    id: 'service-intro',
    eyebrow: 'Visual Trust on the Web',
    title: 'Turning scattered assets into a composed digital presence.',
    paragraphs: [
      'Clashing templates, inconsistent fonts, and low-contrast buttons weaken strong offline UK reputations.',
      'We translate briefs or existing logos into accessible web systems—colour tokens, type scales, and WordPress or React UI rules ready for browsers.',
    ],
    asideEyebrow: 'Honest Studio Boundaries',
    asideTitle: 'What web brand identity covers cleanly',
    asidePoints: [
      {
        title: 'Engineered for Live Browsers',
        detail: 'Palettes and scales verified across 320px to 1440px screens.',
      },
      {
        title: 'Respecting Existing Assets',
        detail: 'Adapt established company logos cleanly for web and store UI.',
      },
      {
        title: 'Direct Code Translation',
        detail: 'Tokens map straight into WordPress theme.json or Tailwind CSS.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'brand-capabilities',
    eyebrow: 'Core Visual Identity Capabilities',
    title: 'Practical web identity foundations built to hold together on every page.',
    description: 'Accessible contrast, crisp typography, and reusable WordPress block styles.',
    items: [
      {
        index: '01.',
        title: 'Digital Visual Direction & Colour Architecture',
        subtitle: 'Primary Tokens · Neutral Surfaces · WCAG 2.2 AA',
        summary: 'Restrained web palettes tested for screen reading and WCAG 2.2 AA contrast.',
        points: [
          'Defined primary, deep contrast, light surface, and border tokens',
          'Verified 4.5:1 text contrast on light and dark sections',
          'Eliminate illegible low-contrast greys and clashing accents',
        ],
      },
      {
        index: '02.',
        title: 'Typographic Hierarchy & British Editorial Clarity',
        subtitle: 'Display Scale · Readable Body · Tabular Figures',
        summary: 'Clean heading scales and comfortable body copy easy to scan on mobile.',
        points: [
          'Fluid H1–H4 sizing preventing awkward phone wrapping',
          'Tabular numbers and monospace tags for clear pricing/scopes',
          'Lean font loading preventing layout flash (FOUT)',
        ],
      },
      {
        index: '03.',
        title: 'Component & Block Pattern Consistency',
        subtitle: 'Buttons · Cards · Navigation · Forms',
        summary: 'Unified radii, borders, buttons, and spacing rules keeping future pages cohesive.',
        points: [
          'WordPress theme.json presets or Tailwind v4 tokens',
          'Standardised hero proportions, FAQs, and CTA bands',
          'Seamless visual fit across services, Contact, and checkouts',
        ],
      },
      {
        index: '04.',
        title: 'Imagery & Brand Presentation Guidelines',
        subtitle: 'Art Direction · Cropping · SVG Craft',
        summary: 'Cohesive photography mood, aspect ratios, and sharp vector icon rules.',
        points: [
          'Consistent framing preventing awkward thumbnail crops',
          'Editorial image direction suited to UK B2B buyers',
          'Crisp vector brand marks and favicons for retina screens',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'brand-suitability',
    eyebrow: 'Who Benefits Most From Web Identity Work',
    title: 'Ideal for UK firms establishing credibility or unifying fragmented sites.',
    description: 'Cohesive UI systems save build time across websites and WooCommerce shops.',
    goodFitTitle: 'Strong fit for:',
    goodFit: [
      {
        title: 'UK Service Businesses Outgrowing Generic Templates',
        detail: 'Replace off-the-shelf themes with a composed, credible digital look.',
      },
      {
        title: 'Organisations Merging Old Pages & New Stores',
        detail: 'Unify separate brochure sites, WooCommerce shops, and landing pages.',
      },
      {
        title: 'Teams Commissioning a New Build or Redesign',
        detail: 'Bake clean UI tokens directly into a new WordPress or React build.',
      },
    ],
    considerOtherTitle: 'Related tracks supporting visual & site quality:',
    considerOther: [
      {
        label: 'Website Design & Development',
        routePath: '/services/website-development/',
        note: 'Build visual direction directly into custom WordPress blocks or React.',
      },
      {
        label: 'eCommerce & WooCommerce Development',
        routePath: '/services/ecommerce-development/',
        note: 'Apply clean UI clarity to product grids, baskets, and Stripe checkouts.',
      },
      {
        label: 'Digital Marketing & Online Growth',
        routePath: '/services/digital-marketing-online-growth/',
        note: 'Pair visual trust with conversion copy and search alignment.',
      },
    ],
  },
  technicalSection: {
    id: 'brand-technical',
    eyebrow: 'Web Craft Principles',
    title: 'Design decisions validated against accessibility, speed, and usability.',
    description: 'Visual craft that loads fast and reads clearly on every device.',
    pillars: [
      {
        id: 'wcag-visual-discipline',
        index: '01.',
        eyebrow: 'Accessibility-First Aesthetics',
        title: 'Visual polish that never compromises readability or focus states',
        summary: 'High contrast and crisp touch targets ensure real mobile usability outdoors.',
        bullets: [
          'Minimum 4.5:1 text and 3:1 UI component contrast',
          'Visible keyboard focus rings matched to brand accents',
          'Minimum 44px touch targets on buttons and navigation',
        ],
        calloutLabel: 'Inclusive Baseline',
        calloutText: 'WCAG 2.2 AA contrast guides palette selection from day one.',
      },
      {
        id: 'fast-design-tokens',
        index: '02.',
        eyebrow: 'Code-Ready Implementation',
        title: 'Design systems lightweight enough to keep pages genuinely fast',
        summary: 'Use sharp typography, clean grids, and subtle borders instead of heavy video/JS.',
        bullets: [
          'Subsetted font weights keeping UK mobile payloads small',
          'CSS-native grids respecting prefers-reduced-motion',
          'Locked Gutenberg patterns stopping off-brand layout drift',
        ],
        calloutLabel: 'Zero Bloat',
        calloutText: 'Refined authority without hurting Core Web Vitals.',
      },
    ],
  },
  problemsSection: {
    id: 'brand-problems',
    eyebrow: 'Visual & Presentation Problems We Fix',
    title: 'Eliminating subtle friction that undermines visitor trust.',
    description: 'Four common presentation gaps resolved across SME websites.',
    layout: 'challenge-grid',
    items: [
      {
        index: '01.',
        problem: 'Inconsistent Fonts, Colours & Spacing Across Pages',
        impact: 'Years of ad-hoc edits leave mixed buttons and fonts that look disorganised.',
        solution: 'Lock one concise design-token set into theme styles and blocks.',
      },
      {
        index: '02.',
        problem: 'Unreadable Low-Contrast Copy & Cluttered Banners',
        impact: 'Text floating over busy stock photos without scrims drives fast bounces.',
        solution: 'Adopt breathable light surfaces, clean grids, and tested contrast.',
      },
      {
        index: '03.',
        problem: 'Dated Template Look Eroding Service Positioning',
        impact: 'Generic multipurpose themes make specialist firms look low-effort.',
        solution: 'Apply deliberate typography, whitespace, and cohesive UI framing.',
      },
      {
        index: '04.',
        problem: 'Brand Assets Trapped in Static PDFs Staff Cannot Use',
        impact: 'Decorative slide decks offer no usable WordPress blocks for daily teams.',
        solution: 'Ship browser-ready CSS tokens and reusable WordPress block patterns.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Our Visual Identity Approach',
    title: 'Four collaborative stages moving straight into live browser prototypes.',
    description: 'Focused UK positioning without months of abstract agency workshops.',
    steps: [
      {
        step: '01.',
        title: 'Audit & Positioning Review',
        summary: 'Review existing logos, colours, competitors, and accessibility gaps.',
        deliverable: 'Visual direction summary',
      },
      {
        step: '02.',
        title: 'Palette & Typography Direction',
        summary: 'Set WCAG-checked colour tokens, font scales, and image tone in browser view.',
        deliverable: 'Token & typography sheet',
      },
      {
        step: '03.',
        title: 'UI Component Alignment',
        summary: 'Style heroes, service cards, nav, and forms across desktop and 320px mobile.',
        deliverable: 'Interactive UI components',
      },
      {
        step: '04.',
        title: 'Theme & Team Handover',
        summary: 'Embed tokens into theme.json or Tailwind alongside practical usage notes.',
        deliverable: 'Production tokens & guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-branding',
    eyebrow: 'Why WPCarePoint',
    title: 'Visual clarity shaped by people who build real websites daily.',
    description: 'Every design choice serves mobile usability, accessibility, and buyer trust.',
    items: [
      {
        index: '01.',
        title: 'Built Directly for Web Reality',
        summary: 'Zero impractical mockups that break on 320px phones or slow LCP.',
        standard: 'Responsive-First Craft',
      },
      {
        index: '02.',
        title: 'Seamless Path Into Engineering',
        summary: 'Tokens flow straight into custom WordPress blocks and React/Next.js code.',
        standard: 'Design-to-Code Unity',
      },
      {
        index: '03.',
        title: 'Accessible By Default',
        summary: 'WCAG 2.2 AA contrast and fluid scaling protect legibility for all users.',
        standard: 'WCAG 2.2 AA',
      },
      {
        index: '04.',
        title: 'Zero Fabricated Case Studies',
        summary: 'Honest capabilities centred strictly on quality for your organisation.',
        standard: 'Honest Representation',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Branding & Identity FAQ',
    title: 'Practical questions on web identity scope and deliverables.',
    description: 'Deliverables, existing logo adaptation, and build alignment.',
    faqs: [
      {
        id: 'brand-faq-1',
        question: 'Do we need a full logo redesign if we already have an established company logo?',
        answer:
          'No. We work cleanly around strong existing marks—standardising web colours, fixing WCAG contrast, refining typography, and unifying components across your site.',
      },
      {
        id: 'brand-faq-2',
        question: 'Does WPCarePoint handle print materials, packaging, or offline signage?',
        answer:
          'No. We focus specifically on digital visual systems, web typography, colour tokens, and online UI, aligning cleanly with any print assets you supply.',
      },
      {
        id: 'brand-faq-3',
        question: 'Can Branding & Identity be commissioned together with a Website Redesign?',
        answer:
          'Yes. Pairing web identity with Website Development or eCommerce ensures tokens, type scales, and WordPress block patterns are engineered cleanly from day one.',
      },
      {
        id: 'brand-faq-4',
        question: 'What files or guidelines do we receive once complete?',
        answer:
          'You receive web colour/contrast specs, font scale rules, any scoped SVG vector refinements, and live UI tokens embedded directly into your codebase.',
      },
      {
        id: 'brand-faq-5',
        question: 'How do we discuss a visual refresh for our existing website?',
        answer:
          'Email your URL, existing guidelines, and what feels outdated to wpcarepoint@gmail.com for candid written feedback.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Design Tracks & Accessibility Guide',
    title: 'Turn coherent brand tokens into accessible, fast web experiences',
    items: [
      {
        eyebrow: 'Core Web Builds',
        title: 'Website Design & Development',
        description:
          'Custom WordPress blocks and React/Next.js builds around your agreed tokens.',
        ctaLabel: 'Build with accessible design tokens',
        targetType: 'route',
        href: '/services/website-development/',
      },
      {
        eyebrow: 'Conversion Clarity',
        title: 'Digital Marketing & Online Growth',
        description:
          'Combine visual trust with search visibility and structured enquiry funnels.',
        ctaLabel: 'Improve landing-page clarity',
        targetType: 'route',
        href: '/services/digital-marketing-online-growth/',
      },
      {
        eyebrow: 'UK Technical Guide',
        title: 'WordPress WCAG 2.2 AA Accessibility Guide UK',
        description:
          'Practical contrast, keyboard focus, typography, and touch-target checklist for UK sites.',
        ctaLabel: 'Read the WCAG 2.2 AA UK guide',
        targetType: 'route',
        href: '/blog/wordpress-wcag-22-aa-accessibility-uk/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Visual Presence',
    headline: 'Give your UK website the visual clarity and consistency it deserves.',
    description:
      'Email your website URL and brand notes to wpcarepoint@gmail.com for honest review.',
    mailtoSubject: 'Branding & Brand Identity Enquiry',
    primaryButtonLabel: 'Send Branding Enquiry',
  },
};
