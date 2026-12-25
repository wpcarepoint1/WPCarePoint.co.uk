/**
 * WPCarePoint Customer Account Portal & Affiliate Decommission Verification Tests
 * Task: WPCP-P2.69-V02
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACCOUNT_DASHBOARD_ROUTE,
  ACCOUNT_SECTIONS,
  getWpcarepointServiceOfferings,
  isValidCountryCode,
  isValidHttpUrl,
  normaliseCountryCode,
  parseAccountSection,
  sanitizeReturnPath,
  validateCustomerProfileDraft,
} from '../accountHelpers';
import {
  AccountServiceError,
  buildOAuthRedirectUrl,
  createAccountService,
} from '../accountService';
import {
  getSupabaseClient,
  getSupabaseConfigStatus,
  resetSupabaseClientCache,
} from '../supabaseClient';

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`  PASS  ${name}`);
    })
    .catch((err) => {
      failed += 1;
      console.error(`  FAIL  ${name}`);
      console.error(err);
    });
}

function collectFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

async function run(): Promise<void> {
  console.log('\nWPCP-P2.69-V02 Customer Account & Affiliate Removal Verification\n');

  await test('exposes only overview, profile, and services dashboard sections', () => {
    assert.deepEqual([...ACCOUNT_SECTIONS], ['overview', 'profile', 'services']);
    assert.equal(parseAccountSection('?section=overview'), 'overview');
    assert.equal(parseAccountSection('?section=profile'), 'profile');
    assert.equal(parseAccountSection('?section=services'), 'services');
    assert.equal(parseAccountSection('?section=affiliate'), 'overview');
    assert.equal(parseAccountSection('?section=admin'), 'overview');
    assert.equal(parseAccountSection(''), 'overview');
  });

  await test('sanitizeReturnPath allows only safe /account/ sections and rejects affiliate/admin/open redirects', () => {
    assert.equal(sanitizeReturnPath('/account/'), '/account/');
    assert.equal(sanitizeReturnPath('/account?section=profile'), '/account/?section=profile');
    assert.equal(sanitizeReturnPath('/account/?section=services'), '/account/?section=services');
    assert.equal(sanitizeReturnPath('/account/?section=affiliate'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('/account/affiliate/'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('/account/affiliate/dashboard/'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('/affiliate/'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('/69admin/'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('/69admin/?tab=leads'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('//evil.example/account/'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('https://evil.example/account/'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('javascript:alert(1)'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('/account/\nSet-Cookie:x=1'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(sanitizeReturnPath('/account\\foo'), ACCOUNT_DASHBOARD_ROUTE);
    assert.equal(buildOAuthRedirectUrl('/account/affiliate/'), '/login/?returnTo=%2Faccount%2F');
  });

  await test('validates customer profile drafts, country codes, and URLs', () => {
    assert.equal(normaliseCountryCode(' gb '), 'GB');
    assert.equal(isValidCountryCode('GB'), true);
    assert.equal(isValidCountryCode('GBR'), false);
    assert.equal(isValidHttpUrl('https://example.co.uk'), true);
    assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpUrl(''), true);

    const valid = validateCustomerProfileDraft({
      fullName: 'Alex Smith',
      countryCode: 'gb',
      companyName: 'Smith Digital Ltd',
      websiteUrl: 'https://smithdigital.co.uk',
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.value?.countryCode, 'GB');

    const invalid = validateCustomerProfileDraft({
      fullName: 'A',
      countryCode: '123',
      companyName: 'x'.repeat(161),
      websiteUrl: 'ftp://example.com',
    });
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.fullName);
    assert.ok(invalid.errors.countryCode);
    assert.ok(invalid.errors.companyName);
    assert.ok(invalid.errors.websiteUrl);
  });

  await test('returns genuine WPCarePoint service offerings without affiliate items', () => {
    const offerings = getWpcarepointServiceOfferings();
    assert.ok(offerings.length >= 5);
    for (const item of offerings) {
      assert.ok(item.title.length > 0);
      assert.ok(item.href.startsWith('/'));
      assert.equal(/affiliate/i.test(`${item.title} ${item.href}`), false);
    }
  });

  await test('supabase client stays lazy and never throws when unconfigured', () => {
    resetSupabaseClientCache();
    const status = getSupabaseConfigStatus();
    assert.equal(status.configured, false);
    assert.equal(getSupabaseClient(), null);
    assert.deepEqual(status.missingVars, ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']);
  });

  await test('accountService rejects invalid inputs with AccountServiceError and calls only customer RPCs', async () => {
    const rpcCalls: string[] = [];
    const mockClient = {
      rpc: async (name: string) => {
        rpcCalls.push(name);
        return {
          data: {
            user_id: '11111111-1111-4111-8111-111111111111',
            email: 'customer@example.co.uk',
            full_name: 'Alex Smith',
            account_type: 'customer',
            account_status: 'active',
            country_code: 'GB',
            company_name: 'Smith Digital Ltd',
            website_url: 'https://smithdigital.co.uk',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          error: null,
        };
      },
      auth: {
        signOut: async () => ({ error: null }),
      },
    } as unknown as Parameters<typeof createAccountService>[0];

    const svc = createAccountService(mockClient);
    const profile = await svc.ensureCustomerProfile('Alex Smith');
    assert.equal(profile.account_type, 'customer');
    await svc.updateCustomerProfile({
      fullName: 'Alex Smith',
      countryCode: 'GB',
      companyName: 'Smith Digital Ltd',
      websiteUrl: 'https://smithdigital.co.uk',
    });
    assert.deepEqual(rpcCalls, ['customer_ensure_profile', 'customer_update_profile']);

    await assert.rejects(
      () => svc.signInWithEmail('', ''),
      (err: unknown) => err instanceof AccountServiceError && err.code === 'validation_error',
    );
  });

  await test('affiliate module directory and account affiliate components are completely removed', () => {
    assert.equal(fs.existsSync(path.join(ROOT, 'src/features/affiliate')), false);
    const removedComponents = [
      'src/features/account/components/AccountAffiliateUnlockedPanel.tsx',
      'src/features/account/components/AffiliateApplicationPage.tsx',
      'src/features/account/components/AffiliateAttributionInsights.tsx',
      'src/features/account/components/AffiliateMarketingCentre.tsx',
      'src/features/account/components/ApprovedAffiliateDashboardRoute.tsx',
    ];
    for (const rel of removedComponents) {
      assert.equal(fs.existsSync(path.join(ROOT, rel)), false, `${rel} should be deleted`);
    }
  });

  await test('zero active affiliate references remain in application, server, public, or vite config', () => {
    const files = [
      ...collectFiles(path.join(ROOT, 'src')),
      ...collectFiles(path.join(ROOT, 'server')),
      ...collectFiles(path.join(ROOT, 'public')),
      path.join(ROOT, 'server.ts'),
      path.join(ROOT, 'vite.config.ts'),
    ];
    const allowedCleanupLines = (line: string): boolean => {
      // Explicit defensive removal of stale keys in App.tsx & tests in this file
      return (
        line.includes("removeItem('wpc_affiliate_") ||
        line.includes('document.cookie = `wpc_ref=;') ||
        line.includes('retired affiliate browser storage') ||
        line.includes('20261225000900_decommission_affiliate_programme.sql') ||
        line.includes('affiliate paths')
      );
    };

    const hits: string[] = [];
    for (const file of files) {
      const rel = path.relative(ROOT, file);
      if (rel === 'src/features/account/__tests__/account.test.ts') continue;
      const lines = fs.readFileSync(file, 'utf-8').split('\n');
      lines.forEach((line, idx) => {
        if (/affiliate|wpc_ref|wpc_affiliate/i.test(line) && !allowedCleanupLines(line)) {
          hits.push(`${rel}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
    assert.deepEqual(hits, [], `Unexpected affiliate references:\n${hits.join('\n')}`);
  });

  await test('forward-only decommission migration 000900 is safe, balanced, and preserves customer_profiles', () => {
    const migPath = path.join(
      ROOT,
      'supabase/migrations/20261225000900_decommission_affiliate_programme.sql',
    );
    const testPath = path.join(ROOT, 'supabase/tests/affiliate_decommission_test.sql');
    assert.equal(fs.existsSync(migPath), true);
    assert.equal(fs.existsSync(testPath), true);

    const sql = fs.readFileSync(migPath, 'utf-8');
    // Balanced dollar quotes
    assert.equal((sql.match(/\$\$/g) ?? []).length % 2, 0, 'Unbalanced $$ delimiters');
    assert.equal((sql.match(/\$fn\$/g) ?? []).length % 2, 0, 'Unbalanced $fn$ delimiters');

    // Non-destructive: no executable DROP TABLE statements
    const uncommented = sql
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    assert.equal(/\bDROP\s+TABLE\b/i.test(uncommented), false, 'Must not DROP live tables');

    // Revokes all 13 affiliate tables & RPCs
    const requiredTables = [
      'affiliate_settings',
      'affiliate_admins',
      'affiliates',
      'affiliate_clicks',
      'affiliate_referrals',
      'affiliate_payout_requests',
      'affiliate_balance_ledger',
      'affiliate_admin_audit_logs',
      'affiliate_applications',
      'affiliate_conversions',
      'affiliate_marketing_content',
      'affiliate_marketing_resources',
      'affiliate_campaigns',
    ];
    for (const table of requiredTables) {
      assert.ok(sql.includes(`'${table}'`), `Missing lockdown for ${table}`);
    }
    assert.ok(sql.includes('FORCE ROW LEVEL SECURITY'));
    assert.ok(sql.includes("customer_get_my_affiliate_status"));
    assert.ok(sql.includes("customer_submit_affiliate_application"));

    // Decouples customer_profiles cleanly and preserves customer RPCs
    assert.ok(sql.includes('customer_set_updated_at()'));
    assert.ok(sql.includes("app.customer_trusted_rpc"));
    assert.ok(sql.includes('GRANT EXECUTE ON FUNCTION public.customer_ensure_profile(text) TO authenticated'));
    assert.ok(sql.includes('GRANT EXECUTE ON FUNCTION public.customer_update_profile(text, text, text, text) TO authenticated'));

    // Historical migrations preserved intact
    assert.equal(
      fs.existsSync(path.join(ROOT, 'supabase/migrations/20261224000100_affiliate_foundation.sql')),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(ROOT, 'supabase/migrations/20261224000800_affiliate_marketing_toolkit.sql')),
      true,
    );
  });

  await test('preserves Decision #54 email-only /contact/ page', () => {
    const contactSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/contact/ContactPageView.tsx'),
      'utf-8',
    );
    assert.equal(/<form\b/i.test(contactSrc), false, '/contact/ must remain email-only');
  });

  console.log(`\nResults: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

void run();
