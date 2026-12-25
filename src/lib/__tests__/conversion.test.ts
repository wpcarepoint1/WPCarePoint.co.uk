import assert from 'node:assert/strict';
import {
  CONVERSION_EVENTS,
  buildFirstTouchFromLocation,
  classifySourceCategory,
  extractReferrerHost,
  mapPathToBookingContext,
  mapPathToCareBotService,
  normalizeLandingPath,
  sanitizeClientAttribution,
} from '../marketingAttribution';
import { CORE_SERVICE_TRACKS, HOMEPAGE_FAQS } from '../../data/homepageData';
import {
  BOOKING_SERVICE_OPTIONS,
  CONSULTATION_TRACKS,
} from '../../data/bookingPageData';
import { CAREBOT_SERVICE_OPTIONS } from '../../components/carebot/carebot.config';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error('       ', err instanceof Error ? err.message : String(err));
  }
}

console.log('WPCP-P2.70-V01 Conversion & Attribution Tests');

test('ignores legacy ?ref= parameter and classifies as direct', () => {
  const result = buildFirstTouchFromLocation({
    pathname: '/services/website-development',
    search: '?ref=legacy-param-code',
    referrer: '',
    hostname: 'wpcarepoint.co.uk',
  });
  assert.ok(result);
  assert.equal(result.sourceCategory, 'direct');
  assert.equal(result.landingPage, '/services/website-development/');
  assert.equal(result.utmSource, undefined);
  assert.equal(result.utmCampaign, undefined);
  assert.equal('ref' in result, false);
});

test('captures UTM campaign fields and classifies as campaign', () => {
  const result = buildFirstTouchFromLocation({
    pathname: '/',
    search: '?utm_source=linkedin&utm_medium=social&utm_campaign=uk_launch&ref=ignored',
    referrer: 'https://www.linkedin.com/feed/update/12345',
    hostname: 'wpcarepoint.co.uk',
  });
  assert.ok(result);
  assert.equal(result.sourceCategory, 'campaign');
  assert.equal(result.landingPage, '/');
  assert.equal(result.referrer, 'linkedin.com');
  assert.equal(result.utmSource, 'linkedin');
  assert.equal(result.utmMedium, 'social');
  assert.equal(result.utmCampaign, 'uk_launch');
});

test('classifies search engine referrers as organic_search (host only)', () => {
  const result = buildFirstTouchFromLocation({
    pathname: '/wordpress-speed-optimisation/',
    search: '',
    referrer: 'https://www.google.co.uk/search?q=wordpress+speed+surrey',
    hostname: 'wpcarepoint.co.uk',
  });
  assert.ok(result);
  assert.equal(result.sourceCategory, 'organic_search');
  assert.equal(result.referrer, 'google.co.uk');
});

test('drops same-host referrer and keeps direct traffic clean', () => {
  assert.equal(
    extractReferrerHost('https://wpcarepoint.co.uk/services/', 'www.wpcarepoint.co.uk'),
    undefined
  );
  assert.equal(
    classifySourceCategory({ referrerHost: undefined }),
    'direct'
  );
});

test('excludes private routes from landingPage normalization', () => {
  assert.equal(normalizeLandingPath('/69admin/'), undefined);
  assert.equal(normalizeLandingPath('/api/public/bookings'), undefined);
  assert.equal(normalizeLandingPath('/login/'), undefined);
  assert.equal(normalizeLandingPath('/account/'), undefined);
  assert.equal(normalizeLandingPath('//evil.example/path'), undefined);
  assert.equal(normalizeLandingPath('/contact'), '/contact/');
});

test('sanitizes invalid sourceCategory to unknown (never invents source)', () => {
  const sanitized = sanitizeClientAttribution({
    sourceCategory: 'unlisted_channel',
    landingPage: '/69admin/',
    referrer: 'javascript:alert(1)',
    utmSource: 'x'.repeat(200),
  });
  assert.ok(sanitized);
  assert.equal(sanitized.sourceCategory, 'unknown');
  assert.equal(sanitized.landingPage, undefined);
  assert.equal(sanitized.referrer, undefined);
  assert.equal(sanitized.utmSource?.length, 80);
});

test('mapPathToBookingContext always returns valid track IDs and service options', () => {
  const routes = [
    '/',
    '/services/website-development/',
    '/services/ecommerce-development/',
    '/services/ai-business-automation/',
    '/services/website-care-support/',
    '/services/ai-search-optimisation/',
    '/wordpress-speed-optimisation/',
    '/white-label-wordpress-support-uk/',
  ];
  const validTrackIds = new Set(CONSULTATION_TRACKS.map((t) => t.id));
  const validServices = new Set<string>(BOOKING_SERVICE_OPTIONS);

  for (const route of routes) {
    const hint = mapPathToBookingContext(route);
    assert.ok(validTrackIds.has(hint.trackId), `Invalid track for ${route}: ${hint.trackId}`);
    assert.ok(validServices.has(hint.service), `Invalid service for ${route}: ${hint.service}`);
  }
});

test('mapPathToCareBotService always returns valid CAREBOT_SERVICE_OPTIONS values', () => {
  const routes = [
    '/',
    '/services/website-development/',
    '/services/ecommerce-development/',
    '/services/ai-business-automation/',
    '/services/website-care-support/',
    '/services/ai-search-optimisation/',
    '/wordpress-speed-optimisation/',
    '/white-label-wordpress-support-uk/',
  ];
  const validServices = new Set(CAREBOT_SERVICE_OPTIONS);

  for (const route of routes) {
    const svc = mapPathToCareBotService(route);
    assert.ok(validServices.has(svc), `Invalid CareBot service for ${route}: ${svc}`);
  }
});

test('CORE_SERVICE_TRACKS carries factual conversion metadata mapped to valid booking options', () => {
  const validTrackIds = new Set(CONSULTATION_TRACKS.map((t) => t.id));
  const validServices = new Set<string>(BOOKING_SERVICE_OPTIONS);

  assert.equal(CORE_SERVICE_TRACKS.length, 5);
  for (const track of CORE_SERVICE_TRACKS) {
    assert.ok(track.bestFor && track.bestFor.length > 10, `Missing bestFor on ${track.id}`);
    assert.ok(
      track.problemsSolved && track.problemsSolved.length > 10,
      `Missing problemsSolved on ${track.id}`
    );
    assert.ok(
      track.bookingTrack && validTrackIds.has(track.bookingTrack),
      `Invalid bookingTrack on ${track.id}`
    );
    assert.ok(
      track.bookingService && validServices.has(track.bookingService),
      `Invalid bookingService on ${track.id}`
    );
  }
});

test('HOMEPAGE_FAQS contextual links are safe relative paths', () => {
  for (const faq of HOMEPAGE_FAQS) {
    if (faq.linkHref) {
      assert.ok(faq.linkLabel && faq.linkLabel.length > 3, `Missing linkLabel on ${faq.id}`);
      assert.ok(
        faq.linkHref.startsWith('/') && !faq.linkHref.startsWith('//'),
        `Unsafe linkHref on ${faq.id}: ${faq.linkHref}`
      );
      assert.ok(!faq.linkHref.includes('ref='), `Unexpected ref query in ${faq.id}`);
    }
  }
});

test('CONVERSION_EVENTS allowlist contains exact expected first-party events', () => {
  assert.deepEqual([...CONVERSION_EVENTS], [
    'hero_primary_cta',
    'service_cta',
    'booking_started',
    'booking_completed',
    'carebot_enquiry_submitted',
  ]);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
