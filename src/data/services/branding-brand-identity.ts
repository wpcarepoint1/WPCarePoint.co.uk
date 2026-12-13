import type { DedicatedServicePageConfig } from '../servicePageTypes';

export const BRANDING_IDENTITY_PAGE_DATA: DedicatedServicePageConfig = {
  id: 'branding-brand-identity',
  routePath: '/services/branding-brand-identity/',
  canonicalUrl: 'https://wpcarepoint.co.uk/services/branding-brand-identity/',
  metaTitle: 'Web Branding & Visual Identity UK',
  metaDescription:
    'Coherent web branding and visual identity systems for UK companies. WCAG 2.2 AA colour palettes, typography scales and UI tokens. See our approach.',
  serviceSchemaName: 'Branding & Brand Identity',
  breadcrumbLabel: 'Branding & Brand Identity',
  hero: {
    eyebrow: 'Supporting Service · Digital Visual Systems (UK)',
    headline: 'Web brand identity built for legibility, trust, and consistent UI.',
    description:
      'Accessible colour palettes, structured web typography, and cohesive UI rules built directly for websites and WooCommerce.',
    primaryCtaLabel: 'Discuss Visual Direction',
    secondaryCtaLabel: 'Explore Visual Pillars',
    secondaryCtaTargetId: 'brand-capabilities',
    imageUrl: '/src/assets/images/gutenberg_block_system_1796933257519.jpg',
    imageAlt:
      'UI design desk showing teal colour token swatches, typography specimen grid, and WordPress Gutenberg layout system',
    imageCaption: 'Web-first visual consistency · WCAG 2.2 AA contrast & typographic craft',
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
      'Clashing templates, inconsistent typography, and low-contrast buttons undermine strong real-world UK reputations online.',
      'We turn new briefs or existing logos into clean digital identity systems—colour tokens, type scales, spacing rules, and WordPress / React UI components ready for browsers.',
    ],
    asideEyebrow: 'Honest Studio Boundaries',
    asideTitle: 'What web brand identity covers cleanly',
    asidePoints: [
      {
        title: 'Engineered for Live Browsers',
        detail:
          'Colours and type sizes validated across 320px to 1440px screens for WCAG contrast.',
      },
      {
        title: 'Respecting Existing Assets',
        detail:
          'Have an established logo? We adapt it cleanly for accessible web and store UI.',
      },
      {
        title: 'Direct Code Translation',
        detail:
          'Design tokens map straight into WordPress theme.json or Tailwind CSS.',
      },
    ],
  },
  capabilitiesSection: {
    id: 'brand-capabilities',
    eyebrow: 'Core Visual Identity Capabilities',
    title: 'Practical web identity foundations built to hold together across every page.',
    description:
      'From colour accessibility and typography to reusable WordPress block styles, every element reinforces calm professionalism.',
    items: [
      {
        index: '01.',
        title: 'Digital Visual Direction & Colour Architecture',
        subtitle: 'Primary Tokens · Neutral Surfaces · WCAG 2.2 AA',
        summary:
          'Establishing restrained, authoritative brand palettes calibrated specifically for long-form screen reading, clear primary actions, and strict WCAG 2.2 AA contrast compliance.',
        points: [
          'Defined primary, deep contrast, light surface, and border token pairings',
          'Verified text-to-background contrast ratios across light and dark bands',
          'Eliminating clashing saturation or inaccessible trendy low-contrast greys',
        ],
      },
      {
        index: '02.',
        title: 'Typographic Hierarchy & British Editorial Clarity',
        subtitle: 'Display Scale · Readable Body · Tabular Figures',
        summary:
          'Pairing crisp display headings with comfortable body typography so complex service explanations scan effortlessly across desktops and smartphones.',
        points: [
          'Structured H1–H4 fluid proportions preventing mobile wrapping awkwardness',
          'Monospace indexation and tabular numbers suited to transparent pricing and scopes',
          'Clean web-font performance handling preventing layout flashes on load',
        ],
      },
      {
        index: '03.',
        title: 'Component & Block Pattern Consistency',
        subtitle: 'Buttons · Cards · Navigation · Forms',
        summary:
          'Documenting unified card radii, hairline borders, button hierarchies, and icon sizing so new pages added later never break visual harmony.',
        points: [
          'WordPress theme.json presets or Tailwind v4 design token configurations',
          'Standardised hero proportions, FAQ accordions, and subtle CTA structures',
          'Cohesive visual rhythm spanning service pages, Contact, and store flows',
        ],
      },
      {
        index: '04.',
        title: 'Imagery & Brand Presentation Guidelines',
        subtitle: 'Art Direction · Cropping · SVG Craft',
        summary:
          'Establishing clear photographic mood, architectural framing, aspect ratios, and restrained vector styling across every service track.',
        points: [
          'Consistent aspect ratio and surface framing avoiding awkward cropped thumbnails',
          'Cohesive editorial photography/illustration direction matching UK brand tone',
          'Clean vector brand marks and favicon deliverables engineered for sharp retina display',
        ],
      },
    ],
  },
  suitabilitySection: {
    id: 'brand-suitability',
    eyebrow: 'Who Benefits Most From Web Identity Work',
    title: 'Ideal for UK firms establishing credibility or tidying fragmented sites.',
    description:
      'Whether refreshing a dated site or unifying a growing WooCommerce store, clear visual systems save time on every future page.',
    goodFitTitle: 'Strong fit for:',
    goodFit: [
      {
        title: 'UK Service Businesses Outgrowing Generic Templates',
        detail:
          'Consultancies, trades, and B2B specialists ready to replace off-the-shelf multipurpose themes with a distinct, composed visual presence.',
      },
      {
        title: 'Organisations Merging Old Pages & New Stores',
        detail:
          'Companies whose website, WooCommerce shop, and landing pages look like three separate websites stitched together.',
      },
      {
        title: 'Teams Commissioning a New Build or Redesign',
        detail:
          'Businesses wanting clean visual direction and reusable tokens baked directly into a new WordPress or React codebase.',
      },
    ],
    considerOtherTitle: 'Related tracks supporting visual & site quality:',
    considerOther: [
      {
        label: 'Website Design & Development',
        routePath: '/services/website-development/',
        note: 'Turn agreed visual direction directly into custom WordPress blocks or modern React / Next.js code.',
      },
      {
        label: 'eCommerce & WooCommerce Development',
        routePath: '/services/ecommerce-development/',
        note: 'Apply consistent visual clarity across UK product cards, baskets, and Stripe checkouts.',
      },
      {
        label: 'Digital Marketing & Online Growth',
        routePath: '/services/digital-marketing-online-growth/',
        note: 'Pair clear visual hierarchy with conversion-focused messaging and search alignment.',
      },
    ],
  },
  technicalSection: {
    id: 'brand-technical',
    eyebrow: 'Web Craft Principles',
    title: 'Design decisions validated directly against accessibility, speed, and usability.',
    description:
      'Visual craft only succeeds on the web when it loads smoothly and reads comfortably for every user.',
    pillars: [
      {
        id: 'wcag-visual-discipline',
        index: '01.',
        eyebrow: 'Accessibility-First Aesthetics',
        title: 'Visual polish that never compromises readability or focus states',
        summary:
          'Decorative gradients and faint grey copy look sleek in mockups until real customers struggle to read them outdoors on a phone.',
        bullets: [
          'Minimum 4.5:1 body text contrast and crisp 3:1 UI component boundaries',
          'Visible keyboard focus rings harmoniously matched to the primary accent token',
          'Generous 44px minimum interactive touch targets built directly into buttons and links',
        ],
        calloutLabel: 'Inclusive Baseline',
        calloutText: 'WCAG 2.2 AA accessibility shapes palette choices from step one.',
      },
      {
        id: 'fast-design-tokens',
        index: '02.',
        eyebrow: 'Code-Ready Implementation',
        title: 'Design systems lightweight enough to keep pages genuinely fast',
        summary:
          'Visual elevation relies on clean proportions, subtle borders, and crisp typography—not bloated background videos or heavy animation libraries.',
        bullets: [
          'Concise font weights keeping typography payloads lean on UK mobile networks',
          'CSS-native borders, grids, and transitions respecting prefers-reduced-motion',
          'WordPress Gutenberg block patterns preventing editors from accidentally breaking brand styles',
        ],
        calloutLabel: 'Zero Bloat',
        calloutText: 'Refined visual authority without compromising Core Web Vitals.',
      },
    ],
  },
  problemsSection: {
    id: 'brand-problems',
    eyebrow: 'Visual & Presentation Problems We Fix',
    title: 'Eliminating subtle friction that undermines visitor trust.',
    description:
      'Resolving four widespread presentation flaws spotted on small-to-medium UK websites.',
    layout: 'challenge-grid',
    items: [
      {
        index: '01.',
        problem: 'Inconsistent Fonts, Colours & Spacing Across Pages',
        impact:
          'Pages edited over multiple years display four button styles and mixed fonts, making established firms appear disorganised.',
        solution:
          'Establish one concise design-token set locked cleanly into theme styles and reusable components.',
      },
      {
        index: '02.',
        problem: 'Unreadable Low-Contrast Copy & Cluttered Banners',
        impact:
          'Text floating directly over busy stock photographs without sufficient scrim or contrast pushes visitors away quickly.',
        solution:
          'Use clean structured grids, light breathable editorial surfaces, and verified contrast pairs.',
      },
      {
        index: '03.',
        problem: 'Dated Template Look Eroding Service Positioning',
        impact:
          'Generic multipurpose layouts make specialist British businesses look identical to low-effort template sites.',
        solution:
          'Introduce deliberate typographic hierarchy, measured whitespace, and domain-relevant visual framing.',
      },
      {
        index: '04.',
        problem: 'Brand Assets Trapped in Static PDFs Staff Cannot Use',
        impact:
          'Teams receive decorative slide decks with no WordPress blocks or practical templates for everyday publishing.',
        solution:
          'Deliver practical web tokens, WordPress block guidelines, and ready-to-use UI components.',
      },
    ],
  },
  processSection: {
    id: 'delivery-process',
    eyebrow: 'Our Visual Identity Approach',
    title: 'Four collaborative stages moving straight into live browser prototypes.',
    description:
      'Grounded in practical UK commercial positioning without months of abstract agency workshops.',
    steps: [
      {
        step: '01.',
        title: 'Audit & Positioning Review',
        summary:
          'We review existing logos, colours, competitor tone, and audience expectations to set clear aesthetic and accessibility priorities.',
        deliverable: 'Visual direction summary',
      },
      {
        step: '02.',
        title: 'Palette & Typography Direction',
        summary:
          'We define WCAG-tested colour tokens, font pairings, spacing scales, and photography mood directly in browser-readable form.',
        deliverable: 'Token & typography sheet',
      },
      {
        step: '03.',
        title: 'UI Component Alignment',
        summary:
          'Hero sections, service cards, callout rules, navigation, and form patterns are styled cleanly across desktop and narrow mobile screens.',
        deliverable: 'Live interactive component styling',
      },
      {
        step: '04.',
        title: 'Theme & Team Handover',
        summary:
          'Agreed styles are embedded cleanly into WordPress theme.json or Tailwind stylesheets alongside clear editorial usage notes.',
        deliverable: 'Production tokens & usage guide',
      },
    ],
  },
  whyChooseSection: {
    id: 'why-wpcarepoint-branding',
    eyebrow: 'Why WPCarePoint',
    title: 'Visual clarity shaped by people who build real websites daily.',
    description:
      'Every aesthetic choice answers to mobile usability, accessibility, and clear commercial communication.',
    items: [
      {
        index: '01.',
        title: 'Built Directly for Web Reality',
        summary:
          'No impractical poster designs that break on 320px smartphones or stall page loading speed.',
        standard: 'Responsive-First Craft',
      },
      {
        index: '02.',
        title: 'Seamless Path Into Engineering',
        summary:
          'Visual tokens flow straight into our custom WordPress block and React / Next.js builds without translation loss.',
        standard: 'Design-to-Code Unity',
      },
      {
        index: '03.',
        title: 'Accessible By Default',
        summary:
          'WCAG 2.2 AA colour contrast and clean typographic scaling protect legibility for all UK visitors.',
        standard: 'WCAG 2.2 AA',
      },
      {
        index: '04.',
        title: 'Zero Fabricated Case Studies',
        summary:
          'Transparent capabilities focused purely on practical quality for your actual organisation.',
        standard: 'Honest Representation',
      },
    ],
  },
  faqSection: {
    id: 'service-faq',
    eyebrow: 'Branding & Identity FAQ',
    title: 'Practical questions on web identity scope and deliverables.',
    description:
      'Clarity on what we deliver, working with existing logos, and connecting design to build.',
    faqs: [
      {
        id: 'brand-faq-1',
        question: 'Do we need a full logo redesign if we already have an established company logo?',
        answer:
          'No. If your existing mark works cleanly, we build around it—standardising web colours, fixing contrast accessibility, refining typography hierarchy, and creating cohesive UI components across your website and store.',
      },
      {
        id: 'brand-faq-2',
        question: 'Does WPCarePoint handle print materials, packaging, or offline signage?',
        answer:
          'Our Branding & Brand Identity service concentrates specifically on digital visual systems, web typography, UI colour tokens, and online brand presentation. If your business also needs heavy physical print packaging, we focus on keeping your web identity aligned with any print assets supplied.',
      },
      {
        id: 'brand-faq-3',
        question: 'Can Branding & Identity be commissioned together with a Website Redesign?',
        answer:
          'Yes—combining digital visual identity directly with Website Design & Development or eCommerce Development is often the smoothest workflow, because typography, colour tokens, and WordPress block patterns are engineered cleanly together from day one.',
      },
      {
        id: 'brand-faq-4',
        question: 'What files or guidelines do we receive once complete?',
        answer:
          'You receive clear web token specifications (hex values, WCAG contrast notes, font scale rules), vector mark refinements where scoped, and ready-to-use component styling implemented directly inside your staging or live codebase.',
      },
      {
        id: 'brand-faq-5',
        question: 'How do we discuss a visual refresh for our existing website?',
        answer:
          'Email your current website URL, any existing brand guidelines or notes on what feels outdated, and your commercial goals to contact@wpcarepoint.co.uk.',
      },
    ],
  },
  relatedSection: {
    eyebrow: 'Connected Design & Build Tracks',
    title: 'Turn coherent brand identity into a fast website or online store',
    items: [
      {
        eyebrow: 'Core Web Builds',
        title: 'Website Design & Development',
        description:
          'Custom WordPress block architecture and React / Next.js platforms built cleanly around your visual tokens.',
        ctaLabel: 'Explore Web Development',
        targetType: 'route',
        href: '/services/website-development/',
      },
      {
        eyebrow: 'Online Storefronts',
        title: 'eCommerce & WooCommerce Development',
        description:
          'Consistent product presentation, clean category UX, and trusted UK checkout styling.',
        ctaLabel: 'Explore eCommerce Builds',
        targetType: 'route',
        href: '/services/ecommerce-development/',
      },
      {
        eyebrow: 'Conversion Clarity',
        title: 'Digital Marketing & Online Growth',
        description:
          'Align coherent visual positioning with search visibility and structured buyer conversion paths.',
        ctaLabel: 'Explore Online Growth',
        targetType: 'route',
        href: '/services/digital-marketing-online-growth/',
      },
    ],
  },
  ctaSection: {
    eyebrow: 'Discuss Your Visual Presence',
    headline: 'Give your UK website the visual clarity and consistency it deserves.',
    description:
      'Share your existing URL and brand notes by email to contact@wpcarepoint.co.uk. We review your current presentation candidly and respond in writing.',
    mailtoSubject: 'Branding & Brand Identity Enquiry',
    primaryButtonLabel: 'Send Branding Enquiry',
  },
};
