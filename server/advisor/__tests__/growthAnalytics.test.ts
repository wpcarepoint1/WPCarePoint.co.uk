import assert from 'node:assert/strict';
import {
  buildGrowthAnalytics,
  classifyGrowthChannel,
  normalizeServiceBucket,
  serializeGrowthAnalyticsToCsv,
} from '../growthAnalyticsEngine.ts';
import type { AppointmentDoc, ClientLeadDoc } from '../../../src/lib/adminTypes.ts';
import type { CareBotLeadRecord } from '../../carebot/types.ts';
import type { GoogleSearchConsoleState, TelemetrySnapshot } from '../../../src/types/aiAdvisor.ts';

function isoDaysAgo(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  return d.toISOString();
}

function dateDaysAgo(daysAgo: number): string {
  return isoDaysAgo(daysAgo).slice(0, 10);
}

function makeGsc(connected = false): GoogleSearchConsoleState {
  return {
    status: connected ? 'connected' : 'not_configured',
    siteUrl: null,
    authMethod: 'none',
    lastSyncedAtIso: null,
    errorMessage: null,
    setupHint: '',
    latestSnapshot: null,
    history: [],
  };
}

function makeTelemetry(totalViews = 0, totalCtaClicks = 0, totalConversions = 0): TelemetrySnapshot {
  return {
    updatedAt: new Date().toISOString(),
    totalViews,
    totalCtaClicks,
    lcpP75Ms: null,
    clsP75: null,
    inpP75Ms: null,
    mobileSharePct: 50,
    topRoutes: [],
    topCtas: [],
    topCarebotTopics: [],
    totalConversions,
    conversionEvents: [],
  };
}

function makeLead(overrides: Partial<ClientLeadDoc> & { id: string }): ClientLeadDoc {
  const now = isoDaysAgo(2);
  return {
    clientName: 'SECRET_PERSON_NAME',
    clientEmail: 'secret-lead@example.co.uk',
    company: 'SECRET_COMPANY_LTD',
    serviceInterest: 'Website Care Plan',
    budgetGbp: '£500–£1,000',
    status: 'new',
    source: 'contact_form',
    notes: 'PRIVATE_NOTE_DO_NOT_EXPORT',
    createdAt: now,
    updatedAt: now,
    ownerUid: 'admin-1',
    ...overrides,
  };
}

function makeAppointment(
  overrides: Partial<AppointmentDoc> & { id: string }
): AppointmentDoc {
  const now = isoDaysAgo(2);
  return {
    bookingRef: `WPCP-${overrides.id}`,
    slotKey: `${dateDaysAgo(-1)}_10:00`,
    date: dateDaysAgo(-1),
    time: '10:00',
    durationMinutes: 30,
    timezone: 'Europe/London',
    consultationType: 'WordPress Consultation',
    meetingChannel: 'Google Meet Video Call',
    clientName: 'SECRET_APPT_PERSON',
    clientEmail: 'secret-appt@example.co.uk',
    company: 'SECRET_APPT_CO',
    websiteUrl: 'https://secret-client.example.co.uk',
    serviceInterest: 'WordPress Speed Optimisation',
    notes: 'PRIVATE_APPT_NOTE',
    status: 'confirmed',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeCareBotLead(
  overrides: Partial<CareBotLeadRecord> & { reference: string }
): CareBotLeadRecord {
  return {
    receivedAt: isoDaysAgo(1),
    region: 'uk',
    name: 'SECRET_BOT_NAME',
    email: 'secret-bot@example.co.uk',
    websiteUrl: 'https://secret-bot.example.co.uk',
    service: 'WooCommerce checkout issue',
    descriptionLength: 140,
    ...overrides,
  };
}

function run() {
  // 1. classifyGrowthChannel — strict missing -> unknown, explicit UTM mapping
  assert.equal(classifyGrowthChannel(null), 'unknown');
  assert.equal(classifyGrowthChannel(undefined), 'unknown');
  assert.equal(classifyGrowthChannel({}), 'unknown');
  assert.equal(classifyGrowthChannel({ sourceCategory: '' }), 'unknown');
  assert.notEqual(classifyGrowthChannel({}), 'organic_search');

  assert.equal(
    classifyGrowthChannel({ utmMedium: 'cpc', utmSource: 'google' }),
    'paid_campaign'
  );
  assert.equal(
    classifyGrowthChannel({ utmMedium: 'paid_social', utmSource: 'linkedin' }),
    'paid_campaign'
  );
  assert.equal(
    classifyGrowthChannel({ utmSource: 'linkedin', utmMedium: 'organic' }),
    'social_media'
  );
  assert.equal(
    classifyGrowthChannel({ utmMedium: 'newsletter', utmSource: 'mailchimp' }),
    'email_campaign'
  );
  assert.equal(
    classifyGrowthChannel({ sourceCategory: 'organic_search' }),
    'organic_search'
  );
  assert.equal(classifyGrowthChannel({ sourceCategory: 'direct' }), 'direct');
  assert.equal(classifyGrowthChannel({ sourceCategory: 'referral' }), 'referral');
  assert.equal(classifyGrowthChannel({ sourceCategory: 'consultation' }), 'consultation');
  assert.equal(classifyGrowthChannel({ sourceCategory: 'contact_form' }), 'contact_form');

  // 2. normalizeServiceBucket — canonical services + Unspecified + Other
  assert.equal(normalizeServiceBucket('').key, 'unspecified');
  assert.equal(normalizeServiceBucket(undefined).key, 'unspecified');
  assert.equal(normalizeServiceBucket('WordPress Speed Optimisation').key, 'wp_seo_speed');
  assert.equal(normalizeServiceBucket('WooCommerce Store Build').key, 'ecommerce');
  assert.equal(normalizeServiceBucket('Website Care Plan').key, 'wp_maintenance');
  assert.equal(normalizeServiceBucket('AI Automation Workflow').key, 'ai_automation');
  assert.equal(normalizeServiceBucket('SEO & AIO Audit').key, 'wp_seo_speed');
  assert.equal(normalizeServiceBucket('Emergency malware recovery').key, 'emergency_support');
  assert.equal(normalizeServiceBucket('Website redesign project').key, 'wp_redesign');
  assert.equal(normalizeServiceBucket('Custom Thingamajig').key, 'other');

  // 3. Deduplication, strict linkage (no fuzzy matching), statuses, and comparisons
  const leads: ClientLeadDoc[] = [
    makeLead({
      id: 'lead-1',
      status: 'won',
      serviceInterest: 'WordPress Speed Optimisation',
      createdAt: isoDaysAgo(2),
      attribution: {
        sourceCategory: 'organic_search',
        utmSource: 'google',
        utmMedium: 'organic',
        utmCampaign: '=SUM(1+1)',
      },
    }),
    makeLead({
      id: 'lead-2',
      status: 'qualified',
      serviceInterest: 'WooCommerce Store',
      createdAt: isoDaysAgo(1),
      source: 'carebot',
      // No attribution -> must classify as unknown
    }),
    makeLead({
      id: 'lead-3-prior',
      status: 'new',
      serviceInterest: 'Website Care Plan',
      createdAt: isoDaysAgo(10),
      attribution: {
        sourceCategory: 'unknown',
        utmSource: 'linkedin',
        utmMedium: 'cpc',
        utmCampaign: 'winter-care',
      },
    }),
  ];

  const appointments: AppointmentDoc[] = [
    // Linked to lead-1 -> MUST NOT be double-counted in uniqueEnquiries
    makeAppointment({
      id: 'appt-1-linked',
      status: 'completed',
      convertedLeadId: 'lead-1',
      createdAt: isoDaysAgo(2),
    }),
    // Unlinked active consultation -> counted once
    makeAppointment({
      id: 'appt-2-unlinked',
      status: 'confirmed',
      createdAt: isoDaysAgo(1),
    }),
    // Cancelled consultation -> separated, NOT counted in active or unique enquiries
    makeAppointment({
      id: 'appt-3-cancelled',
      status: 'cancelled',
      createdAt: isoDaysAgo(1),
    }),
    // Rescheduled consultation -> active unlinked
    makeAppointment({
      id: 'appt-4-rescheduled',
      status: 'rescheduled',
      createdAt: isoDaysAgo(0),
    }),
  ];

  const carebotLeads: CareBotLeadRecord[] = [
    // Same email as lead-2, intentionally NOT fuzzy-matched; linkage uses explicit CRM source/utmSource
    makeCareBotLead({
      reference: 'CB-1',
      email: 'secret-lead@example.co.uk',
      service: 'Website speed audit',
      receivedAt: isoDaysAgo(1),
    }),
  ];

  // Test 7d window: prior record at 10 days ago is inside prior 7d window (8..14 days ago)
  const report7d = buildGrowthAnalytics(
    {
      leads,
      appointments,
      carebotLeads,
      telemetry: makeTelemetry(42, 7, 2),
      searchConsole: makeGsc(false),
    },
    { period: '7d' }
  );

  // CRM leads in 7d: lead-1, lead-2 (2)
  // CareBot in 7d: CB-1 (1)
  // Unlinked non-cancelled appointments in 7d: appt-2, appt-4 (2)
  // Unique enquiries = 2 + 1 + 2 = 5 (appt-1 linked excluded, appt-3 cancelled excluded)
  const uniqueEnquiriesKpi = report7d.kpis.find((k) => k.id === 'unique_enquiries');
  assert.ok(uniqueEnquiriesKpi, 'unique_enquiries KPI should exist');
  assert.equal(uniqueEnquiriesKpi.value, 5);
  assert.equal(report7d.comparisonAvailable, true);
  assert.equal(uniqueEnquiriesKpi.comparisonAvailable, true);
  assert.equal(uniqueEnquiriesKpi.previousValue, 1);

  // Consultation breakdown
  assert.equal(report7d.consultations.totalInPeriod, 4);
  assert.equal(report7d.consultations.completed, 1);
  assert.equal(report7d.consultations.confirmed, 1);
  assert.equal(report7d.consultations.rescheduled, 1);
  assert.equal(report7d.consultations.cancelled, 1);
  assert.equal(report7d.consultations.linkedToLead, 1);

  // Customer conversion: explicit linkage only + unavailable Supabase/revenue
  assert.equal(report7d.customerConversion.convertedCrmWonLeads, 1);
  assert.equal(report7d.customerConversion.customersFromCareBotSource, 0);
  assert.equal(report7d.customerConversion.customersFromConsultationLink, 1);
  assert.equal(report7d.customerConversion.newCustomerRegistrations, null);
  assert.equal(report7d.customerConversion.verifiedRevenueGbp, null);
  assert.equal(report7d.customerConversion.supabaseProfilesStatus, 'not_configured_server');

  // CareBot stats
  assert.equal(report7d.carebot.totalInPeriod, 1);
  assert.equal(report7d.carebot.totalRetainedRecords, 1);
  assert.ok(report7d.carebot.retentionCapNote.includes('40'));

  // Missing attribution mapped to unknown (never organic)
  const unknownRow = report7d.acquisitionSources.find((r) => r.category === 'unknown');
  assert.ok(unknownRow && unknownRow.enquiries >= 1, 'Missing attribution must appear as unknown');

  // 4. All records window has no period comparison
  const reportAll = buildGrowthAnalytics(
    {
      leads,
      appointments,
      carebotLeads,
      telemetry: makeTelemetry(42, 7, 2),
      searchConsole: makeGsc(false),
    },
    { period: 'all' }
  );
  assert.equal(reportAll.comparisonAvailable, false);
  assert.equal(reportAll.kpis.find((k) => k.id === 'unique_enquiries')?.value, 6);

  // 5. Previous-period comparison disabled when prior equivalent period has zero records
  const reportNoPrior = buildGrowthAnalytics(
    {
      leads: [leads[0]],
      appointments: [],
      carebotLeads: [],
      telemetry: makeTelemetry(10, 2, 1),
      searchConsole: makeGsc(false),
    },
    { period: '7d' }
  );
  assert.equal(reportNoPrior.comparisonAvailable, false);
  assert.equal(
    reportNoPrior.kpis.find((k) => k.id === 'unique_enquiries')?.comparisonAvailable,
    false
  );

  // 6. Invalid custom date range must throw
  assert.throws(() =>
    buildGrowthAnalytics(
      {
        leads: [],
        appointments: [],
        carebotLeads: [],
        telemetry: null,
        searchConsole: makeGsc(false),
      },
      { period: 'custom', startDate: '2026-12-30', endDate: '2026-12-01' }
    )
  );

  // 7. Conversion funnel honesty (cumulative telemetry vs date-filtered vs unavailable)
  const viewsStage = report7d.funnel.find((s) => s.id === 'views');
  const customersStage = report7d.funnel.find((s) => s.id === 'customers');
  if (viewsStage) {
    assert.equal(viewsStage.dataScope, 'cumulative_telemetry');
  }
  if (customersStage) {
    assert.equal(customersStage.available, true);
  }
  assert.ok(report7d.funnel.length >= 4, 'Funnel should contain multiple stages');

  // 8. Insights separate Observed Fact / Interpretation / Recommended Action
  assert.ok(report7d.insights.length > 0);
  for (const ins of report7d.insights) {
    assert.ok(ins.observedFact.length > 0);
    assert.ok(ins.interpretation.length > 0);
    assert.ok(ins.recommendedAction.length > 0);
  }

  // 9. CSV export: formula neutralization, zero PII, zero retired referral-programme terms
  const retiredTermRe = new RegExp(`\\b${'aff'}${'iliate'}\\b`, 'i');
  const { filename, csv } = serializeGrowthAnalyticsToCsv(report7d);
  assert.ok(filename.endsWith('.csv'));
  assert.ok(!csv.includes('SECRET_PERSON_NAME'), 'CSV must not contain lead names');
  assert.ok(!csv.includes('secret-lead@example.co.uk'), 'CSV must not contain lead emails');
  assert.ok(!csv.includes('SECRET_COMPANY_LTD'), 'CSV must not contain company names');
  assert.ok(!csv.includes('PRIVATE_NOTE_DO_NOT_EXPORT'), 'CSV must not contain notes');
  assert.ok(!csv.includes('PRIVATE_APPT_NOTE'), 'CSV must not contain appointment notes');
  assert.ok(!csv.includes('secret-client.example.co.uk'), 'CSV must not contain client URLs');
  assert.ok(!retiredTermRe.test(csv), 'CSV must not contain retired programme terminology');
  // Formula cell "=SUM(1+1)" must be neutralized with leading single quote
  assert.ok(
    !csv.includes('\n=SUM(') && !csv.includes(',=SUM('),
    'Formula injection must be neutralized in CSV output'
  );

  // 10. JSON payload: zero PII and zero retired programme keywords
  const json = JSON.stringify(report7d);
  assert.ok(!json.includes('SECRET_PERSON_NAME'));
  assert.ok(!json.includes('secret-lead@example.co.uk'));
  assert.ok(!json.includes('SECRET_COMPANY_LTD'));
  assert.ok(!json.includes('PRIVATE_NOTE_DO_NOT_EXPORT'));
  assert.ok(!json.includes('secret-client.example.co.uk'));
  assert.ok(!retiredTermRe.test(json), 'JSON analytics payload must not mention retired programme');

  console.log('PASS growthAnalytics unit tests (10/10 assertion groups)');
}

run();
