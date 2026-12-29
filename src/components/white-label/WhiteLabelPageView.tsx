import { useEffect } from 'react';
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { BRAND_INFO } from '../../data/homepageData';
import { STUDIO_IMAGES, buildImageObjectJsonLd } from '../../data/imageSeoData';
import { WHITE_LABEL_PAGE_DATA } from '../../data/whiteLabelPageData';
import { applyRouteSeo } from '../../utils/routeSeo';
import { BRAND_LOGO_ABSOLUTE_URL } from '../ui/BrandLogo';
import { CtaSection } from '../ui/CtaSection';
import { FaqAccordion } from '../ui/FaqAccordion';
import { ResponsivePicture } from '../ui/ResponsivePicture';

interface WhiteLabelPageViewProps {
  onNavigateHome: (hash?: string) => void;
  onNavigatePath: (path: string) => void;
}

export function WhiteLabelPageView({
  onNavigateHome,
  onNavigatePath,
}: WhiteLabelPageViewProps) {
  useEffect(() => {
    applyRouteSeo({
      title: WHITE_LABEL_PAGE_DATA.metaTitle,
      description: WHITE_LABEL_PAGE_DATA.metaDescription,
      canonicalUrl: WHITE_LABEL_PAGE_DATA.canonicalUrl,
      image: STUDIO_IMAGES.whiteLabelStudio,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Service',
            name: 'White-Label WordPress Support UK',
            serviceType: 'White-Label WordPress Maintenance & Agency Support',
            url: WHITE_LABEL_PAGE_DATA.canonicalUrl,
            description: WHITE_LABEL_PAGE_DATA.metaDescription,
            image: {
              '@id': `${WHITE_LABEL_PAGE_DATA.canonicalUrl}#primaryimage`,
            },
            provider: {
              '@type': 'ProfessionalService',
              name: BRAND_INFO.name,
              url: 'https://wpcarepoint.co.uk/',
              logo: BRAND_LOGO_ABSOLUTE_URL,
              email: BRAND_INFO.email,
            },
            areaServed: { '@type': 'Country', name: 'United Kingdom' },
          },
          buildImageObjectJsonLd(
            STUDIO_IMAGES.whiteLabelStudio,
            WHITE_LABEL_PAGE_DATA.canonicalUrl
          ),
          buildImageObjectJsonLd(
            STUDIO_IMAGES.wpSecurityLab,
            WHITE_LABEL_PAGE_DATA.canonicalUrl,
            {
              idSuffix: 'secondaryimage',
              representativeOfPage: false,
            }
          ),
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
      },
    });
  }, []);

  return (
    <>
      <section className="bg-white border-b border-[#dde6eb] pt-28 pb-16 lg:pt-36 lg:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-[0.1em] text-[#57626c]"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a
              href="/services/"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePath('/services/');
              }}
              className="inline-flex items-center min-h-[44px] sm:min-h-0 hover:text-[#00749c] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
            >
              Services
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#003b4f] font-semibold">White-Label Support</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#00749c]">
                {WHITE_LABEL_PAGE_DATA.eyebrow}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#003b4f] leading-[1.08]">
                {WHITE_LABEL_PAGE_DATA.headline}
              </h1>
              <p className="text-base sm:text-lg text-[#57626c] leading-relaxed">
                {WHITE_LABEL_PAGE_DATA.description}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <a
                  href={`mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
                    'White-Label Agency Partnership Enquiry'
                  )}`}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-full bg-[#00749c] hover:bg-[#00b2d4] text-white hover:text-[#003b4f] px-6 py-3 text-sm font-semibold transition-colors"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Request Sample Report &amp; Partner Terms</span>
                </a>
                <a
                  href="/services/website-care-support/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/services/website-care-support/');
                  }}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-full border border-[#b9ccd6] bg-white hover:border-[#00749c] px-5 py-3 text-sm font-semibold text-[#003b4f] transition-colors"
                >
                  <span>Direct Website Care Plans</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <ResponsivePicture
                asset={STUDIO_IMAGES.whiteLabelStudio}
                priority="eager"
                aspectClass="aspect-[16/10]"
                sizes="(max-width: 1024px) 100vw, 50vw"
                figureClassName="group relative rounded-3xl overflow-hidden border border-[#dde6eb] bg-[#eef3f6] shadow-[0_20px_44px_-24px_rgba(0,59,79,0.22)]"
                captionClassName="px-6 py-4 bg-white border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                withTilt
                withBeam
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f7f9fa] py-16 lg:py-24 border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
              Built For Agency Vetting
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#003b4f]">
              What every white-label WordPress partnership includes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHITE_LABEL_PAGE_DATA.pillars.map((pillar) => (
              <div
                key={pillar.index}
                className="rounded-3xl border border-[#dde6eb] bg-white p-7 space-y-3"
              >
                <span className="font-mono text-xs font-semibold text-[#00749c]">
                  {pillar.index}
                </span>
                <h3 className="font-display text-xl font-semibold text-[#003b4f]">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[#2e2e2e] leading-relaxed">
                  {pillar.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-24 border-b border-[#dde6eb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
              Partner Volume Ladder
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#003b4f]">
              Structured for 3, 10, or 25+ client sites
            </h2>
            <p className="text-sm sm:text-base text-[#57626c]">
              White-label rates are confirmed in GBP (£) after reviewing your client stack and hosting.
            </p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="White-label WordPress support volume tiers table"
            className="overflow-x-auto rounded-2xl border border-[#dde6eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00749c]"
          >
            <table className="w-full text-left border-collapse text-sm">
              <caption className="sr-only">
                WPCarePoint UK white-label WordPress support volume tiers
              </caption>
              <thead className="bg-[#003b4f] text-white">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">Partner Tier</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Site Volume</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Maintenance Workflow</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Reporting</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Pricing (GBP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dde6eb] bg-white">
                {WHITE_LABEL_PAGE_DATA.volumeTiers.map((row) => (
                  <tr key={row.tier} className="hover:bg-[#f7f9fa] transition-colors">
                    <td className="px-5 py-4 font-semibold text-[#003b4f] whitespace-nowrap">
                      {row.tier}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-[#00749c] whitespace-nowrap">
                      {row.sites}
                    </td>
                    <td className="px-5 py-4 text-[#2e2e2e]">{row.workflow}</td>
                    <td className="px-5 py-4 text-[#2e2e2e]">{row.reporting}</td>
                    <td className="px-5 py-4 font-semibold text-[#003b4f] whitespace-nowrap">
                      {row.pricingLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-3xl bg-[#003b4f] text-white p-7 sm:p-10 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[#5ce1f7]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>NDA &amp; Governance Safeguards</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm text-white/90">
              {WHITE_LABEL_PAGE_DATA.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 text-[#5ce1f7] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            <div className="lg:col-span-7 rounded-3xl border border-[#dde6eb] bg-[#f7f9fa] p-7 space-y-5">
              <div>
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  Agency Workflow
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#003b4f] mt-1">
                  Three steps from NDA to invisible delivery
                </h3>
              </div>
              <ol className="space-y-4">
                {WHITE_LABEL_PAGE_DATA.onboardingWorkflow.map((item) => (
                  <li key={item.step} className="flex items-start gap-3.5">
                    <span className="font-mono text-xs font-semibold text-[#00749c] pt-1 shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-base font-semibold text-[#003b4f]">{item.title}</p>
                      <p className="text-sm text-[#2e2e2e] mt-1 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-5 rounded-3xl border border-[#dde6eb] bg-white p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <ResponsivePicture
                  asset={STUDIO_IMAGES.wpSecurityLab}
                  priority="lazy"
                  aspectClass="aspect-[16/9]"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  figureClassName="group rounded-2xl overflow-hidden border border-[#e9eff2] bg-[#eef3f6]"
                  captionClassName="px-4 py-2.5 bg-[#f7f9fa] border-t border-[#e9eff2] text-xs font-medium text-[#57626c]"
                />
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
                  Monthly Client Report
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#003b4f]">
                  What your agency receives each month
                </h3>
                <ul className="space-y-2.5 text-sm text-[#2e2e2e]">
                  {WHITE_LABEL_PAGE_DATA.monthlyReportSections.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="h-4 w-4 text-[#00749c] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-4 border-t border-[#e9eff2]">
                <a
                  href="/blog/wordpress-maintenance-checklist-uk/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/blog/wordpress-maintenance-checklist-uk/');
                  }}
                  className="inline-flex items-center min-h-[44px] text-sm font-semibold text-[#00749c] hover:text-[#003b4f] underline underline-offset-4 transition-colors"
                >
                  Inspect our full UK WordPress Maintenance Checklist
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f7f9fa] py-16 lg:py-24 border-b border-[#dde6eb]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[#00749c]">
              Agency Partner FAQ
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#003b4f]">
              Common questions from UK studio &amp; agency leads
            </h2>
          </div>
          <FaqAccordion items={WHITE_LABEL_PAGE_DATA.faqs} />
        </div>
      </section>

      <CtaSection
        eyebrow="Start A Confidential Conversation"
        headline="Need a dependable UK WordPress team behind your agency?"
        description={`Email ${BRAND_INFO.email} with your site count for our sample report and NDA onboarding pack.`}
        mailtoSubject="White-Label WordPress Partnership Enquiry"
        primaryButtonLabel="Email Partner Desk"
        contactRouteHref="/contact/"
        contactRouteLabel="Visit Contact Page"
        onNavigatePath={onNavigatePath}
      />
    </>
  );
}
