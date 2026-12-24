import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { BRAND_INFO } from '../data/homepageData';
import { DEFAULT_BOOKING_SCHEDULE } from '../data/bookingPageData';
import {
  BLUEPRINT_LIMITS,
  isSafeHttpUrl,
  isValidEmail,
  trimTo,
  type AppointmentDoc,
  type AppointmentSlotDoc,
  type BookingChannel,
  type BookingScheduleDoc,
} from './adminTypes';
import { db } from './firebase';
import {
  getActiveReferralCodeForSubmission,
  reportWorkflowConversion,
} from '../features/affiliate/attributionTracker';

const LOCAL_RECEIPTS_KEY = 'wpc_booking_receipts_v1';

export interface CreatePublicBookingInput {
  date: string;
  time: string;
  durationMinutes: 15 | 30 | 45;
  consultationType: string;
  meetingChannel: BookingChannel;
  clientName: string;
  clientEmail: string;
  company: string;
  websiteUrl: string;
  serviceInterest: string;
  notes: string;
}

export interface BookingAvailabilitySnapshot {
  schedule: BookingScheduleDoc;
  slotsByKey: Record<string, AppointmentSlotDoc>;
  fromCacheOrFallback: boolean;
}

export function getUkTodayIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getUkNowTimeHHMM(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour === '24' ? '00' : hour}:${minute}`;
}

export function getIsoWeekday(dateIso: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return 1;
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 ? 7 : day;
}

export function addDaysToIso(dateIso: string, deltaDays: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getMonthGridDays(year: number, monthIndexZeroBased: number): Array<{
  dateIso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}> {
  const firstOfMonth = new Date(Date.UTC(year, monthIndexZeroBased, 1));
  const rawDay = firstOfMonth.getUTCDay();
  const isoDay = rawDay === 0 ? 7 : rawDay; // 1 = Mon .. 7 = Sun
  const startOffset = -(isoDay - 1);
  const cells: Array<{ dateIso: string; dayNumber: number; inCurrentMonth: boolean }> = [];

  for (let i = 0; i < 42; i++) {
    const dt = new Date(Date.UTC(year, monthIndexZeroBased, 1 + startOffset + i));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    cells.push({
      dateIso: `${yy}-${mm}-${dd}`,
      dayNumber: dt.getUTCDate(),
      inCurrentMonth: dt.getUTCMonth() === monthIndexZeroBased,
    });
  }
  return cells;
}

export function formatSlotKey(dateIso: string, timeHHMM: string): string {
  return `${dateIso}_${timeHHMM.replace(':', '')}`;
}

export function formatUkDisplayDate(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return dateIso;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatUkShortDate(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return dateIso;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function normalizeWebsiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildFallbackSchedule(): BookingScheduleDoc {
  return {
    ...DEFAULT_BOOKING_SCHEDULE,
    workingDays: [...DEFAULT_BOOKING_SCHEDULE.workingDays],
    timeSlots: [...DEFAULT_BOOKING_SCHEDULE.timeSlots],
    blockedDates: [...DEFAULT_BOOKING_SCHEDULE.blockedDates],
    updatedAt: '',
    updatedBy: 'default',
  };
}

export async function loadBookingAvailability(
  fromDateIso: string,
  toDateIso: string
): Promise<BookingAvailabilitySnapshot> {
  const fallbackSchedule = buildFallbackSchedule();

  let serverData: {
    schedule?: BookingScheduleDoc;
    slotsByKey?: Record<string, AppointmentSlotDoc>;
  } | null = null;
  try {
    const serverRes = await fetch(
      `/api/public/booking-availability?from=${encodeURIComponent(fromDateIso)}&to=${encodeURIComponent(toDateIso)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (serverRes.ok && (serverRes.headers.get('content-type') || '').includes('application/json')) {
      serverData = (await serverRes.json()) as {
        schedule?: BookingScheduleDoc;
        slotsByKey?: Record<string, AppointmentSlotDoc>;
      };
    }
  } catch {
    // Fall back gracefully
  }

  try {
    const [scheduleSnap, slotsSnap] = await Promise.all([
      getDocs(query(collection(db, 'bookingSettings'), limit(1))).catch(() => null),
      getDocs(
        query(
          collection(db, 'appointmentSlots'),
          where('date', '>=', fromDateIso),
          where('date', '<=', toDateIso),
          orderBy('date', 'asc'),
          limit(250)
        )
      ).catch(() => null),
    ]);

    const scheduleDocSnap = scheduleSnap?.docs?.[0];
    const firestoreScheduleData = scheduleDocSnap
      ? (scheduleDocSnap.data() as Partial<BookingScheduleDoc>)
      : null;

    const scheduleData =
      serverData?.schedule && serverData.schedule.updatedBy !== 'default'
        ? serverData.schedule
        : firestoreScheduleData || serverData?.schedule || null;

    const schedule: BookingScheduleDoc = scheduleData
      ? {
          enabled: scheduleData.enabled ?? fallbackSchedule.enabled,
          timezone: 'Europe/London',
          workingDays:
            Array.isArray(scheduleData.workingDays) && scheduleData.workingDays.length > 0
              ? scheduleData.workingDays
              : fallbackSchedule.workingDays,
          timeSlots:
            Array.isArray(scheduleData.timeSlots) && scheduleData.timeSlots.length > 0
              ? scheduleData.timeSlots
              : fallbackSchedule.timeSlots,
          blockedDates: Array.isArray(scheduleData.blockedDates)
            ? scheduleData.blockedDates
            : [],
          leadDaysAhead:
            typeof scheduleData.leadDaysAhead === 'number'
              ? scheduleData.leadDaysAhead
              : fallbackSchedule.leadDaysAhead,
          noticeText: scheduleData.noticeText ?? fallbackSchedule.noticeText,
          updatedAt: scheduleData.updatedAt ?? '',
          updatedBy: scheduleData.updatedBy ?? 'default',
        }
      : fallbackSchedule;

    const slotsByKey: Record<string, AppointmentSlotDoc> = {
      ...(serverData?.slotsByKey || {}),
    };
    if (slotsSnap) {
      slotsSnap.docs.forEach((d) => {
        const data = d.data() as AppointmentSlotDoc;
        if (data.slotKey && !slotsByKey[data.slotKey]) {
          slotsByKey[data.slotKey] = {
            ...data,
            id: d.id,
          };
        }
      });
    }

    return {
      schedule,
      slotsByKey,
      fromCacheOrFallback: !serverData && !slotsSnap,
    };
  } catch {
    if (serverData) {
      return {
        schedule: serverData.schedule || fallbackSchedule,
        slotsByKey: serverData.slotsByKey || {},
        fromCacheOrFallback: false,
      };
    }
    return {
      schedule: fallbackSchedule,
      slotsByKey: {},
      fromCacheOrFallback: true,
    };
  }
}

export function isTimeSlotSelectable(
  dateIso: string,
  timeHHMM: string,
  schedule: BookingScheduleDoc,
  slotsByKey: Record<string, AppointmentSlotDoc>
): { available: boolean; reason?: 'booked' | 'blocked' | 'past' | 'closed' } {
  if (!schedule.enabled) {
    return { available: false, reason: 'closed' };
  }
  const todayIso = getUkTodayIso();
  const maxIso = addDaysToIso(todayIso, schedule.leadDaysAhead);
  if (dateIso < todayIso || dateIso > maxIso) {
    return { available: false, reason: 'closed' };
  }
  if (schedule.blockedDates.includes(dateIso)) {
    return { available: false, reason: 'blocked' };
  }
  if (!schedule.workingDays.includes(getIsoWeekday(dateIso))) {
    return { available: false, reason: 'closed' };
  }
  if (dateIso === todayIso) {
    const nowUk = getUkNowTimeHHMM();
    if (timeHHMM <= nowUk) {
      return { available: false, reason: 'past' };
    }
  }
  const slotKey = formatSlotKey(dateIso, timeHHMM);
  const existing = slotsByKey[slotKey];
  if (existing) {
    return {
      available: false,
      reason: existing.status === 'blocked' ? 'blocked' : 'booked',
    };
  }
  return { available: true };
}

function generateBookingIds(): { bookingId: string; bookingRef: string } {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    bookingId: `apt-${ts.toLowerCase()}-${rnd.toLowerCase()}`,
    bookingRef: `WPC-APT-${ts.slice(-5)}-${rnd}`,
  };
}

export async function createPublicBooking(
  input: CreatePublicBookingInput
): Promise<AppointmentDoc> {
  const clientName = trimTo(input.clientName, BLUEPRINT_LIMITS.appointment.clientName);
  const clientEmail = trimTo(input.clientEmail, BLUEPRINT_LIMITS.appointment.clientEmail);
  const company = trimTo(input.company, BLUEPRINT_LIMITS.appointment.company);
  const normalizedUrl = normalizeWebsiteUrl(input.websiteUrl);
  const websiteUrl = trimTo(normalizedUrl, BLUEPRINT_LIMITS.appointment.websiteUrl);
  const serviceInterest = trimTo(
    input.serviceInterest,
    BLUEPRINT_LIMITS.appointment.serviceInterest
  );
  const consultationType = trimTo(
    input.consultationType,
    BLUEPRINT_LIMITS.appointment.consultationType
  );
  const notes = trimTo(input.notes, BLUEPRINT_LIMITS.appointment.notes);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) {
    throw new Error('Please choose a valid UK consultation date and time slot.');
  }
  if (clientName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!isValidEmail(clientEmail)) {
    throw new Error('Please enter a valid work or personal email address.');
  }
  if (websiteUrl && !isSafeHttpUrl(websiteUrl)) {
    throw new Error('Please enter a valid website URL starting with https:// or http://.');
  }
  if (!serviceInterest) {
    throw new Error('Please select the primary service area for your consultation.');
  }

  const activeAffiliateRef = getActiveReferralCodeForSubmission();

  try {
    const serverRes = await fetch('/api/public/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: input.date,
        time: input.time,
        durationMinutes: input.durationMinutes,
        consultationType,
        meetingChannel: input.meetingChannel,
        clientName,
        clientEmail,
        company,
        websiteUrl,
        serviceInterest,
        notes,
        ...(activeAffiliateRef
          ? {
              attribution: {
                sourceCategory: 'consultation',
                landingPage: '/book-appointment/',
                affiliateRefCode: activeAffiliateRef,
              },
            }
          : {}),
      }),
    });

    const contentType = serverRes.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await serverRes.json()) as AppointmentDoc & { error?: string };
      if (!serverRes.ok) {
        throw new Error(
          payload.error ||
            'This time slot was just reserved or unavailable. Please pick another open time slot.'
        );
      }
      saveLocalConfirmedBooking(payload);
      if (activeAffiliateRef && payload.bookingRef) {
        void reportWorkflowConversion({
          workflowType: 'consultation_booking',
          submissionReference: payload.bookingRef,
          landingPath: '/book-appointment/',
        });
      }
      return payload;
    }
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('reserved') ||
        err.message.includes('Too many') ||
        err.message.includes('valid'))
    ) {
      throw err;
    }
    // Fall back to Firestore if backend route is unavailable on static hosting
  }

  const slotKey = formatSlotKey(input.date, input.time);
  const slotRef = doc(db, 'appointmentSlots', slotKey);

  // Fast pre-flight read so taken slots surface cleanly before write
  const existingSlot = await getDoc(slotRef).catch(() => null);
  if (existingSlot?.exists()) {
    throw new Error(
      'That UK time slot has just been reserved or closed. Please choose another available time.'
    );
  }

  const nowIso = new Date().toISOString();
  const { bookingId, bookingRef } = generateBookingIds();
  const appointmentRef = doc(db, 'appointments', bookingId);

  const appointmentPayload: Omit<AppointmentDoc, 'id'> = {
    bookingRef,
    slotKey,
    date: input.date,
    time: input.time,
    durationMinutes: input.durationMinutes,
    timezone: 'Europe/London',
    consultationType,
    meetingChannel: input.meetingChannel,
    clientName,
    clientEmail,
    company,
    websiteUrl,
    serviceInterest,
    notes,
    status: 'confirmed',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const slotPayload: Omit<AppointmentSlotDoc, 'id'> = {
    slotKey,
    date: input.date,
    time: input.time,
    status: 'booked',
    appointmentId: bookingId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const batch = writeBatch(db);
  batch.set(appointmentRef, appointmentPayload);
  batch.set(slotRef, slotPayload);

  try {
    await batch.commit();
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('permission') || msg.includes('already-exists')) {
      throw new Error(
        'This time slot was just reserved by another visitor or blocked in the schedule. Please pick another open time slot.'
      );
    }
    throw new Error(
      `Unable to reach the live booking ledger right now. Please retry or email ${BRAND_INFO.email} directly with your preferred slot.`
    );
  }

  const confirmedDoc: AppointmentDoc = {
    id: bookingId,
    ...appointmentPayload,
  };
  saveLocalConfirmedBooking(confirmedDoc);
  if (activeAffiliateRef) {
    void reportWorkflowConversion({
      workflowType: 'consultation_booking',
      submissionReference: confirmedDoc.bookingRef,
      landingPath: '/book-appointment/',
    });
  }
  return confirmedDoc;
}

function getEuropeLondonOffsetMinutes(utcGuess: Date): number {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    timeZoneName: 'shortOffset',
  }).format(utcGuess);
  const match = formatted.match(/GMT([+-]\d{1,2})(?::(\d{2}))?/);
  if (!match) return 0;
  const hours = Number(match[1]);
  const mins = Number(match[2] ?? '0');
  return hours * 60 + (hours >= 0 ? mins : -mins);
}

export function ukLocalToUtcDate(dateIso: string, timeHHMM: string): Date {
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const utcGuess = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const offsetMins = getEuropeLondonOffsetMinutes(utcGuess);
  return new Date(utcGuess.getTime() - offsetMins * 60 * 1000);
}

function formatUtcIcsStamp(dt: Date): string {
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mi = String(dt.getUTCMinutes()).padStart(2, '0');
  const ss = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${yy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function buildAppointmentIcs(appointment: AppointmentDoc): string {
  const startUtc = ukLocalToUtcDate(appointment.date, appointment.time);
  const endUtc = new Date(
    startUtc.getTime() + appointment.durationMinutes * 60 * 1000
  );
  const stampUtc = formatUtcIcsStamp(new Date());

  const descriptionLines = [
    `Booking Reference: ${appointment.bookingRef}`,
    `Consultation: ${appointment.consultationType} (${appointment.durationMinutes} mins)`,
    `Format: ${appointment.meetingChannel}`,
    `Service Focus: ${appointment.serviceInterest}`,
    appointment.websiteUrl ? `Website: ${appointment.websiteUrl}` : '',
    `Host: ${BRAND_INFO.name} (${BRAND_INFO.email})`,
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WPCarePoint UK//Appointment Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${appointment.bookingRef}@wpcarepoint.co.uk`,
    `DTSTAMP:${stampUtc}`,
    `DTSTART:${formatUtcIcsStamp(startUtc)}`,
    `DTEND:${formatUtcIcsStamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(`WPCarePoint UK — ${appointment.consultationType}`)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines)}`,
    `LOCATION:${escapeIcsText(appointment.meetingChannel)}`,
    `ORGANIZER;CN=WPCarePoint UK:mailto:${BRAND_INFO.email}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function buildGoogleCalendarUrl(appointment: AppointmentDoc): string {
  const startUtc = ukLocalToUtcDate(appointment.date, appointment.time);
  const endUtc = new Date(
    startUtc.getTime() + appointment.durationMinutes * 60 * 1000
  );
  const dates = `${formatUtcIcsStamp(startUtc)}/${formatUtcIcsStamp(endUtc)}`;
  const details = [
    `Reference: ${appointment.bookingRef}`,
    `Consultation: ${appointment.consultationType} (${appointment.durationMinutes} mins)`,
    `Format: ${appointment.meetingChannel}`,
    `Service Focus: ${appointment.serviceInterest}`,
    appointment.websiteUrl ? `Website: ${appointment.websiteUrl}` : '',
    `Contact: ${BRAND_INFO.email}`,
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `WPCarePoint UK — ${appointment.consultationType}`,
    dates,
    details,
    location: appointment.meetingChannel,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function loadLocalConfirmedBookings(): AppointmentDoc[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 5) as AppointmentDoc[];
  } catch {
    return [];
  }
}

export function saveLocalConfirmedBooking(appointment: AppointmentDoc): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadLocalConfirmedBookings().filter(
      (item) => item.id !== appointment.id
    );
    window.localStorage.setItem(
      LOCAL_RECEIPTS_KEY,
      JSON.stringify([appointment, ...existing].slice(0, 5))
    );
  } catch {
    // Ignore storage quota errors
  }
}
