import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {
  BRAND_INFO,
  CARE_PLAN_TIERS,
  FIVERR_PROOF_LINKS,
  HOMEPAGE_FAQS,
} from './src/data/homepageData';
import {ABOUT_PAGE_DATA} from './src/data/aboutPageData';
import {
  BOOKING_PAGE_DATA,
  CONSULTATION_TRACKS,
} from './src/data/bookingPageData';
import {CONTACT_PAGE_DATA} from './src/data/contactPageData';
import {
  AI_AUTOMATION_PAGE_DATA,
  AI_SEARCH_OPTIMISATION_PAGE_DATA,
  ECOMMERCE_DEVELOPMENT_PAGE_DATA,
  WEBSITE_CARE_SUPPORT_PAGE_DATA,
  WEBSITE_DEVELOPMENT_PAGE_DATA,
  WP_SPEED_OPTIMISATION_PAGE_DATA,
  type DedicatedServicePageConfig,
} from './src/data/dedicatedServicePagesData';
import {
  AI_POWERED_WEBSITE_DEV_PAGE_DATA,
  BRANDING_IDENTITY_PAGE_DATA,
  CUSTOM_WEB_SOLUTIONS_PAGE_DATA,
  DIGITAL_MARKETING_GROWTH_PAGE_DATA,
  SEARCH_ENGINE_OPTIMISATION_PAGE_DATA,
} from './src/data/supportingServicePagesData';
import {SERVICES_HUB_DATA} from './src/data/servicesHubData';
import {SITE_MAP_PAGE_DATA} from './src/data/siteMapPageData';
import {WHITE_LABEL_PAGE_DATA} from './src/data/whiteLabelPageData';
import {
  parseMarkdownPost,
  tokeniseInlineMarkdown,
  type ParsedBlogPost,
} from './src/lib/markdownParser';

const BLOG_INDEX_META = {
  routePath: '/blog/',
  canonicalUrl: 'https://wpcarepoint.co.uk/blog/',
  metaTitle: 'WordPress & WooCommerce Blog UK',
  metaDescription:
    'Practical British English guides on WordPress maintenance, staging updates, WooCommerce Core Web Vitals and UK web engineering. Read & subscribe.',
  eyebrow: 'Technical Guides · WPCarePoint UK',
  headline: 'WordPress, WooCommerce & Performance Guides',
  description:
    'Honest, engineering-led guides written in British English for UK business owners and partner agencies. Published from Markdown with an RSS feed and zero fluff.',
};

function loadBlogPostsFromDisk(): ParsedBlogPost[] {
  const blogDir = path.resolve(__dirname, 'content/blog');
  if (!fs.existsSync(blogDir)) {
    return [];
  }
  return fs
    .readdirSync(blogDir)
    .filter((file) => file.endsWith('.md'))
    .map((file) =>
      parseMarkdownPost(fs.readFileSync(path.join(blogDir, file), 'utf-8'))
    )
    .sort((a, b) => b.datePublished.localeCompare(a.datePublished));
}

function renderInlineMarkdownHtml(text: string): string {
  return tokeniseInlineMarkdown(text)
    .map((tok) => {
      if (tok.type === 'bold') return `<strong>${escapeHtml(tok.value)}</strong>`;
      if (tok.type === 'code')
        return `<code class="[overflow-wrap:anywhere]">${escapeHtml(tok.value)}</code>`;
      if (tok.type === 'link') {
        const isInternal = tok.href.startsWith('/');
        return isInternal
          ? `<a href="${escapeHtml(tok.href)}">${escapeHtml(tok.label)}</a>`
          : `<a href="${escapeHtml(tok.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tok.label)}</a>`;
      }
      return escapeHtml(tok.value);
    })
    .join('');
}

function toRssPubDate(isoDate: string): string {
  const d = new Date(`${isoDate}T09:00:00Z`);
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function serializeSafeJsonLd(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function buildHomePrerenderBody(): string {
  const dedicatedLinksHtml = [
    WEBSITE_DEVELOPMENT_PAGE_DATA,
    ECOMMERCE_DEVELOPMENT_PAGE_DATA,
    AI_AUTOMATION_PAGE_DATA,
    WEBSITE_CARE_SUPPORT_PAGE_DATA,
    AI_SEARCH_OPTIMISATION_PAGE_DATA,
    WP_SPEED_OPTIMISATION_PAGE_DATA,
  ]
    .map(
      (p) =>
        `<li><a href="${escapeHtml(p.routePath)}">${escapeHtml(p.breadcrumbLabel)}</a>: ${escapeHtml(p.metaDescription)}</li>`
    )
    .join('\n          ');

  const carePlansHtml = CARE_PLAN_TIERS.map(
    (p) =>
      `<li><strong>${escapeHtml(p.name)}</strong> (${escapeHtml(p.pricingLabel)}): ${escapeHtml(p.summary)}</li>`
  ).join('\n          ');

  const faqHtml = HOMEPAGE_FAQS.map(
    (f) =>
      `<div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`
  ).join('\n          ');

  return `<main>
        <header><a href="/">WPCarePoint</a> · <a href="/services/">Services</a> · <a href="/about/">About</a> · <a href="/blog/">Blog</a> · <a href="/book-appointment/">Book Appointment</a> · <a href="/contact/">Contact</a> · <a href="/site-map/">Site Map</a></header>
        <section>
          <h1>${escapeHtml(BRAND_INFO.heroHeadline)}</h1>
          <p>WPCarePoint delivers UK WordPress design, WooCommerce engineering, Core Web Vitals speed optimisation, AI workflow automation, structured website care, and SEO &amp; AI search optimisation—built cleanly so clients own their code and hosting.</p>
          <p>Based in Nutfield, Surrey (${escapeHtml(BRAND_INFO.address)}) beside Redhill and close to Gatwick and Crawley, supporting organisations across Surrey, London, and the UK remotely · Email: ${escapeHtml(BRAND_INFO.email)}</p>
        </section>
        <section>
          <h2>Core Services</h2>
          <ul>
          ${dedicatedLinksHtml}
          <li><a href="/white-label-wordpress-support-uk/">White-Label WordPress Support UK</a>: Confidential WordPress development, maintenance, WooCommerce support, and branded reporting for UK agencies.</li>
          </ul>
        </section>
        <section>
          <h2>Website Care &amp; Technical Support</h2>
          <ul>
          ${carePlansHtml}
          </ul>
        </section>
        <section>
          <h2>UK Technical Guides &amp; Blog</h2>
          <ul>
            <li><a href="/blog/">All UK WordPress &amp; WooCommerce Guides</a> (<a href="/rss.xml">RSS Feed</a>)</li>
            <li><a href="/blog/wordpress-maintenance-checklist-uk/">UK WordPress Maintenance Checklist: Safe Staging-First Updates</a></li>
            <li><a href="/blog/woocommerce-core-web-vitals-guide-uk/">WooCommerce Core Web Vitals Guide for UK Online Stores</a></li>
          </ul>
        </section>
        <section>
          <h2>Official Fiverr Portfolio &amp; Client Reviews</h2>
          <p>Inspect real WordPress and WooCommerce work on <a href="${escapeHtml(FIVERR_PROOF_LINKS.portfolioUrl)}" target="_blank" rel="noopener noreferrer">our official Fiverr portfolio</a> and read client reviews on <a href="${escapeHtml(FIVERR_PROOF_LINKS.profileUrl)}" target="_blank" rel="noopener noreferrer">our Fiverr profile (@hdhiren)</a>.</p>
        </section>
        <section>
          <h2>Frequently Asked Questions</h2>
          ${faqHtml}
        </section>
      </main>`;
}

function buildDedicatedServicePrerenderHtml(
  templateHtml: string,
  page: DedicatedServicePageConfig
): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: page.serviceSchemaName,
        url: page.canonicalUrl,
        description: page.metaDescription,
        areaServed: { '@type': 'Country', name: 'United Kingdom' },
        provider: {
          '@type': 'Organization',
          name: 'WPCarePoint',
          url: 'https://wpcarepoint.co.uk/',
          email: 'contact@wpcarepoint.co.uk',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Services',
            item: 'https://wpcarepoint.co.uk/services/',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: page.breadcrumbLabel,
            item: page.canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: page.faqSection.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  });

  const suitabilityHtml = page.suitabilitySection
    ? `<section><h2>${escapeHtml(page.suitabilitySection.title)}</h2><ul>${page.suitabilitySection.goodFit
        .map((g) => `<li><strong>${escapeHtml(g.title)}</strong>: ${escapeHtml(g.detail)}</li>`)
        .join('')}</ul></section>`
    : '';

  const problemsHtml = page.problemsSection
    ? `<section><h2>${escapeHtml(page.problemsSection.title)}</h2><ul>${page.problemsSection.items
        .map(
          (p) =>
            `<li><strong>${escapeHtml(p.problem)}</strong>: ${escapeHtml(p.impact)} — ${escapeHtml(p.solution)}</li>`
        )
        .join('')}</ul></section>`
    : '';

  const carePlansHtml = page.carePlansSection
    ? `<section><h2>${escapeHtml(page.carePlansSection.title)}</h2><ul>${page.carePlansSection.plans
        .map((pl) => `<li><strong>${escapeHtml(pl.name)}</strong> (${escapeHtml(pl.pricingLabel)}): ${escapeHtml(pl.summary)}</li>`)
        .join('')}</ul></section>`
    : '';

  const whyChooseHtml = page.whyChooseSection
    ? `<section><h2>${escapeHtml(page.whyChooseSection.title)}</h2><ul>${page.whyChooseSection.items
        .map((it) => `<li><strong>${escapeHtml(it.title)}</strong>: ${escapeHtml(it.summary)}</li>`)
        .join('')}</ul></section>`
    : '';

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/services/">Services</a> / <span>${escapeHtml(page.breadcrumbLabel)}</span></nav>
        <article>
          <p>${escapeHtml(page.hero.eyebrow)}</p>
          <h1>${escapeHtml(page.hero.headline)}</h1>
          <p>${escapeHtml(page.hero.description)}</p>
          <section>
            <h2>${escapeHtml(page.introSection.title)}</h2>
            ${page.introSection.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </section>
          ${suitabilityHtml}
          ${problemsHtml}
          <section>
            <h2>${escapeHtml(page.capabilitiesSection.title)}</h2>
            <ul>${page.capabilitiesSection.items.map((item) => `<li><strong>${escapeHtml(item.title)}</strong>: ${escapeHtml(item.summary)}</li>`).join('')}</ul>
          </section>
          ${carePlansHtml}
          <section>
            <h2>${escapeHtml(page.technicalSection.title)}</h2>
            <ul>${page.technicalSection.pillars.map((pillar) => `<li><strong>${escapeHtml(pillar.title)}</strong>: ${escapeHtml(pillar.summary)}</li>`).join('')}</ul>
          </section>
          <section>
            <h2>${escapeHtml(page.processSection.title)}</h2>
            <ol>${page.processSection.steps.map((st) => `<li><strong>${escapeHtml(st.title)}</strong>: ${escapeHtml(st.summary)}</li>`).join('')}</ol>
          </section>
          ${whyChooseHtml}
          <section>
            <h2>${escapeHtml(page.faqSection.title)}</h2>
            ${page.faqSection.faqs.map((f) => `<div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`).join('')}
          </section>
        </article>
      </main>`;

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(page.metaTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(page.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${page.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${page.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${page.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${page.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(page.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(page.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(page.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(page.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace(
      '</head>',
      `${buildWebpPreloadTag(page.hero.imageUrl, '(max-width: 1024px) 100vw, 50vw', 1376)}\n  </head>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildContactPrerenderHtml(templateHtml: string): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        name: CONTACT_PAGE_DATA.metaTitle,
        url: CONTACT_PAGE_DATA.canonicalUrl,
        description: CONTACT_PAGE_DATA.metaDescription,
        mainEntity: {
          '@type': 'Organization',
          name: 'WPCarePoint',
          url: 'https://wpcarepoint.co.uk/',
          email: 'contact@wpcarepoint.co.uk',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Robert Denholm House, Bletchingley Road',
            addressLocality: 'Nutfield',
            addressRegion: 'Surrey',
            postalCode: 'RH1 4HW',
            addressCountry: 'GB',
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Contact',
            item: CONTACT_PAGE_DATA.canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: CONTACT_PAGE_DATA.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  });

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Contact</span></nav>
        <article>
          <p>${escapeHtml(CONTACT_PAGE_DATA.eyebrow)}</p>
          <h1>${escapeHtml(CONTACT_PAGE_DATA.headline)}</h1>
          <p>${escapeHtml(CONTACT_PAGE_DATA.description)}</p>
          <section>
            <h2>Official Contact Details</h2>
            <p>Email: <a href="mailto:contact@wpcarepoint.co.uk">contact@wpcarepoint.co.uk</a> (Email enquiries only)</p>
            <address>${escapeHtml(BRAND_INFO.address)}</address>
          </section>
          <section>
            <h2>Enquiry Guidance by Service Track</h2>
            <ul>${CONTACT_PAGE_DATA.enquiryGuides.map((g) => `<li><strong>${escapeHtml(g.title)}</strong>: ${escapeHtml(g.description)}</li>`).join('')}</ul>
          </section>
          <section>
            <h2>Contact FAQ</h2>
            ${CONTACT_PAGE_DATA.faqs.map((f) => `<div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`).join('')}
          </section>
        </article>
      </main>`;

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(CONTACT_PAGE_DATA.metaTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(CONTACT_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${CONTACT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${CONTACT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${CONTACT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${CONTACT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(CONTACT_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(CONTACT_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(CONTACT_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(CONTACT_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace(
      '</head>',
      `${buildWebpPreloadTag(CONTACT_PAGE_DATA.imageUrl, '(max-width: 1024px) 100vw, 50vw', 1376)}\n  </head>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildBookAppointmentPrerenderHtml(templateHtml: string): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: BOOKING_PAGE_DATA.metaTitle,
        url: BOOKING_PAGE_DATA.canonicalUrl,
        description: BOOKING_PAGE_DATA.metaDescription,
        potentialAction: {
          '@type': 'ReserveAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: BOOKING_PAGE_DATA.canonicalUrl,
          },
          result: {
            '@type': 'Reservation',
            name: 'WordPress & WooCommerce Scoping Consultation',
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Book an Appointment',
            item: BOOKING_PAGE_DATA.canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: BOOKING_PAGE_DATA.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  });

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/contact/">Contact</a> / <span>Book an Appointment</span></nav>
        <article>
          <p>${escapeHtml(BOOKING_PAGE_DATA.eyebrow)}</p>
          <h1>${escapeHtml(BOOKING_PAGE_DATA.headline)}</h1>
          <p>${escapeHtml(BOOKING_PAGE_DATA.description)}</p>
          <section>
            <h2>Consultation Sessions</h2>
            <ul>${CONSULTATION_TRACKS.map((t) => `<li><strong>${escapeHtml(t.title)} (${t.durationMinutes} mins)</strong>: ${escapeHtml(t.description)}</li>`).join('')}</ul>
          </section>
          <section>
            <h2>How Booking Works</h2>
            <ol>${BOOKING_PAGE_DATA.processSteps.map((s) => `<li><strong>${escapeHtml(s.title)}</strong>: ${escapeHtml(s.summary)}</li>`).join('')}</ol>
          </section>
          <section>
            <h2>Booking FAQ</h2>
            ${BOOKING_PAGE_DATA.faqs.map((f) => `<div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`).join('')}
          </section>
          <p>Prefer email scoping? <a href="/contact/">Contact WPCarePoint directly at contact@wpcarepoint.co.uk</a>.</p>
        </article>
      </main>`;

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(BOOKING_PAGE_DATA.metaTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(BOOKING_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${BOOKING_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${BOOKING_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${BOOKING_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${BOOKING_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(BOOKING_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(BOOKING_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(BOOKING_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(BOOKING_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildServicesHubPrerenderHtml(templateHtml: string): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: SERVICES_HUB_DATA.metaTitle,
        url: SERVICES_HUB_DATA.canonicalUrl,
        description: SERVICES_HUB_DATA.metaDescription,
        inLanguage: 'en-GB',
        isPartOf: {
          '@type': 'WebSite',
          name: 'WPCarePoint',
          url: 'https://wpcarepoint.co.uk/',
        },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: [
            ...SERVICES_HUB_DATA.coreTracksSection.tracks.map((track) => ({
              name: track.title,
              url: `https://wpcarepoint.co.uk${track.routePath}`,
            })),
            ...SERVICES_HUB_DATA.supportingExpertiseSection.items
              .filter((item) => Boolean(item.href) && !item.href?.includes('#'))
              .map((item) => ({
                name: item.title,
                url: `https://wpcarepoint.co.uk${item.href}`,
              })),
          ].map((entry, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: entry.name,
            url: entry.url,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Services',
            item: SERVICES_HUB_DATA.canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: SERVICES_HUB_DATA.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  });

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Services</span></nav>
        <article>
          <p>${escapeHtml(SERVICES_HUB_DATA.eyebrow)}</p>
          <h1>${escapeHtml(SERVICES_HUB_DATA.headline)}</h1>
          <p>${escapeHtml(SERVICES_HUB_DATA.description)}</p>
          <section>
            <h2>Five Core Service Categories</h2>
            <ul>${SERVICES_HUB_DATA.coreTracksSection.tracks
              .map(
                (t) =>
                  `<li><a href="${escapeHtml(t.routePath || '/services/')}">${escapeHtml(t.title)}</a>: ${escapeHtml(t.description)}</li>`
              )
              .join('')}</ul>
          </section>
          <section>
            <h2>Supporting Technical Expertise</h2>
            <ul>${SERVICES_HUB_DATA.supportingExpertiseSection.items
              .map(
                (item) =>
                  `<li>${item.href ? `<a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a>` : `<strong>${escapeHtml(item.title)}</strong>`}: ${escapeHtml(item.summary)}</li>`
              )
              .join('')}</ul>
          </section>
          <section>
            <h2>Services FAQ</h2>
            ${SERVICES_HUB_DATA.faqs
              .map(
                (f) =>
                  `<div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`
              )
              .join('')}
          </section>
          <section>
            <h2>Official Fiverr Portfolio &amp; Client Reviews</h2>
            <p><a href="${escapeHtml(FIVERR_PROOF_LINKS.portfolioUrl)}" target="_blank" rel="noopener noreferrer">Inspect Fiverr Portfolio (@hdhiren)</a> · <a href="${escapeHtml(FIVERR_PROOF_LINKS.profileUrl)}" target="_blank" rel="noopener noreferrer">Read Client Reviews on Fiverr</a></p>
          </section>
        </article>
      </main>`;

  return templateHtml
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(SERVICES_HUB_DATA.metaTitle)}</title>`
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(SERVICES_HUB_DATA.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${SERVICES_HUB_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${SERVICES_HUB_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${SERVICES_HUB_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${SERVICES_HUB_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(SERVICES_HUB_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(SERVICES_HUB_DATA.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(SERVICES_HUB_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(SERVICES_HUB_DATA.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace(
      '</head>',
      `${buildWebpPreloadTag(SERVICES_HUB_DATA.heroImageUrl, '(max-width: 1024px) 100vw, 50vw', 1376)}\n  </head>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildAboutPrerenderHtml(templateHtml: string): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        name: ABOUT_PAGE_DATA.metaTitle,
        url: ABOUT_PAGE_DATA.canonicalUrl,
        description: ABOUT_PAGE_DATA.metaDescription,
        inLanguage: 'en-GB',
        mainEntity: {
          '@type': 'Organization',
          name: 'WPCarePoint',
          url: 'https://wpcarepoint.co.uk/',
          email: 'contact@wpcarepoint.co.uk',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Robert Denholm House, Bletchingley Road',
            addressLocality: 'Nutfield',
            addressRegion: 'Surrey',
            postalCode: 'RH1 4HW',
            addressCountry: 'GB',
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'About',
            item: ABOUT_PAGE_DATA.canonicalUrl,
          },
        ],
      },
    ],
  });

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>About</span></nav>
        <article>
          <p>${escapeHtml(ABOUT_PAGE_DATA.eyebrow)}</p>
          <h1>${escapeHtml(ABOUT_PAGE_DATA.headline)}</h1>
          <p>${escapeHtml(ABOUT_PAGE_DATA.description)}</p>
          <section>
            <h2>${escapeHtml(ABOUT_PAGE_DATA.storySection.title)}</h2>
            ${ABOUT_PAGE_DATA.storySection.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </section>
          <section>
            <h2>${escapeHtml(ABOUT_PAGE_DATA.whatWeDoSection.title)}</h2>
            <ul>${ABOUT_PAGE_DATA.whatWeDoSection.tracks
              .map(
                (t) =>
                  `<li><a href="${escapeHtml(t.routePath || '/services/')}">${escapeHtml(t.title)}</a>: ${escapeHtml(t.description)}</li>`
              )
              .join('')}</ul>
          </section>
          <section>
            <h2>${escapeHtml(ABOUT_PAGE_DATA.valuesSection.title)}</h2>
            <ul>${ABOUT_PAGE_DATA.valuesSection.items
              .map(
                (v) =>
                  `<li><strong>${escapeHtml(v.title)}</strong>: ${escapeHtml(v.summary)}</li>`
              )
              .join('')}</ul>
          </section>
          <section>
            <h2>Official Fiverr Portfolio &amp; Reviews</h2>
            <p><a href="${escapeHtml(FIVERR_PROOF_LINKS.portfolioUrl)}" target="_blank" rel="noopener noreferrer">View Fiverr Portfolio</a> · <a href="${escapeHtml(FIVERR_PROOF_LINKS.profileUrl)}" target="_blank" rel="noopener noreferrer">Read Client Reviews</a></p>
          </section>
        </article>
      </main>`;

  return templateHtml
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(ABOUT_PAGE_DATA.metaTitle)}</title>`
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(ABOUT_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${ABOUT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${ABOUT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${ABOUT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${ABOUT_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(ABOUT_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(ABOUT_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(ABOUT_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(ABOUT_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace(
      '</head>',
      `${buildWebpPreloadTag(ABOUT_PAGE_DATA.heroImageUrl, '(max-width: 1024px) 100vw, 50vw', 1376)}\n  </head>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildSiteMapPrerenderHtml(templateHtml: string): string {
  const allEntries = SITE_MAP_PAGE_DATA.categories.flatMap((cat) => cat.entries);
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: SITE_MAP_PAGE_DATA.metaTitle,
        url: SITE_MAP_PAGE_DATA.canonicalUrl,
        description: SITE_MAP_PAGE_DATA.metaDescription,
        inLanguage: 'en-GB',
        isPartOf: {
          '@type': 'WebSite',
          name: 'WPCarePoint',
          url: 'https://wpcarepoint.co.uk/',
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: allEntries.length,
          itemListElement: allEntries.map((entry, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: entry.title,
            url: entry.canonicalUrl,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Site Map',
            item: SITE_MAP_PAGE_DATA.canonicalUrl,
          },
        ],
      },
    ],
  });

  const categoriesHtml = SITE_MAP_PAGE_DATA.categories
    .map(
      (cat) => `<section>
            <h2>${escapeHtml(cat.title)}</h2>
            <p>${escapeHtml(cat.description)}</p>
            <ul>${cat.entries
              .map(
                (entry) =>
                  `<li><a href="${escapeHtml(entry.routePath)}">${escapeHtml(entry.title)}</a>: ${escapeHtml(entry.summary)}</li>`
              )
              .join('')}</ul>
          </section>`
    )
    .join('\n          ');

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Site Map</span></nav>
        <article>
          <p>${escapeHtml(SITE_MAP_PAGE_DATA.eyebrow)}</p>
          <h1>${escapeHtml(SITE_MAP_PAGE_DATA.headline)}</h1>
          <p>${escapeHtml(SITE_MAP_PAGE_DATA.description)}</p>
          ${categoriesHtml}
        </article>
      </main>`;

  return templateHtml
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(SITE_MAP_PAGE_DATA.metaTitle)}</title>`
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(SITE_MAP_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${SITE_MAP_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${SITE_MAP_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${SITE_MAP_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${SITE_MAP_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(SITE_MAP_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(SITE_MAP_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(SITE_MAP_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(SITE_MAP_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildWhiteLabelPrerenderHtml(templateHtml: string): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: 'White-Label WordPress Support UK',
        serviceType: 'White-Label WordPress Maintenance & Agency Support',
        url: WHITE_LABEL_PAGE_DATA.canonicalUrl,
        description: WHITE_LABEL_PAGE_DATA.metaDescription,
        provider: {
          '@type': 'ProfessionalService',
          name: BRAND_INFO.name,
          url: 'https://wpcarepoint.co.uk/',
          email: BRAND_INFO.email,
        },
        areaServed: {'@type': 'Country', name: 'United Kingdom'},
      },
      {
        '@type': 'FAQPage',
        mainEntity: WHITE_LABEL_PAGE_DATA.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Services',
            item: 'https://wpcarepoint.co.uk/services/',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'White-Label WordPress Support UK',
            item: WHITE_LABEL_PAGE_DATA.canonicalUrl,
          },
        ],
      },
    ],
  });

  const rowsHtml = WHITE_LABEL_PAGE_DATA.volumeTiers
    .map(
      (row) =>
        `<tr><td>${escapeHtml(row.tier)}</td><td>${escapeHtml(row.sites)}</td><td>${escapeHtml(row.workflow)}</td><td>${escapeHtml(row.reporting)}</td><td>${escapeHtml(row.pricingLabel)}</td></tr>`
    )
    .join('');

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/services/">Services</a> / <span>White-Label Support</span></nav>
        <article>
          <p>${escapeHtml(WHITE_LABEL_PAGE_DATA.eyebrow)}</p>
          <h1>${escapeHtml(WHITE_LABEL_PAGE_DATA.headline)}</h1>
          <p>${escapeHtml(WHITE_LABEL_PAGE_DATA.description)}</p>
          <section>
            <h2>What every white-label WordPress partnership includes</h2>
            <ul>${WHITE_LABEL_PAGE_DATA.pillars.map((p) => `<li><strong>${escapeHtml(p.title)}</strong>: ${escapeHtml(p.summary)}</li>`).join('')}</ul>
          </section>
          <section>
            <h2>Structured for 3, 10, or 25+ client sites</h2>
            <div class="overflow-x-auto max-w-full">
              <table>
                <thead><tr><th>Partner Tier</th><th>Site Volume</th><th>Maintenance Workflow</th><th>Reporting</th><th>Pricing (GBP)</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </section>
          <section>
            <h2>Three steps from NDA to invisible delivery</h2>
            <ol>${WHITE_LABEL_PAGE_DATA.onboardingWorkflow.map((item) => `<li><strong>${escapeHtml(item.title)}</strong>: ${escapeHtml(item.summary)}</li>`).join('')}</ol>
            <h3>What your agency receives each month</h3>
            <ul>${WHITE_LABEL_PAGE_DATA.monthlyReportSections.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
            <p><a href="/blog/wordpress-maintenance-checklist-uk/">Inspect our full UK WordPress Maintenance Checklist</a></p>
          </section>
          <section>
            <h2>Agency Partner FAQ</h2>
            ${WHITE_LABEL_PAGE_DATA.faqs.map((f) => `<div><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></div>`).join('')}
          </section>
        </article>
      </main>`;

  return templateHtml
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(WHITE_LABEL_PAGE_DATA.metaTitle)}</title>`
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(WHITE_LABEL_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${WHITE_LABEL_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${WHITE_LABEL_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${WHITE_LABEL_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${WHITE_LABEL_PAGE_DATA.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(WHITE_LABEL_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(WHITE_LABEL_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(WHITE_LABEL_PAGE_DATA.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(WHITE_LABEL_PAGE_DATA.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildBlogIndexPrerenderHtml(
  templateHtml: string,
  posts: ParsedBlogPost[]
): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        name: 'WPCarePoint UK WordPress & WooCommerce Blog',
        url: BLOG_INDEX_META.canonicalUrl,
        description: BLOG_INDEX_META.metaDescription,
        inLanguage: 'en-GB',
        publisher: {
          '@type': 'ProfessionalService',
          name: 'WPCarePoint',
          url: 'https://wpcarepoint.co.uk/',
        },
        blogPost: posts.map((post) => ({
          '@type': 'BlogPosting',
          headline: post.title,
          url: post.canonicalUrl,
          datePublished: post.datePublished,
          dateModified: post.dateModified,
          description: post.description,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: BLOG_INDEX_META.canonicalUrl,
          },
        ],
      },
    ],
  });

  const postsHtml = posts
    .map(
      (post) => `<article>
            <p>${escapeHtml(post.category)} · ${escapeHtml(post.datePublished)} · ${escapeHtml(post.readingTime)}</p>
            <h2><a href="${escapeHtml(post.routePath)}">${escapeHtml(post.title)}</a></h2>
            <p>${escapeHtml(post.description)}</p>
          </article>`
    )
    .join('\n          ');

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Blog</span></nav>
        <header>
          <p>${escapeHtml(BLOG_INDEX_META.eyebrow)}</p>
          <h1>${escapeHtml(BLOG_INDEX_META.headline)}</h1>
          <p>${escapeHtml(BLOG_INDEX_META.description)}</p>
          <p><a href="/rss.xml">Subscribe via RSS (/rss.xml)</a></p>
        </header>
        <section>
          ${postsHtml}
        </section>
      </main>`;

  return templateHtml
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(BLOG_INDEX_META.metaTitle)}</title>`
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(BLOG_INDEX_META.metaDescription)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${BLOG_INDEX_META.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${BLOG_INDEX_META.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${BLOG_INDEX_META.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${BLOG_INDEX_META.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(BLOG_INDEX_META.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(BLOG_INDEX_META.metaDescription)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(BLOG_INDEX_META.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(BLOG_INDEX_META.metaDescription)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildBlogPostPrerenderHtml(
  templateHtml: string,
  post: ParsedBlogPost
): string {
  const jsonLd = serializeSafeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: post.title,
        description: post.description,
        url: post.canonicalUrl,
        inLanguage: 'en-GB',
        datePublished: post.datePublished,
        dateModified: post.dateModified,
        articleSection: post.category,
        author: {
          '@type': 'Organization',
          name: post.author,
          url: 'https://wpcarepoint.co.uk/about/',
        },
        publisher: {
          '@type': 'ProfessionalService',
          name: 'WPCarePoint',
          url: 'https://wpcarepoint.co.uk/',
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': post.canonicalUrl,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://wpcarepoint.co.uk/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: 'https://wpcarepoint.co.uk/blog/',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.metaTitle,
            item: post.canonicalUrl,
          },
        ],
      },
    ],
  });

  const blocksHtml = post.blocks
    .map((block) => {
      if (block.type === 'h2') {
        return `<h2 id="${escapeHtml(block.id)}">${escapeHtml(block.text)}</h2>`;
      }
      if (block.type === 'h3') {
        return `<h3 id="${escapeHtml(block.id)}">${escapeHtml(block.text)}</h3>`;
      }
      if (block.type === 'ul') {
        return `<ul>${block.items.map((item) => `<li>${renderInlineMarkdownHtml(item)}</li>`).join('')}</ul>`;
      }
      if (block.type === 'ol') {
        return `<ol>${block.items.map((item) => `<li>${renderInlineMarkdownHtml(item)}</li>`).join('')}</ol>`;
      }
      if (block.type === 'blockquote') {
        return `<blockquote>${block.lines.map((line) => `<p>${renderInlineMarkdownHtml(line)}</p>`).join('')}</blockquote>`;
      }
      if (block.type === 'table') {
        const thead = `<thead><tr>${block.headers.map((h) => `<th scope="col">${renderInlineMarkdownHtml(h)}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${block.rows.map((row) => `<tr>${row.map((cell) => `<td>${renderInlineMarkdownHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>`;
        return `<div class="overflow-x-auto max-w-full"><table>${thead}${tbody}</table></div>`;
      }
      return `<p>${renderInlineMarkdownHtml(block.text)}</p>`;
    })
    .join('\n          ');

  const summaryHtml = post.summaryAnswer
    ? `<section aria-label="Quick Answer"><h2>Quick Answer</h2><p>${escapeHtml(post.summaryAnswer)}</p></section>`
    : '';
  const companionHtml =
    post.companionPostPath && post.companionPostLabel
      ? `<p><a href="${escapeHtml(post.companionPostPath)}">${escapeHtml(post.companionPostLabel)}</a></p>`
      : '';

  const prerenderBody = `<main>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog/">Blog</a> / <span>${escapeHtml(post.category)}</span></nav>
        <article>
          <p>${escapeHtml(post.category)} · ${escapeHtml(post.datePublished)} · ${escapeHtml(post.readingTime)}</p>
          <h1>${escapeHtml(post.title)}</h1>
          <p>${escapeHtml(post.description)}</p>
          ${summaryHtml}
          ${blocksHtml}
          ${companionHtml}
          <p><a href="${escapeHtml(post.relatedServicePath)}">${escapeHtml(post.relatedServiceLabel)}</a></p>
        </article>
      </main>`;

  return templateHtml
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(post.metaTitle)}</title>`
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(post.description)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${post.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="en-gb"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="en-gb" href="${post.canonicalUrl}" />`
    )
    .replace(
      /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/,
      `<link rel="alternate" hreflang="x-default" href="${post.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${post.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(post.metaTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(post.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(post.metaTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(post.description)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">${jsonLd}</script>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildRssXml(posts: ParsedBlogPost[]): string {
  const latestDate = posts[0]?.dateModified || '2026-12-08';
  const itemsXml = posts
    .map(
      (post) => `    <item>
      <title>${escapeHtml(post.title)}</title>
      <link>${escapeHtml(post.canonicalUrl)}</link>
      <guid isPermaLink="true">${escapeHtml(post.canonicalUrl)}</guid>
      <pubDate>${toRssPubDate(post.datePublished)}</pubDate>
      <category>${escapeHtml(post.category)}</category>
      <description>${escapeHtml(post.description)}</description>
    </item>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>WPCarePoint UK — WordPress &amp; WooCommerce Blog</title>
    <link>https://wpcarepoint.co.uk/blog/</link>
    <description>${escapeHtml(BLOG_INDEX_META.metaDescription)}</description>
    <language>en-gb</language>
    <lastBuildDate>${toRssPubDate(latestDate)}</lastBuildDate>
    <atom:link href="https://wpcarepoint.co.uk/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;
}

function buildNotFoundPrerenderHtml(templateHtml: string): string {
  const title = 'Page Not Found (404) | WPCarePoint';
  const description =
    'The requested page could not be found on WPCarePoint. Explore our UK web development, WooCommerce, Website Care, and SEO services.';
  const prerenderBody = `<main>
        <article>
          <h1>The page you requested could not be found.</h1>
          <p>This URL is not an active page on WPCarePoint. Return to our <a href="/">homepage</a>, browse <a href="/services/">all services</a>, or <a href="/contact/">contact us by email</a>.</p>
        </article>
      </main>`;

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
      '<meta name="robots" content="noindex, nofollow" />'
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(description)}" />`
    )
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/g, '')
    .replace(/<link\s+rel="alternate"[\s\S]*?\/>\s*/g, '')
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>\s*/g, '')
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"${escapeHtml(title)}"}</script>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildAdminPrerenderHtml(templateHtml: string): string {
  const title = 'WPCarePoint Admin | Restricted Workspace';
  const description =
    'Restricted internal administration workspace for WPCarePoint UK. Authentication required.';
  const prerenderBody = `<main>
        <section>
          <h1>WPCarePoint Admin</h1>
          <p>Restricted administration workspace. Authorised sign-in is required to view or modify workspace data.</p>
          <p><a href="/">Return to WPCarePoint homepage</a></p>
        </section>
      </main>`;

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
      '<meta name="robots" content="noindex, nofollow" />'
    )
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(description)}" />`
    )
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>\s*/g, '')
    .replace(/<link\s+rel="alternate"[\s\S]*?\/>\s*/g, '')
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>\s*/g, '')
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`
    )
    .replace(
      /<script(?:\s+id="[^"]*")?\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="wpc-route-jsonld" type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"${escapeHtml(title)}"}</script>`
    )
    .replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
}

function buildCanonicalSitemapXml(
  serviceConfigs: DedicatedServicePageConfig[],
  blogPosts: ParsedBlogPost[]
): string {
  const defaultLastmod = '2026-12-10';
  const latestBlogLastmod = blogPosts[0]?.dateModified || defaultLastmod;
  const urls: Array<{
    loc: string;
    lastmod: string;
    changefreq: string;
    priority: string;
  }> = [
    {
      loc: 'https://wpcarepoint.co.uk/',
      lastmod: defaultLastmod,
      changefreq: 'weekly',
      priority: '1.0',
    },
    {
      loc: SERVICES_HUB_DATA.canonicalUrl,
      lastmod: defaultLastmod,
      changefreq: 'weekly',
      priority: '0.9',
    },
    {
      loc: ABOUT_PAGE_DATA.canonicalUrl,
      lastmod: defaultLastmod,
      changefreq: 'monthly',
      priority: '0.8',
    },
    {
      loc: BOOKING_PAGE_DATA.canonicalUrl,
      lastmod: defaultLastmod,
      changefreq: 'weekly',
      priority: '0.8',
    },
    {
      loc: CONTACT_PAGE_DATA.canonicalUrl,
      lastmod: defaultLastmod,
      changefreq: 'monthly',
      priority: '0.8',
    },
    {
      loc: WHITE_LABEL_PAGE_DATA.canonicalUrl,
      lastmod: defaultLastmod,
      changefreq: 'monthly',
      priority: '0.9',
    },
    {
      loc: BLOG_INDEX_META.canonicalUrl,
      lastmod: latestBlogLastmod,
      changefreq: 'weekly',
      priority: '0.8',
    },
    {
      loc: SITE_MAP_PAGE_DATA.canonicalUrl,
      lastmod: defaultLastmod,
      changefreq: 'monthly',
      priority: '0.5',
    },
    ...serviceConfigs.map((cfg) => ({
      loc: cfg.canonicalUrl,
      lastmod: defaultLastmod,
      changefreq: 'monthly',
      priority:
        cfg.routePath === '/wordpress-speed-optimisation/' ||
        cfg.routePath === '/services/website-development/' ||
        cfg.routePath === '/services/ecommerce-development/' ||
        cfg.routePath === '/services/ai-business-automation/' ||
        cfg.routePath === '/services/website-care-support/' ||
        cfg.routePath === '/services/ai-search-optimisation/'
          ? '0.9'
          : '0.8',
    })),
    ...blogPosts.map((post) => ({
      loc: post.canonicalUrl,
      lastmod: post.dateModified,
      changefreq: 'monthly',
      priority: '0.7',
    })),
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${escapeHtml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function buildWebpPreloadTag(
  imageUrl: string,
  sizes: string,
  fullWidth: number
): string {
  if (imageUrl.startsWith('/src/assets/images/') && imageUrl.endsWith('.jpg')) {
    const base = escapeHtml(imageUrl.slice(0, -4));
    const srcSet = `${base}-420.webp 420w, ${base}-800.webp 800w, ${base}.webp ${fullWidth}w`;
    return `    <link rel="preload" as="image" type="image/webp" imagesrcset="${srcSet}" imagesizes="${escapeHtml(sizes)}" fetchpriority="high" />`;
  }
  return `    <link rel="preload" as="image" href="${escapeHtml(imageUrl)}" fetchpriority="high" />`;
}

function injectFontPreloads(html: string, fontHrefs: string[]): string {
  const unique = [...new Set(fontHrefs.filter(Boolean))];
  if (unique.length === 0) return html;
  const tags = unique
    .map(
      (href) =>
        `    <link rel="preload" as="font" type="font/woff2" crossorigin href="/${href}" />`
    )
    .join('\n');
  return html.replace('</head>', `${tags}\n  </head>`);
}

function injectModulePreloads(html: string, hrefs: string[]): string {
  const unique = [...new Set(hrefs.filter(Boolean))].filter(
    (href) => !html.includes(`href="/${href}"`)
  );
  if (unique.length === 0) return html;
  const tags = unique
    .map((href) => `    <link rel="modulepreload" crossorigin href="/${href}" />`)
    .join('\n');
  return html.replace('</head>', `${tags}\n  </head>`);
}

export default defineConfig(({command}) => {
  if (command === 'build' && process.env.NODE_ENV !== 'production') {
    process.env.NODE_ENV = 'production';
  }

  const chunkByName = new Map<string, string>();
  const primaryFontFiles: string[] = [];

  return {
    define:
      command === 'build'
        ? {'process.env.NODE_ENV': JSON.stringify('production')}
        : undefined,
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (
              id.includes('node_modules/firebase/') ||
              id.includes('node_modules/@firebase/')
            ) {
              return 'firebase-vendor';
            }
            if (id.includes('node_modules/lucide-react/')) {
              return 'ui-icons';
            }
            if (
              id.includes('src/components/ui/SectionHeading') ||
              id.includes('src/components/ui/ScrollReveal') ||
              id.includes('src/components/ui/FaqAccordion') ||
              id.includes('src/components/ui/CtaSection') ||
              id.includes('src/components/ui/BorderBeam') ||
              id.includes('src/components/ui/SpotlightCard') ||
              id.includes('src/components/ui/InteractiveTiltFrame') ||
              id.includes('src/components/ui/AnimatedCopyButton') ||
              id.includes('src/utils/responsiveImage')
            ) {
              return 'ui-shared';
            }
            return undefined;
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-assets-and-prerender-seo',
        apply: 'build',
        generateBundle(_options, bundle) {
          chunkByName.clear();
          primaryFontFiles.length = 0;
          for (const [fileName, output] of Object.entries(bundle)) {
            if (output.type === 'chunk') {
              chunkByName.set(output.name, fileName);
            } else if (
              fileName.endsWith('.woff2') &&
              (fileName.includes('plus-jakarta-sans-latin-') ||
                fileName.includes('dm-sans-latin-')) &&
              !fileName.includes('latin-ext')
            ) {
              primaryFontFiles.push(fileName);
            }
          }
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcImages = path.resolve(__dirname, 'src/assets/images');
          const distImages = path.resolve(distDir, 'src/assets/images');
          if (fs.existsSync(distDir) && fs.existsSync(srcImages)) {
            fs.cpSync(srcImages, distImages, {recursive: true, force: true});
          }

          const indexHtmlPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexHtmlPath)) {
            return;
          }
          const rawTemplate = injectFontPreloads(
            fs.readFileSync(indexHtmlPath, 'utf-8'),
            primaryFontFiles
          );
          const basePreloads = [
            chunkByName.get('react-vendor') || '',
            chunkByName.get('ui-icons') || '',
          ];
          const sharedPreloads = [
            ...basePreloads,
            chunkByName.get('ui-shared') || '',
          ];

          // 1. Pre-render semantic HTML inside dist/index.html (with homepage route chunk preloads; Tier 2 studio photo is lazy-loaded below the fold)
          const homePreloaded = injectModulePreloads(rawTemplate, [
            ...sharedPreloads,
            chunkByName.get('HomePageView') || '',
          ]);
          const homeHtml = homePreloaded.replace(
            '<div id="root"></div>',
            `<div id="root">${buildHomePrerenderBody()}</div>`
          );
          fs.writeFileSync(indexHtmlPath, homeHtml, 'utf-8');

          // 2. Emit dedicated HTTP-200 static HTML for all 10 /services/* pages
          const servicesOutDir = path.join(distDir, 'services');
          fs.mkdirSync(servicesOutDir, {recursive: true});
          const dedicatedServiceSlugs: Array<{
            slug: string;
            dataChunk: 'dedicatedServicePagesData' | 'supportingServicePagesData';
            config: DedicatedServicePageConfig;
          }> = [
            {
              slug: 'website-development',
              dataChunk: 'dedicatedServicePagesData',
              config: WEBSITE_DEVELOPMENT_PAGE_DATA,
            },
            {
              slug: 'ecommerce-development',
              dataChunk: 'dedicatedServicePagesData',
              config: ECOMMERCE_DEVELOPMENT_PAGE_DATA,
            },
            {
              slug: 'ai-business-automation',
              dataChunk: 'dedicatedServicePagesData',
              config: AI_AUTOMATION_PAGE_DATA,
            },
            {
              slug: 'website-care-support',
              dataChunk: 'dedicatedServicePagesData',
              config: WEBSITE_CARE_SUPPORT_PAGE_DATA,
            },
            {
              slug: 'ai-search-optimisation',
              dataChunk: 'dedicatedServicePagesData',
              config: AI_SEARCH_OPTIMISATION_PAGE_DATA,
            },
            {
              slug: 'search-engine-optimisation',
              dataChunk: 'supportingServicePagesData',
              config: SEARCH_ENGINE_OPTIMISATION_PAGE_DATA,
            },
            {
              slug: 'custom-web-solutions-integrations',
              dataChunk: 'supportingServicePagesData',
              config: CUSTOM_WEB_SOLUTIONS_PAGE_DATA,
            },
            {
              slug: 'ai-powered-website-development',
              dataChunk: 'supportingServicePagesData',
              config: AI_POWERED_WEBSITE_DEV_PAGE_DATA,
            },
            {
              slug: 'branding-brand-identity',
              dataChunk: 'supportingServicePagesData',
              config: BRANDING_IDENTITY_PAGE_DATA,
            },
            {
              slug: 'digital-marketing-online-growth',
              dataChunk: 'supportingServicePagesData',
              config: DIGITAL_MARKETING_GROWTH_PAGE_DATA,
            },
          ];

          const serviceDetailTemplate = injectModulePreloads(rawTemplate, [
            ...sharedPreloads,
            chunkByName.get('DedicatedServicePage') || '',
          ]);

          for (const entry of dedicatedServiceSlugs) {
            const pageDir = path.join(servicesOutDir, entry.slug);
            fs.mkdirSync(pageDir, {recursive: true});
            const pagePreloaded = injectModulePreloads(serviceDetailTemplate, [
              chunkByName.get(entry.dataChunk) || '',
            ]);
            const pageHtml = buildDedicatedServicePrerenderHtml(
              pagePreloaded,
              entry.config
            );
            fs.writeFileSync(path.join(pageDir, 'index.html'), pageHtml, 'utf-8');
          }

          // 3. Emit dedicated HTTP-200 static HTML for /wordpress-speed-optimisation/
          const speedDir = path.join(distDir, 'wordpress-speed-optimisation');
          fs.mkdirSync(speedDir, {recursive: true});
          const speedPreloaded = injectModulePreloads(serviceDetailTemplate, [
            chunkByName.get('dedicatedServicePagesData') || '',
          ]);
          const speedHtml = buildDedicatedServicePrerenderHtml(
            speedPreloaded,
            WP_SPEED_OPTIMISATION_PAGE_DATA
          );
          fs.writeFileSync(path.join(speedDir, 'index.html'), speedHtml, 'utf-8');

          // 4. Emit dedicated HTTP-200 static HTML for /contact/, /services/ Hub, and /about/
          const contactDir = path.join(distDir, 'contact');
          fs.mkdirSync(contactDir, {recursive: true});
          fs.writeFileSync(
            path.join(contactDir, 'index.html'),
            buildContactPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...sharedPreloads,
                chunkByName.get('ContactPageView') || '',
              ])
            ),
            'utf-8'
          );

          const bookingDir = path.join(distDir, 'book-appointment');
          fs.mkdirSync(bookingDir, {recursive: true});
          fs.writeFileSync(
            path.join(bookingDir, 'index.html'),
            buildBookAppointmentPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...sharedPreloads,
                chunkByName.get('BookAppointmentPageView') || '',
              ])
            ),
            'utf-8'
          );

          fs.writeFileSync(
            path.join(servicesOutDir, 'index.html'),
            buildServicesHubPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...sharedPreloads,
                chunkByName.get('ServicesHubView') || '',
              ])
            ),
            'utf-8'
          );

          const aboutDir = path.join(distDir, 'about');
          fs.mkdirSync(aboutDir, {recursive: true});
          fs.writeFileSync(
            path.join(aboutDir, 'index.html'),
            buildAboutPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...sharedPreloads,
                chunkByName.get('AboutPageView') || '',
              ])
            ),
            'utf-8'
          );

          const siteMapDir = path.join(distDir, 'site-map');
          fs.mkdirSync(siteMapDir, {recursive: true});
          fs.writeFileSync(
            path.join(siteMapDir, 'index.html'),
            buildSiteMapPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...sharedPreloads,
                chunkByName.get('SiteMapPageView') || '',
              ])
            ),
            'utf-8'
          );

          const whiteLabelDir = path.join(distDir, 'white-label-wordpress-support-uk');
          fs.mkdirSync(whiteLabelDir, {recursive: true});
          fs.writeFileSync(
            path.join(whiteLabelDir, 'index.html'),
            buildWhiteLabelPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...sharedPreloads,
                chunkByName.get('WhiteLabelPageView') || '',
              ])
            ),
            'utf-8'
          );

          // 4b. Emit Markdown-driven /blog/ index and /blog/<slug>/ static HTML
          const blogPosts = loadBlogPostsFromDisk();
          const blogDir = path.join(distDir, 'blog');
          fs.mkdirSync(blogDir, {recursive: true});
          fs.writeFileSync(
            path.join(blogDir, 'index.html'),
            buildBlogIndexPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...sharedPreloads,
                chunkByName.get('BlogIndexView') || '',
              ]),
              blogPosts
            ),
            'utf-8'
          );

          const blogPostTemplate = injectModulePreloads(rawTemplate, [
            ...sharedPreloads,
            chunkByName.get('BlogPostView') || '',
          ]);
          for (const post of blogPosts) {
            const postDir = path.join(blogDir, post.slug);
            fs.mkdirSync(postDir, {recursive: true});
            fs.writeFileSync(
              path.join(postDir, 'index.html'),
              buildBlogPostPrerenderHtml(blogPostTemplate, post),
              'utf-8'
            );
          }

          // 5. Emit dedicated noindex 404.html and private /69admin/ entry HTML
          fs.writeFileSync(
            path.join(distDir, '404.html'),
            buildNotFoundPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...basePreloads,
                chunkByName.get('NotFoundPageView') || '',
              ])
            ),
            'utf-8'
          );

          const adminDir = path.join(distDir, '69admin');
          fs.mkdirSync(adminDir, {recursive: true});
          fs.writeFileSync(
            path.join(adminDir, 'index.html'),
            buildAdminPrerenderHtml(
              injectModulePreloads(rawTemplate, [
                ...basePreloads,
                chunkByName.get('AdminDashboard') || '',
              ])
            ),
            'utf-8'
          );

          // 6. Generate canonical sitemap.xml (with per-URL lastmod) & rss.xml and keep public/ in sync
          const publicDir = path.resolve(__dirname, 'public');
          const sitemapXml = buildCanonicalSitemapXml(
            [
              ...dedicatedServiceSlugs.map((s) => s.config),
              WP_SPEED_OPTIMISATION_PAGE_DATA,
            ],
            blogPosts
          );
          fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
          if (fs.existsSync(publicDir)) {
            fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8');
          }

          const rssXml = buildRssXml(blogPosts);
          fs.writeFileSync(path.join(distDir, 'rss.xml'), rssXml, 'utf-8');
          if (fs.existsSync(publicDir)) {
            fs.writeFileSync(path.join(publicDir, 'rss.xml'), rssXml, 'utf-8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
