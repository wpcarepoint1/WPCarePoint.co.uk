/**
 * WPCarePoint Unified Customer Account & Affiliate Entitlement Tests
 * Task: WPCP-P2.67-V01 (covers P2.66 + P2.67)
 *
 * Run via: npx tsx src/features/account/__tests__/account.test.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACCOUNT_AFFILIATE_ROUTE,
  ACCOUNT_AFFILIATE_SECTION_ROUTE,
  ACCOUNT_DASHBOARD_ROUTE,
  formatApplicationStatusLabel,
  formatChannelLabel,
  getWpcarepointServiceOfferings,
  parseAccountSection,
  sanitizeReturnPath,
  validateAffiliateApplicationDraft,
  validateCustomerProfileDraft,
} from '../accountHelpers';

let passed = 0;

function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// ---------------------------------------------------------------------------
// 1. Safe same-origin return URL validation
// ---------------------------------------------------------------------------
test('sanitizeReturnPath allows canonical customer account paths and redirects legacy dashboard alias', () => {
  assert.equal(sanitizeReturnPath('/account'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/account/'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/account/?section=affiliate'), ACCOUNT_AFFILIATE_SECTION_ROUTE);
  assert.equal(sanitizeReturnPath('/account/?section=profile'), '/account/?section=profile');
  assert.equal(sanitizeReturnPath('/account/?section=services'), '/account/?section=services');
  assert.equal(sanitizeReturnPath('/account/?section=overview'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/account/?section=evil&redirect=//x'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/account/affiliate'), ACCOUNT_AFFILIATE_ROUTE);
  assert.equal(sanitizeReturnPath('/account/affiliate/'), ACCOUNT_AFFILIATE_ROUTE);
  assert.equal(
    sanitizeReturnPath('/account/affiliate/dashboard'),
    ACCOUNT_AFFILIATE_SECTION_ROUTE,
  );
  assert.equal(
    sanitizeReturnPath('/account/affiliate/dashboard/'),
    ACCOUNT_AFFILIATE_SECTION_ROUTE,
  );
});

test('parseAccountSection accepts only canonical unified dashboard sections', () => {
  assert.equal(parseAccountSection('?section=overview'), 'overview');
  assert.equal(parseAccountSection('?section=profile'), 'profile');
  assert.equal(parseAccountSection('?section=services'), 'services');
  assert.equal(parseAccountSection('?section=affiliate'), 'affiliate');
  assert.equal(parseAccountSection('?section=ADMIN'), 'overview');
  assert.equal(parseAccountSection(''), 'overview');
  assert.equal(parseAccountSection(null), 'overview');
});

test('sanitizeReturnPath rejects open redirects, schemes, backslashes, and admin routes', () => {
  assert.equal(sanitizeReturnPath('https://evil.example/account/'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('//evil.example/account/'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/\\evil.example/account/'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('javascript:alert(1)'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('data:text/html,<script>x</script>'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/69admin/'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/69admin'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/l3054h4m/'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/account/unknown-subroute/'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath('/https://evil.example'), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath(null), ACCOUNT_DASHBOARD_ROUTE);
  assert.equal(sanitizeReturnPath(''), ACCOUNT_DASHBOARD_ROUTE);
});

// ---------------------------------------------------------------------------
// 2. Customer profile draft validation
// ---------------------------------------------------------------------------
test('validateCustomerProfileDraft accepts valid optional profile fields', () => {
  const res = validateCustomerProfileDraft({
    fullName: 'Amina Rahman',
    countryCode: 'gb',
    companyName: 'Example Studio Ltd',
    websiteUrl: 'https://example.co.uk',
  });
  assert.equal(res.valid, true);
  assert.equal(res.value?.countryCode, 'GB');
  assert.equal(res.value?.websiteUrl, 'https://example.co.uk');
});

test('validateCustomerProfileDraft rejects bad names, country codes, and non-http URLs', () => {
  const bad = validateCustomerProfileDraft({
    fullName: 'A',
    countryCode: 'ZZ',
    companyName: 'X'.repeat(161),
    websiteUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.fullName);
  assert.ok(bad.errors.countryCode);
  assert.ok(bad.errors.companyName);
  assert.ok(bad.errors.websiteUrl);
});

// ---------------------------------------------------------------------------
// 3. Affiliate application validation (mirrors DB market/country constraints)
// ---------------------------------------------------------------------------
test('validateAffiliateApplicationDraft accepts valid BDT (BD) and USD (GB) applications', () => {
  const bdt = validateAffiliateApplicationDraft({
    applicantName: 'Karim Ahmed',
    countryCode: 'BD',
    preferredMarket: 'BDT',
    websiteUrl: 'https://karimweb.example',
    promotionChannels: ['website_blog', 'youtube_video'],
    relevantExperience: 'Five years building WordPress websites for SMEs in Dhaka.',
    applicationReason: 'I would like to refer clients who need managed WordPress care.',
    termsAccepted: true,
  });
  assert.equal(bdt.valid, true);
  assert.equal(bdt.value?.preferredMarket, 'BDT');
  assert.equal(bdt.value?.countryCode, 'BD');

  const usd = validateAffiliateApplicationDraft({
    applicantName: 'Claire Bennett',
    countryCode: 'GB',
    preferredMarket: 'USD',
    websiteUrl: '',
    promotionChannels: ['agency_clients'],
    relevantExperience: 'Running a small digital consultancy advising UK retailers.',
    applicationReason: 'Partnering for WooCommerce performance and care referrals.',
    termsAccepted: true,
  });
  assert.equal(usd.valid, true);
  assert.equal(usd.value?.preferredMarket, 'USD');
});

test('validateAffiliateApplicationDraft rejects IN/PK/BD USD misuse and BDT outside BD', () => {
  for (const country of ['IN', 'PK', 'BD']) {
    const res = validateAffiliateApplicationDraft({
      applicantName: 'Test Applicant',
      countryCode: country,
      preferredMarket: 'USD',
      websiteUrl: '',
      promotionChannels: ['direct_network'],
      relevantExperience: 'Experienced WordPress freelancer advising business owners.',
      applicationReason: 'Interested in referring qualified engineering projects.',
      termsAccepted: true,
    });
    assert.equal(res.valid, false, `Expected USD + ${country} to fail`);
    assert.ok(res.errors.marketCountry);
  }

  const bdtNonBd = validateAffiliateApplicationDraft({
    applicantName: 'Test Applicant',
    countryCode: 'GB',
    preferredMarket: 'BDT',
    websiteUrl: '',
    promotionChannels: ['direct_network'],
    relevantExperience: 'Experienced WordPress freelancer advising business owners.',
    applicationReason: 'Interested in referring qualified engineering projects.',
    termsAccepted: true,
  });
  assert.equal(bdtNonBd.valid, false);
  assert.ok(bdtNonBd.errors.marketCountry);
});

test('validateAffiliateApplicationDraft requires terms, channels, valid URL, and text length', () => {
  const res = validateAffiliateApplicationDraft({
    applicantName: 'X',
    countryCode: 'GB',
    preferredMarket: 'USD',
    websiteUrl: 'ftp://invalid.example',
    promotionChannels: [],
    relevantExperience: 'short',
    applicationReason: 'short',
    termsAccepted: false,
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.applicantName);
  assert.ok(res.errors.websiteUrl);
  assert.ok(res.errors.promotionChannels);
  assert.ok(res.errors.relevantExperience);
  assert.ok(res.errors.applicationReason);
  assert.ok(res.errors.termsAccepted);
});

// ---------------------------------------------------------------------------
// 4. Genuine WPCarePoint Services Catalog & Labels
// ---------------------------------------------------------------------------
test('getWpcarepointServiceOfferings exposes real routes with zero invented prices', () => {
  const offerings = getWpcarepointServiceOfferings();
  assert.ok(offerings.length >= 10, 'Expected genuine core + specialist offerings');
  for (const item of offerings) {
    assert.ok(item.href.startsWith('/'), `Expected relative site route: ${item.href}`);
    assert.ok(!/[£$৳]\d/.test(item.title), 'No invented prices in titles');
    assert.ok(!/[£$৳]\d/.test(item.summary), 'No invented prices in summaries');
  }
  assert.equal(formatApplicationStatusLabel('pending_review').tone, 'amber');
  assert.equal(formatApplicationStatusLabel('resubmit_required').tone, 'amber');
  assert.equal(formatApplicationStatusLabel('resubmit_required').label, 'Resubmission Required');
  assert.equal(formatApplicationStatusLabel('approved').tone, 'green');
  assert.equal(formatApplicationStatusLabel('rejected').tone, 'red');
  assert.equal(formatApplicationStatusLabel('suspended').tone, 'red');
  assert.equal(formatApplicationStatusLabel('not_applied').tone, 'neutral');
  assert.equal(formatChannelLabel('website_blog'), 'Website or Blog');
});

test('validateAffiliateApplicationDraft enforces audienceDescription length bounds when provided', () => {
  const shortAudience = validateAffiliateApplicationDraft({
    applicantName: 'Claire Bennett',
    countryCode: 'GB',
    preferredMarket: 'USD',
    websiteUrl: 'https://example.co.uk',
    promotionChannels: ['website_blog'],
    audienceDescription: 'Too short',
    relevantExperience: 'Five years maintaining WordPress websites for UK SMEs.',
    applicationReason: 'I want to refer qualified clients needing ongoing support.',
    termsAccepted: true,
  });
  assert.equal(shortAudience.valid, false);
  assert.ok(shortAudience.errors.audienceDescription);

  const validAudience = validateAffiliateApplicationDraft({
    applicantName: 'Claire Bennett',
    countryCode: 'GB',
    preferredMarket: 'USD',
    websiteUrl: 'https://example.co.uk',
    promotionChannels: ['website_blog'],
    audienceDescription: 'Over 3,000 monthly UK small-business WordPress site owners.',
    relevantExperience: 'Five years maintaining WordPress websites for UK SMEs.',
    applicationReason: 'I want to refer qualified clients needing ongoing support.',
    termsAccepted: true,
  });
  assert.equal(validAudience.valid, true);
  assert.equal(
    validAudience.value?.audienceDescription,
    'Over 3,000 monthly UK small-business WordPress site owners.',
  );
});

// ---------------------------------------------------------------------------
// 5. Static Security & Governance Audit
// ---------------------------------------------------------------------------
test('account module & migration 000500 satisfy strict security invariants', () => {
  const root = process.cwd();
  const migrationPath = path.join(
    root,
    'supabase/migrations/20261224000500_customer_accounts_and_affiliate_applications.sql',
  );
  const sql = fs.readFileSync(migrationPath, 'utf-8');

  // Self-provisioning bypass explicitly revoked
  assert.match(
    sql,
    /REVOKE EXECUTE ON FUNCTION public\.affiliate_create_profile\(text, text\) FROM PUBLIC, anon, authenticated;/,
  );
  assert.match(
    sql,
    /REVOKE EXECUTE ON FUNCTION public\.affiliate_generate_referral_code\(text\) FROM PUBLIC, anon, authenticated;/,
  );
  // RLS enabled on both new tables
  assert.match(sql, /ALTER TABLE public\.customer_profiles ENABLE ROW LEVEL SECURITY;/);
  assert.match(sql, /ALTER TABLE public\.affiliate_applications ENABLE ROW LEVEL SECURITY;/);
  // SECURITY DEFINER routines pin search_path
  const definerCount = (sql.match(/SECURITY DEFINER/g) ?? []).length;
  const searchPathCount = (sql.match(/SET search_path = public, pg_temp/g) ?? []).length;
  assert.ok(definerCount >= 7);
  assert.ok(searchPathCount >= definerCount);
  // Balanced dollar quotes
  const dollarQuotes = (sql.match(/\$\$/g) ?? []).length;
  assert.equal(dollarQuotes % 2, 0, 'Unbalanced $$ delimiters in migration 000500');
  // No floating-point currency columns
  assert.ok(!/\b(real|double precision|float4|float8)\b/i.test(sql));
  // Applicant RPC does NOT return admin_internal_note or reviewed_by
  const statusRpcMatch = sql.match(
    /CREATE OR REPLACE FUNCTION public\.customer_get_my_affiliate_status[\s\S]*?\$\$;/,
  );
  assert.ok(statusRpcMatch);
  assert.ok(!statusRpcMatch[0].includes('v_app.admin_internal_note'));
  assert.ok(!statusRpcMatch[0].includes('v_app.reviewed_by'));

  // Scan src/features/account/ files for forbidden patterns
  const accountDir = path.join(root, 'src/features/account');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === '__tests__') continue;
        walk(full);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        files.push(full);
      }
    }
  };
  walk(accountDir);
  assert.ok(files.length >= 8);
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    assert.ok(!content.includes('SERVICE_ROLE_KEY'), `SERVICE_ROLE_KEY in ${file}`);
    assert.ok(!content.includes('dangerouslySetInnerHTML'), `dangerouslySetInnerHTML in ${file}`);
    assert.ok(!/\bwindow\.(alert|confirm|open)\(/.test(content), `window popup in ${file}`);
    assert.ok(!content.includes('sb_secret_'), `sb_secret_ in ${file}`);
  }

  // Admin URL stays /69admin — no /l3054h4m route introduced in server.ts or routeLoader.ts
  const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf-8');
  assert.ok(serverSrc.includes("const ADMIN_ROUTE_PATH = '/69admin/';"));
  assert.ok(!serverSrc.includes('/l3054h4m'));
  const loaderSrc = fs.readFileSync(path.join(root, 'src/routeLoader.ts'), 'utf-8');
  assert.ok(!loaderSrc.includes('/l3054h4m'));
});

test('migration 000600 and unified dashboard satisfy WPCP-P2.67-V01 invariants', () => {
  const root = process.cwd();
  const migrationPath = path.join(
    root,
    'supabase/migrations/20261224000600_unified_account_resubmission_workflow.sql',
  );
  const sql = fs.readFileSync(migrationPath, 'utf-8');

  // resubmit_required status & history chain
  assert.match(sql, /'resubmit_required'/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS audience_description/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS applicant_resubmission_instructions/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS previous_application_id uuid/);

  // Admin-only resubmission RPC + audit log + pinned search_path
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.affiliate_admin_request_resubmission\(/);
  assert.match(sql, /'application_resubmission_requested'/);
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.affiliate_admin_request_resubmission\(uuid, text, text\) FROM PUBLIC, anon;/,
  );
  assert.match(
    sql,
    /REVOKE EXECUTE ON FUNCTION public\.affiliate_create_profile\(text, text\) FROM PUBLIC, anon, authenticated;/,
  );

  // SECURITY DEFINER search_path discipline & balanced dollar quotes
  const definerCount = (sql.match(/SECURITY DEFINER/g) ?? []).length;
  const searchPathCount = (sql.match(/SET search_path = public, pg_temp/g) ?? []).length;
  assert.equal(definerCount, 4);
  assert.equal(searchPathCount, definerCount);
  assert.equal((sql.match(/\$\$/g) ?? []).length % 2, 0);
  assert.ok(!/\b(real|double precision|float4|float8)\b/i.test(sql));

  // Single-role customer invariant preserved everywhere in status RPC & zero internal note leak
  const statusRpcMatch = sql.match(
    /CREATE OR REPLACE FUNCTION public\.customer_get_my_affiliate_status[\s\S]*?\$\$;/,
  );
  assert.ok(statusRpcMatch);
  assert.match(statusRpcMatch[0], /'account_type', 'customer'/);
  assert.ok(!statusRpcMatch[0].includes('admin_internal_note'));
  assert.ok(!statusRpcMatch[0].includes('reviewed_by'));

  // Zero separate affiliate/partner/publisher account role created in 000600
  assert.ok(!/account_type\s*=\s*'(affiliate|partner|publisher)'/i.test(sql));

  // Backwards-compatible alias route and App.tsx must NOT mount standalone AffiliateDashboardPage
  const redirectSrc = fs.readFileSync(
    path.join(root, 'src/features/account/components/ApprovedAffiliateDashboardRoute.tsx'),
    'utf-8',
  );
  assert.ok(!redirectSrc.includes('AffiliateDashboardPage'));
  assert.ok(redirectSrc.includes('ACCOUNT_AFFILIATE_SECTION_ROUTE'));

  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf-8');
  assert.ok(!appSrc.includes('AffiliateDashboardPage'));

  // Unified CustomerDashboardPage mounts unlocked panel strictly when approved + active
  const dashSrc = fs.readFileSync(
    path.join(root, 'src/features/account/components/CustomerDashboardPage.tsx'),
    'utf-8',
  );
  assert.ok(dashSrc.includes('AccountAffiliateUnlockedPanel'));
  assert.ok(dashSrc.includes("affStatus === 'approved'"));
  assert.ok(dashSrc.includes('can_access_dashboard === true'));
  assert.ok(dashSrc.includes('is_active === true'));
});

console.log(`\nALL ${passed} ACCOUNT & APPLICATION TESTS PASSED.`);
