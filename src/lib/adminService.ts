import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BRAND_INFO,
  CARE_PLAN_TIERS,
  CORE_SERVICE_TRACKS,
  FIVERR_PORTFOLIO_SHOWCASE,
  FIVERR_PROOF_LINKS,
  HOMEPAGE_FAQS,
} from '../data/homepageData';
import {
  CAREBOT_COPY,
  CAREBOT_QUICK_QUESTIONS,
} from '../components/carebot/carebot.config';
import {
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
} from './firebase';
import {
  BLUEPRINT_LIMITS,
  cleanStringList,
  slugifyDocId,
  trimTo,
  type AdminRole,
  type AdminUserDoc,
  type AppointmentDoc,
  type AppointmentSlotDoc,
  type AppointmentStatus,
  type AuditLogDoc,
  type BlogArticleDoc,
  type BookingScheduleDoc,
  type CareBotConfigDoc,
  type CarePlanDoc,
  type ClientLeadDoc,
  type FaqItemDoc,
  type PageSeoDoc,
  type PortfolioItemDoc,
  type ServiceTrackDoc,
  type SiteSettingsDoc,
} from './adminTypes';
import { CORE_PROTECTED_ROUTE_SET, routePathToSeoDocId } from './seoRegistry';

export interface ResolvedAdminAccess {
  allowed: boolean;
  role: AdminRole | null;
  isPrimaryOwner: boolean;
  checkError?: 'firestore-unavailable' | 'permission-check-failed';
}

export async function resolveAdminAccess(
  user: User
): Promise<ResolvedAdminAccess> {
  const email = (user.email || '').toLowerCase();
  if (email === PRIMARY_ADMIN_EMAIL && user.emailVerified) {
    return { allowed: true, role: 'admin', isPrimaryOwner: true };
  }
  try {
    const snap = await getDoc(doc(db, 'adminUsers', user.uid));
    if (snap.exists()) {
      const data = snap.data() as { role?: string };
      if (data.role === 'admin' || data.role === 'editor') {
        return { allowed: true, role: data.role, isPrimaryOwner: false };
      }
    }
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    const isOffline =
      code === 'unavailable' ||
      msg.includes('offline') ||
      msg.includes('network') ||
      msg.includes('unavailable');
    return {
      allowed: false,
      role: null,
      isPrimaryOwner: false,
      checkError: isOffline ? 'firestore-unavailable' : 'permission-check-failed',
    };
  }
  return { allowed: false, role: null, isPrimaryOwner: false };
}

function normalizeRuleUrl(raw: string, maxLen: number): string {
  const trimmed = raw.trim().slice(0, maxLen);
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  if (trimmed.startsWith('http://')) {
    return `https://${trimmed.slice('http://'.length)}`.slice(0, maxLen);
  }
  return '';
}

export async function logAdminAudit(
  user: User,
  action: string,
  entity: string,
  summary: string
): Promise<void> {
  const rawEmail = (user.email || '').trim();
  const actorEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
    ? rawEmail
    : PRIMARY_ADMIN_EMAIL;
  const cleanAction = trimTo(action, BLUEPRINT_LIMITS.audit.action) || 'update';
  const cleanEntity = trimTo(entity, BLUEPRINT_LIMITS.audit.entity) || 'workspace';
  const cleanSummary =
    trimTo(summary, BLUEPRINT_LIMITS.audit.summary) || 'Admin update applied';

  try {
    await addDoc(collection(db, 'auditLogs'), {
      action: cleanAction,
      entity: cleanEntity,
      summary: cleanSummary,
      actorUid: user.uid,
      actorEmail: trimTo(actorEmail, 160),
      createdAt: new Date().toISOString().slice(0, 40),
    });
  } catch (error) {
    // Non-blocking audit logging failure should still be visible in console
    console.warn('Audit log write skipped:', error);
  }
}

export interface AdminWorkspaceSnapshot {
  siteSettings: SiteSettingsDoc | null;
  services: ServiceTrackDoc[];
  carePlans: CarePlanDoc[];
  faqs: FaqItemDoc[];
  portfolio: PortfolioItemDoc[];
  seoPages: PageSeoDoc[];
  blogPosts: BlogArticleDoc[];
  leads: ClientLeadDoc[];
  appointments: AppointmentDoc[];
  blockedSlots: AppointmentSlotDoc[];
  bookingSchedule: BookingScheduleDoc | null;
  carebotConfig: CareBotConfigDoc | null;
  adminUsers: AdminUserDoc[];
  auditLogs: AuditLogDoc[];
  partialRuleSyncWarning?: string;
}

export async function loadAdminWorkspace(
  role: AdminRole
): Promise<AdminWorkspaceSnapshot> {
  const isAdmin = role === 'admin';
  const missingCollections: string[] = [];

  const [
    settingsSnap,
    servicesSnap,
    plansSnap,
    faqsSnap,
    portfolioSnap,
    carebotSnap,
    bookingScheduleSnap,
    seoSnap,
    blogSnap,
    leadsSnap,
    appointmentsSnap,
    blockedSlotsSnap,
    usersSnap,
    auditSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'siteSettings', 'brand')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'siteSettings/brand')
    ),
    getDocs(query(collection(db, 'services'), orderBy('sortOrder', 'asc'), limit(50))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'services')
    ),
    getDocs(query(collection(db, 'carePlans'), orderBy('sortOrder', 'asc'), limit(30))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'carePlans')
    ),
    getDocs(query(collection(db, 'faqs'), orderBy('sortOrder', 'asc'), limit(100))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'faqs')
    ),
    getDocs(query(collection(db, 'portfolio'), orderBy('sortOrder', 'asc'), limit(50))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'portfolio')
    ),
    getDoc(doc(db, 'carebotConfig', 'uk')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'carebotConfig/uk')
    ),
    getDoc(doc(db, 'bookingSettings', 'schedule')).catch(() => null),
    getDocs(query(collection(db, 'seoPages'), orderBy('routePath', 'asc'), limit(200))).catch(
      (err) => {
        console.error('Firestore Error Info:', JSON.stringify({ error: err instanceof Error ? err.message : String(err), operationType: OperationType.LIST, path: 'seoPages' }));
        missingCollections.push('seoPages');
        return null;
      }
    ),
    getDocs(query(collection(db, 'blogPosts'), orderBy('datePublished', 'desc'), limit(200))).catch(
      (err) => {
        console.error('Firestore Error Info:', JSON.stringify({ error: err instanceof Error ? err.message : String(err), operationType: OperationType.LIST, path: 'blogPosts' }));
        missingCollections.push('blogPosts');
        return null;
      }
    ),
    isAdmin
      ? getDocs(
          query(collection(db, 'leads'), orderBy('updatedAt', 'desc'), limit(200))
        ).catch((err) => {
          console.error('Firestore Error Info:', JSON.stringify({ error: err instanceof Error ? err.message : String(err), operationType: OperationType.LIST, path: 'leads' }));
          missingCollections.push('leads');
          return null;
        })
      : Promise.resolve(null),
    isAdmin
      ? getDocs(
          query(collection(db, 'appointments'), orderBy('date', 'asc'), limit(200))
        ).catch((err) => {
          console.error('Firestore Error Info:', JSON.stringify({ error: err instanceof Error ? err.message : String(err), operationType: OperationType.LIST, path: 'appointments' }));
          missingCollections.push('appointments');
          return null;
        })
      : Promise.resolve(null),
    isAdmin
      ? getDocs(
          query(
            collection(db, 'appointmentSlots'),
            where('status', '==', 'blocked'),
            limit(200)
          )
        ).catch(() => null)
      : Promise.resolve(null),
    isAdmin
      ? getDocs(query(collection(db, 'adminUsers'), limit(100))).catch((err) => {
          console.error('Firestore Error Info:', JSON.stringify({ error: err instanceof Error ? err.message : String(err), operationType: OperationType.LIST, path: 'adminUsers' }));
          missingCollections.push('adminUsers');
          return null;
        })
      : Promise.resolve(null),
    isAdmin
      ? getDocs(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(80))
        ).catch((err) => {
          console.error('Firestore Error Info:', JSON.stringify({ error: err instanceof Error ? err.message : String(err), operationType: OperationType.LIST, path: 'auditLogs' }));
          missingCollections.push('auditLogs');
          return null;
        })
      : Promise.resolve(null),
  ]);

  return {
    siteSettings: settingsSnap.exists()
      ? (settingsSnap.data() as SiteSettingsDoc)
      : null,
    services: servicesSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ServiceTrackDoc, 'id'>),
    })),
    carePlans: plansSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CarePlanDoc, 'id'>),
    })),
    faqs: faqsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FaqItemDoc, 'id'>),
    })),
    portfolio: portfolioSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PortfolioItemDoc, 'id'>),
    })),
    seoPages: seoSnap
      ? seoSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PageSeoDoc, 'id'>),
        }))
      : [],
    blogPosts: blogSnap
      ? blogSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BlogArticleDoc, 'id'>),
        }))
      : [],
    carebotConfig: carebotSnap.exists()
      ? (carebotSnap.data() as CareBotConfigDoc)
      : null,
    bookingSchedule: bookingScheduleSnap?.exists()
      ? (bookingScheduleSnap.data() as BookingScheduleDoc)
      : null,
    leads: leadsSnap
      ? leadsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClientLeadDoc, 'id'>),
        }))
      : [],
    appointments: appointmentsSnap
      ? appointmentsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppointmentDoc, 'id'>),
        }))
      : [],
    blockedSlots: blockedSlotsSnap
      ? blockedSlotsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppointmentSlotDoc, 'id'>),
        }))
      : [],
    adminUsers: usersSnap
      ? usersSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdminUserDoc, 'id'>),
        }))
      : [],
    auditLogs: auditSnap
      ? auditSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AuditLogDoc, 'id'>),
        }))
      : [],
    partialRuleSyncWarning:
      missingCollections.length > 0
        ? `Extended CMS collections (${missingCollections.join(', ')}) returned permission-denied on remote Firestore rules. Core collections remain active; deploy the updated firestore.rules when ready.`
        : undefined,
  };
}

export async function saveSiteSettings(
  user: User,
  input: Omit<SiteSettingsDoc, 'updatedAt' | 'updatedBy'>
): Promise<SiteSettingsDoc> {
  const payload: SiteSettingsDoc = {
    name: trimTo(input.name, BLUEPRINT_LIMITS.siteSettings.name),
    positioning: trimTo(input.positioning, BLUEPRINT_LIMITS.siteSettings.positioning),
    heroHeadline: trimTo(input.heroHeadline, BLUEPRINT_LIMITS.siteSettings.heroHeadline),
    tagline: trimTo(input.tagline, BLUEPRINT_LIMITS.siteSettings.tagline),
    email: trimTo(input.email, BLUEPRINT_LIMITS.siteSettings.email),
    address: trimTo(input.address, BLUEPRINT_LIMITS.siteSettings.address),
    channelNote: trimTo(input.channelNote, BLUEPRINT_LIMITS.siteSettings.channelNote),
    announcementEnabled: Boolean(input.announcementEnabled),
    announcementText: trimTo(
      input.announcementText,
      BLUEPRINT_LIMITS.siteSettings.announcementText
    ),
    announcementHref: normalizeRuleUrl(
      input.announcementHref,
      BLUEPRINT_LIMITS.siteSettings.announcementHref
    ),
    fiverrProfileUrl: normalizeRuleUrl(
      input.fiverrProfileUrl,
      BLUEPRINT_LIMITS.siteSettings.fiverrProfileUrl
    ),
    fiverrPortfolioUrl: normalizeRuleUrl(
      input.fiverrPortfolioUrl,
      BLUEPRINT_LIMITS.siteSettings.fiverrPortfolioUrl
    ),
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'siteSettings', 'brand'), payload);
    await logAdminAudit(user, 'update', 'siteSettings', `Updated brand & site settings (${payload.name})`);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/brand');
  }
}

export async function saveServiceTrack(
  user: User,
  id: string | null,
  input: Omit<ServiceTrackDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<ServiceTrackDoc> {
  const docId = id ? slugifyDocId(id, 'service') : slugifyDocId(input.title, 'service');
  const payload: Omit<ServiceTrackDoc, 'id'> = {
    index: trimTo(input.index || '01.', BLUEPRINT_LIMITS.service.index),
    title: trimTo(input.title, BLUEPRINT_LIMITS.service.title),
    subtitle: trimTo(input.subtitle, BLUEPRINT_LIMITS.service.subtitle),
    description: trimTo(input.description, BLUEPRINT_LIMITS.service.description),
    standards: trimTo(input.standards, BLUEPRINT_LIMITS.service.standards),
    deliverables: cleanStringList(
      input.deliverables,
      BLUEPRINT_LIMITS.service.maxDeliverables
    ),
    routePath: trimTo(input.routePath, BLUEPRINT_LIMITS.service.routePath),
    anchorId: trimTo(input.anchorId || docId, BLUEPRINT_LIMITS.service.anchorId),
    visible: Boolean(input.visible),
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'services', docId), payload);
    await logAdminAudit(
      user,
      id ? 'update' : 'create',
      'services',
      `${id ? 'Updated' : 'Created'} service "${payload.title}"`
    );
    return { id: docId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${docId}`);
  }
}

export async function deleteServiceTrack(
  user: User,
  id: string,
  title: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
    await logAdminAudit(user, 'delete', 'services', `Deleted service "${title}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function saveCarePlan(
  user: User,
  id: string | null,
  input: Omit<CarePlanDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<CarePlanDoc> {
  const docId = id ? slugifyDocId(id, 'plan') : slugifyDocId(input.name, 'plan');
  const payload: Omit<CarePlanDoc, 'id'> = {
    name: trimTo(input.name, BLUEPRINT_LIMITS.carePlan.name),
    audience: trimTo(input.audience, BLUEPRINT_LIMITS.carePlan.audience),
    pricingLabel: trimTo(input.pricingLabel, BLUEPRINT_LIMITS.carePlan.pricingLabel),
    summary: trimTo(input.summary, BLUEPRINT_LIMITS.carePlan.summary),
    highlights: cleanStringList(
      input.highlights,
      BLUEPRINT_LIMITS.carePlan.maxHighlights
    ),
    highlighted: Boolean(input.highlighted),
    visible: Boolean(input.visible),
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'carePlans', docId), payload);
    await logAdminAudit(
      user,
      id ? 'update' : 'create',
      'carePlans',
      `${id ? 'Updated' : 'Created'} care plan "${payload.name}"`
    );
    return { id: docId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `carePlans/${docId}`);
  }
}

export async function deleteCarePlan(
  user: User,
  id: string,
  name: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'carePlans', id));
    await logAdminAudit(user, 'delete', 'carePlans', `Deleted care plan "${name}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `carePlans/${id}`);
  }
}

export async function saveFaqItem(
  user: User,
  id: string | null,
  input: Omit<FaqItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<FaqItemDoc> {
  const docId = id ? slugifyDocId(id, 'faq') : slugifyDocId(input.question, 'faq');
  const payload: Omit<FaqItemDoc, 'id'> = {
    question: trimTo(input.question, BLUEPRINT_LIMITS.faq.question),
    answer: trimTo(input.answer, BLUEPRINT_LIMITS.faq.answer),
    category: trimTo(input.category || 'General', BLUEPRINT_LIMITS.faq.category),
    visible: Boolean(input.visible),
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'faqs', docId), payload);
    await logAdminAudit(
      user,
      id ? 'update' : 'create',
      'faqs',
      `${id ? 'Updated' : 'Created'} FAQ "${payload.question.slice(0, 70)}"`
    );
    return { id: docId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `faqs/${docId}`);
  }
}

export async function deleteFaqItem(
  user: User,
  id: string,
  question: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'faqs', id));
    await logAdminAudit(
      user,
      'delete',
      'faqs',
      `Deleted FAQ "${question.slice(0, 70)}"`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `faqs/${id}`);
  }
}

export async function savePortfolioItem(
  user: User,
  id: string | null,
  input: Omit<PortfolioItemDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<PortfolioItemDoc> {
  const docId = id
    ? slugifyDocId(id, 'portfolio')
    : slugifyDocId(input.title, 'portfolio');
  const payload: Omit<PortfolioItemDoc, 'id'> = {
    eyebrow: trimTo(input.eyebrow, BLUEPRINT_LIMITS.portfolio.eyebrow),
    scope: trimTo(input.scope, BLUEPRINT_LIMITS.portfolio.scope),
    title: trimTo(input.title, BLUEPRINT_LIMITS.portfolio.title),
    summary: trimTo(input.summary, BLUEPRINT_LIMITS.portfolio.summary),
    serviceTracks: cleanStringList(
      input.serviceTracks,
      BLUEPRINT_LIMITS.portfolio.maxTracks
    ),
    externalLabel: trimTo(
      input.externalLabel || 'View Project',
      BLUEPRINT_LIMITS.portfolio.externalLabel
    ),
    externalUrl: normalizeRuleUrl(
      input.externalUrl,
      BLUEPRINT_LIMITS.portfolio.externalUrl
    ),
    imageUrl: normalizeRuleUrl(
      input.imageUrl,
      BLUEPRINT_LIMITS.portfolio.imageUrl
    ),
    imageAlt: trimTo(input.imageAlt, BLUEPRINT_LIMITS.portfolio.imageAlt),
    visible: Boolean(input.visible),
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'portfolio', docId), payload);
    await logAdminAudit(
      user,
      id ? 'update' : 'create',
      'portfolio',
      `${id ? 'Updated' : 'Created'} portfolio item "${payload.title}"`
    );
    return { id: docId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `portfolio/${docId}`);
  }
}

export async function deletePortfolioItem(
  user: User,
  id: string,
  title: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'portfolio', id));
    await logAdminAudit(
      user,
      'delete',
      'portfolio',
      `Deleted portfolio item "${title}"`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `portfolio/${id}`);
  }
}

export async function saveClientLead(
  user: User,
  existing: ClientLeadDoc | null,
  input: Omit<ClientLeadDoc, 'id' | 'createdAt' | 'updatedAt' | 'ownerUid'>
): Promise<ClientLeadDoc> {
  const now = new Date().toISOString();
  const payload: Omit<ClientLeadDoc, 'id'> = {
    clientName: trimTo(input.clientName, BLUEPRINT_LIMITS.lead.clientName),
    clientEmail: trimTo(input.clientEmail, BLUEPRINT_LIMITS.lead.clientEmail),
    company: trimTo(input.company, BLUEPRINT_LIMITS.lead.company),
    serviceInterest: trimTo(
      input.serviceInterest,
      BLUEPRINT_LIMITS.lead.serviceInterest
    ),
    budgetGbp: trimTo(input.budgetGbp, BLUEPRINT_LIMITS.lead.budgetGbp),
    status: input.status,
    followUpDate: trimTo(input.followUpDate || '', BLUEPRINT_LIMITS.lead.followUpDate),
    nextAction: trimTo(input.nextAction || '', BLUEPRINT_LIMITS.lead.nextAction),
    source: trimTo(input.source || '', BLUEPRINT_LIMITS.lead.source),
    notes: trimTo(input.notes, BLUEPRINT_LIMITS.lead.notes),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    ownerUid: user.uid,
  };

  try {
    if (existing) {
      await setDoc(doc(db, 'leads', existing.id), payload);
      await logAdminAudit(
        user,
        'update',
        'leads',
        `Updated lead "${payload.clientName}" (${payload.status})`
      );
      return { id: existing.id, ...payload };
    }
    const ref = await addDoc(collection(db, 'leads'), payload);
    await logAdminAudit(
      user,
      'create',
      'leads',
      `Added lead "${payload.clientName}" (${payload.status})`
    );
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(
      error,
      existing ? OperationType.UPDATE : OperationType.CREATE,
      existing ? `leads/${existing.id}` : 'leads'
    );
  }
}

export async function deleteClientLead(
  user: User,
  id: string,
  clientName: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'leads', id));
    await logAdminAudit(user, 'delete', 'leads', `Deleted lead "${clientName}"`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leads/${id}`);
  }
}

export async function savePageSeo(
  user: User,
  input: Omit<PageSeoDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<PageSeoDoc> {
  let cleanRoute = trimTo(input.routePath, BLUEPRINT_LIMITS.pageSeo.routePath);
  if (!cleanRoute.startsWith('/')) {
    cleanRoute = `/${cleanRoute}`;
  }
  if (cleanRoute !== '/' && !cleanRoute.endsWith('/')) {
    cleanRoute = `${cleanRoute}/`;
  }
  const docId = routePathToSeoDocId(cleanRoute);
  const protectedCore = CORE_PROTECTED_ROUTE_SET.has(cleanRoute);
  const payload: Omit<PageSeoDoc, 'id'> = {
    routePath: cleanRoute,
    pageLabel: trimTo(input.pageLabel, BLUEPRINT_LIMITS.pageSeo.pageLabel),
    metaTitle: trimTo(input.metaTitle, BLUEPRINT_LIMITS.pageSeo.metaTitle),
    metaDescription: trimTo(
      input.metaDescription,
      BLUEPRINT_LIMITS.pageSeo.metaDescription
    ),
    ogTitle: trimTo(input.ogTitle || '', BLUEPRINT_LIMITS.pageSeo.ogTitle),
    ogDescription: trimTo(
      input.ogDescription || '',
      BLUEPRINT_LIMITS.pageSeo.ogDescription
    ),
    robotsIndex: protectedCore ? true : Boolean(input.robotsIndex),
    schemaType: trimTo(
      input.schemaType || 'WebPage',
      BLUEPRINT_LIMITS.pageSeo.schemaType
    ),
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'seoPages', docId), payload);
    await logAdminAudit(
      user,
      'update',
      'seoPages',
      `Updated SEO metadata for ${cleanRoute}`
    );
    return { id: docId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seoPages/${docId}`);
  }
}

export async function deletePageSeo(
  user: User,
  id: string,
  routePath: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'seoPages', id));
    await logAdminAudit(
      user,
      'delete',
      'seoPages',
      `Reverted SEO override for ${routePath} back to built-in default`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `seoPages/${id}`);
  }
}

export async function saveBlogArticle(
  user: User,
  existingId: string | null,
  input: Omit<BlogArticleDoc, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<BlogArticleDoc> {
  const cleanSlug = slugifyDocId(input.slug || input.title, 'uk-guide')
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, BLUEPRINT_LIMITS.blogArticle.slug);
  const docId = existingId ? slugifyDocId(existingId, cleanSlug) : cleanSlug;
  const relService = input.relatedServicePath.trim().startsWith('/')
    ? input.relatedServicePath.trim()
    : '/services/';
  const companionPath = normalizeRuleUrl(
    input.companionPostPath || '',
    BLUEPRINT_LIMITS.blogArticle.companionPostPath
  );

  const payload: Omit<BlogArticleDoc, 'id'> = {
    slug: cleanSlug,
    title: trimTo(input.title, BLUEPRINT_LIMITS.blogArticle.title),
    metaTitle: trimTo(
      input.metaTitle || input.title,
      BLUEPRINT_LIMITS.blogArticle.metaTitle
    ),
    description: trimTo(
      input.description,
      BLUEPRINT_LIMITS.blogArticle.description
    ),
    summaryAnswer: trimTo(
      input.summaryAnswer || '',
      BLUEPRINT_LIMITS.blogArticle.summaryAnswer
    ),
    category: trimTo(
      input.category || 'Technical Guide',
      BLUEPRINT_LIMITS.blogArticle.category
    ),
    datePublished: trimTo(
      input.datePublished || new Date().toISOString().slice(0, 10),
      BLUEPRINT_LIMITS.blogArticle.date
    ),
    dateModified: trimTo(
      input.dateModified || new Date().toISOString().slice(0, 10),
      BLUEPRINT_LIMITS.blogArticle.date
    ),
    readingTime: trimTo(
      input.readingTime || '6 min read',
      BLUEPRINT_LIMITS.blogArticle.readingTime
    ),
    author: trimTo(
      input.author || 'WPCarePoint Engineering Team',
      BLUEPRINT_LIMITS.blogArticle.author
    ),
    relatedServicePath: trimTo(
      relService,
      BLUEPRINT_LIMITS.blogArticle.relatedServicePath
    ),
    relatedServiceLabel: trimTo(
      input.relatedServiceLabel || 'Explore Services',
      BLUEPRINT_LIMITS.blogArticle.relatedServiceLabel
    ),
    companionPostPath: companionPath,
    companionPostLabel: trimTo(
      input.companionPostLabel || '',
      BLUEPRINT_LIMITS.blogArticle.companionPostLabel
    ),
    bodyMarkdown: input.bodyMarkdown
      .trim()
      .slice(0, BLUEPRINT_LIMITS.blogArticle.bodyMarkdown),
    status: input.status === 'published' ? 'published' : 'draft',
    isBuiltInOverride: Boolean(input.isBuiltInOverride),
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };

  try {
    await setDoc(doc(db, 'blogPosts', docId), payload);
    await logAdminAudit(
      user,
      existingId ? 'update' : 'create',
      'blogPosts',
      `${existingId ? 'Updated' : 'Created'} ${payload.status} guide "/blog/${payload.slug}/"`
    );
    return { id: docId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `blogPosts/${docId}`);
  }
}

export async function deleteBlogArticle(
  user: User,
  id: string,
  title: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blogPosts', id));
    await logAdminAudit(
      user,
      'delete',
      'blogPosts',
      `Removed blog record "${title}"`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blogPosts/${id}`);
  }
}

/**
 * Generates a clean non-PII CMS & SEO workspace configuration backup.
 * Deliberately excludes private client leads, admin user accounts, and credentials.
 */
export function buildWorkspaceBackupPayload(snapshot: AdminWorkspaceSnapshot) {
  return {
    schemaVersion: 'wpcarepoint-cms-backup-v1',
    exportedAt: new Date().toISOString(),
    siteSettings: snapshot.siteSettings,
    services: snapshot.services,
    carePlans: snapshot.carePlans,
    faqs: snapshot.faqs,
    portfolio: snapshot.portfolio,
    seoPages: snapshot.seoPages,
    blogPosts: snapshot.blogPosts,
    bookingSchedule: snapshot.bookingSchedule,
    carebotConfig: snapshot.carebotConfig,
  };
}

export async function saveCareBotConfig(
  user: User,
  input: Omit<CareBotConfigDoc, 'updatedAt' | 'updatedBy'>
): Promise<CareBotConfigDoc> {
  const payload: CareBotConfigDoc = {
    enabled: Boolean(input.enabled),
    launcherLabel: trimTo(
      input.launcherLabel,
      BLUEPRINT_LIMITS.carebot.launcherLabel
    ),
    launcherSubLabel: trimTo(
      input.launcherSubLabel,
      BLUEPRINT_LIMITS.carebot.launcherSubLabel
    ),
    welcomeMessage: trimTo(
      input.welcomeMessage,
      BLUEPRINT_LIMITS.carebot.welcomeMessage
    ),
    quickPrompts: cleanStringList(
      input.quickPrompts,
      BLUEPRINT_LIMITS.carebot.maxPrompts,
      140
    ),
    customNotes: trimTo(input.customNotes, BLUEPRINT_LIMITS.carebot.customNotes),
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'carebotConfig', 'uk'), payload);
    await logAdminAudit(
      user,
      'update',
      'carebotConfig',
      `Updated CareBot AI UK config (${payload.enabled ? 'enabled' : 'disabled'})`
    );
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'carebotConfig/uk');
  }
}

export async function saveAdminUser(
  user: User,
  uid: string,
  existing: AdminUserDoc | null,
  input: { email: string; displayName: string; role: AdminRole }
): Promise<AdminUserDoc> {
  const cleanUid = uid.trim();
  const payload: Omit<AdminUserDoc, 'id'> = {
    email: trimTo(input.email.toLowerCase(), BLUEPRINT_LIMITS.adminUser.email),
    displayName: trimTo(input.displayName, BLUEPRINT_LIMITS.adminUser.displayName),
    role: input.role,
    addedAt: existing ? existing.addedAt : new Date().toISOString(),
    addedBy: user.uid,
  };
  try {
    await setDoc(doc(db, 'adminUsers', cleanUid), payload);
    await logAdminAudit(
      user,
      existing ? 'update' : 'create',
      'adminUsers',
      `${existing ? 'Updated' : 'Granted'} ${payload.role} role for ${payload.email}`
    );
    return { id: cleanUid, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `adminUsers/${cleanUid}`);
  }
}

export async function deleteAdminUser(
  user: User,
  uid: string,
  email: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'adminUsers', uid));
    await logAdminAudit(user, 'delete', 'adminUsers', `Revoked access for ${email}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adminUsers/${uid}`);
  }
}

export async function seedDefaultSiteData(user: User): Promise<void> {
  const now = new Date().toISOString();
  const batch = writeBatch(db);

  batch.set(doc(db, 'siteSettings', 'brand'), {
    name: BRAND_INFO.name,
    positioning: BRAND_INFO.positioning,
    heroHeadline: BRAND_INFO.heroHeadline,
    tagline: BRAND_INFO.tagline,
    email: BRAND_INFO.email,
    address: BRAND_INFO.address,
    channelNote: BRAND_INFO.channelNote,
    announcementEnabled: false,
    announcementText: '',
    announcementHref: '/contact/',
    fiverrProfileUrl: FIVERR_PROOF_LINKS.profileUrl,
    fiverrPortfolioUrl: FIVERR_PROOF_LINKS.portfolioUrl,
    updatedAt: now,
    updatedBy: user.uid,
  });

  CORE_SERVICE_TRACKS.forEach((track, idx) => {
    batch.set(doc(db, 'services', track.id), {
      index: track.index,
      title: track.title,
      subtitle: track.subtitle,
      description: track.description,
      standards: track.standards,
      deliverables: [...track.deliverables],
      routePath: track.routePath || '',
      anchorId: track.anchorId,
      visible: true,
      sortOrder: idx + 1,
      updatedAt: now,
      updatedBy: user.uid,
    });
  });

  CARE_PLAN_TIERS.forEach((plan, idx) => {
    batch.set(doc(db, 'carePlans', plan.id), {
      name: plan.name,
      audience: plan.audience,
      pricingLabel: plan.pricingLabel,
      summary: plan.summary,
      highlights: [...plan.highlights],
      highlighted: Boolean(plan.highlighted),
      visible: true,
      sortOrder: idx + 1,
      updatedAt: now,
      updatedBy: user.uid,
    });
  });

  HOMEPAGE_FAQS.forEach((faq, idx) => {
    batch.set(doc(db, 'faqs', faq.id), {
      question: faq.question,
      answer: faq.answer,
      category: 'Homepage',
      visible: true,
      sortOrder: idx + 1,
      updatedAt: now,
      updatedBy: user.uid,
    });
  });

  batch.set(doc(db, 'portfolio', FIVERR_PORTFOLIO_SHOWCASE.id), {
    eyebrow: FIVERR_PORTFOLIO_SHOWCASE.eyebrow,
    scope: FIVERR_PORTFOLIO_SHOWCASE.scope,
    title: FIVERR_PORTFOLIO_SHOWCASE.title,
    summary: FIVERR_PORTFOLIO_SHOWCASE.summary,
    serviceTracks: [...FIVERR_PORTFOLIO_SHOWCASE.serviceTracks],
    externalLabel: FIVERR_PORTFOLIO_SHOWCASE.externalLabel,
    externalUrl: FIVERR_PORTFOLIO_SHOWCASE.externalUrl,
    imageUrl: FIVERR_PORTFOLIO_SHOWCASE.imageUrl,
    imageAlt: FIVERR_PORTFOLIO_SHOWCASE.imageAlt,
    visible: true,
    sortOrder: 1,
    updatedAt: now,
    updatedBy: user.uid,
  });

  batch.set(doc(db, 'carebotConfig', 'uk'), {
    enabled: true,
    launcherLabel: 'CareBot AI',
    launcherSubLabel: 'Ask CareBot',
    welcomeMessage: CAREBOT_COPY.welcomeMessage,
    quickPrompts: CAREBOT_QUICK_QUESTIONS.slice(0, 7),
    customNotes: '',
    updatedAt: now,
    updatedBy: user.uid,
  });

  try {
    await batch.commit();
    await logAdminAudit(
      user,
      'seed',
      'workspace',
      'Imported default WPCarePoint UK site content into Firestore'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch:seedDefaultSiteData');
  }
}

export async function saveBookingSchedule(
  user: User,
  input: Omit<BookingScheduleDoc, 'timezone' | 'updatedAt' | 'updatedBy'>
): Promise<BookingScheduleDoc> {
  const workingDays = Array.from(
    new Set(input.workingDays.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))
  ).sort((a, b) => a - b);
  const timeSlots = Array.from(
    new Set(
      input.timeSlots
        .map((t) => t.trim())
        .filter((t) => /^\d{2}:\d{2}$/.test(t))
    )
  )
    .sort()
    .slice(0, BLUEPRINT_LIMITS.bookingSchedule.maxTimeSlots);
  const blockedDates = Array.from(
    new Set(
      input.blockedDates
        .map((d) => d.trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  )
    .sort()
    .slice(0, BLUEPRINT_LIMITS.bookingSchedule.maxBlockedDates);

  const payload: BookingScheduleDoc = {
    enabled: Boolean(input.enabled),
    timezone: 'Europe/London',
    workingDays: workingDays.length > 0 ? workingDays : [1, 2, 3, 4, 5],
    timeSlots:
      timeSlots.length > 0
        ? timeSlots
        : ['09:30', '10:30', '11:30', '14:00', '15:00', '16:00'],
    blockedDates,
    leadDaysAhead: Math.max(1, Math.min(90, Math.round(input.leadDaysAhead || 30))),
    noticeText: trimTo(
      input.noticeText,
      BLUEPRINT_LIMITS.bookingSchedule.noticeText
    ),
    updatedAt: new Date().toISOString(),
    updatedBy: user.uid,
  };

  try {
    await setDoc(doc(db, 'bookingSettings', 'schedule'), payload);
    await logAdminAudit(
      user,
      'update',
      'bookingSettings',
      `Updated UK booking availability (${payload.enabled ? 'enabled' : 'paused'}, ${payload.timeSlots.length} daily slots)`
    );
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'bookingSettings/schedule');
  }
}

export async function updateAppointmentDetails(
  user: User,
  existing: AppointmentDoc,
  nextStatus: AppointmentStatus,
  adminNotes?: string
): Promise<AppointmentDoc> {
  const now = new Date().toISOString();
  const cleanNotes =
    adminNotes !== undefined
      ? trimTo(adminNotes, BLUEPRINT_LIMITS.appointment.adminNotes)
      : existing.adminNotes;

  const updatedDoc: AppointmentDoc = {
    ...existing,
    status: nextStatus,
    ...(cleanNotes !== undefined ? { adminNotes: cleanNotes } : {}),
    updatedAt: now,
  };

  const updateFields: Record<string, unknown> = {
    status: nextStatus,
    updatedAt: now,
  };
  if (cleanNotes !== undefined) {
    updateFields.adminNotes = cleanNotes;
  }

  try {
    await runTransaction(db, async (tx) => {
      const slotRef = doc(db, 'appointmentSlots', existing.slotKey);
      const apptRef = doc(db, 'appointments', existing.id);
      const slotSnap = await tx.get(slotRef);

      if (nextStatus === 'cancelled') {
        if (
          slotSnap.exists() &&
          (slotSnap.data() as AppointmentSlotDoc).appointmentId === existing.id
        ) {
          tx.delete(slotRef);
        }
      } else if (existing.status === 'cancelled') {
        if (slotSnap.exists()) {
          const occupant = slotSnap.data() as AppointmentSlotDoc;
          if (occupant.appointmentId && occupant.appointmentId !== existing.id) {
            throw new Error(
              'Cannot restore this slot because another booking or block now occupies that UK time.'
            );
          }
          if (occupant.status === 'blocked') {
            throw new Error(
              'Cannot restore this slot because that UK time is manually blocked.'
            );
          }
        } else {
          tx.set(slotRef, {
            slotKey: existing.slotKey,
            date: existing.date,
            time: existing.time,
            status: 'booked',
            appointmentId: existing.id,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      tx.update(apptRef, updateFields);
    });

    await logAdminAudit(
      user,
      'update',
      'appointments',
      `Set booking ${existing.bookingRef} (${existing.clientName}) to ${nextStatus}`
    );
    return updatedDoc;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Cannot restore')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${existing.id}`);
  }
}

export async function rescheduleAppointmentSlot(
  user: User,
  existing: AppointmentDoc,
  newDate: string,
  newTime: string
): Promise<AppointmentDoc> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || !/^\d{2}:\d{2}$/.test(newTime)) {
    throw new Error('Please choose a valid UK date and HH:MM time.');
  }
  const newSlotKey = `${newDate}_${newTime.replace(':', '')}`;
  if (newSlotKey === existing.slotKey) {
    throw new Error('Selected slot matches the current booking date and time.');
  }

  const now = new Date().toISOString();

  try {
    await runTransaction(db, async (tx) => {
      const oldSlotRef = doc(db, 'appointmentSlots', existing.slotKey);
      const newSlotRef = doc(db, 'appointmentSlots', newSlotKey);
      const apptRef = doc(db, 'appointments', existing.id);

      const newSlotSnap = await tx.get(newSlotRef);
      if (newSlotSnap.exists()) {
        throw new Error(
          'That target UK time slot is already booked or blocked. Please choose an open slot.'
        );
      }

      const oldSlotSnap = await tx.get(oldSlotRef);
      if (
        oldSlotSnap.exists() &&
        (oldSlotSnap.data() as AppointmentSlotDoc).appointmentId === existing.id
      ) {
        tx.delete(oldSlotRef);
      }

      tx.set(newSlotRef, {
        slotKey: newSlotKey,
        date: newDate,
        time: newTime,
        status: 'booked',
        appointmentId: existing.id,
        createdAt: now,
        updatedAt: now,
      });

      tx.update(apptRef, {
        slotKey: newSlotKey,
        date: newDate,
        time: newTime,
        status: 'rescheduled',
        updatedAt: now,
      });
    });

    await logAdminAudit(
      user,
      'update',
      'appointments',
      `Rescheduled ${existing.bookingRef} to ${newDate} ${newTime} UK`
    );

    return {
      ...existing,
      slotKey: newSlotKey,
      date: newDate,
      time: newTime,
      status: 'rescheduled',
      updatedAt: now,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already booked')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${existing.id}`);
  }
}

export async function deleteAppointmentRecord(
  user: User,
  existing: AppointmentDoc
): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const apptRef = doc(db, 'appointments', existing.id);
      const slotRef = doc(db, 'appointmentSlots', existing.slotKey);
      const slotSnap = await tx.get(slotRef);
      if (
        slotSnap.exists() &&
        (slotSnap.data() as AppointmentSlotDoc).appointmentId === existing.id
      ) {
        tx.delete(slotRef);
      }
      tx.delete(apptRef);
    });

    await logAdminAudit(
      user,
      'delete',
      'appointments',
      `Deleted appointment ${existing.bookingRef} (${existing.clientName})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${existing.id}`);
  }
}

export async function markAppointmentConvertedToLead(
  user: User,
  existing: AppointmentDoc,
  leadId: string
): Promise<AppointmentDoc> {
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'appointments', existing.id), {
      convertedLeadId: leadId,
      updatedAt: now,
    });
    return {
      ...existing,
      convertedLeadId: leadId,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${existing.id}`);
  }
}

export async function toggleManualSlotBlock(
  user: User,
  dateIso: string,
  timeHHMM: string,
  currentlyBlocked: boolean
): Promise<AppointmentSlotDoc | null> {
  const slotKey = `${dateIso}_${timeHHMM.replace(':', '')}`;
  const slotRef = doc(db, 'appointmentSlots', slotKey);
  const now = new Date().toISOString();

  if (currentlyBlocked) {
    try {
      await deleteDoc(slotRef);
      await logAdminAudit(
        user,
        'delete',
        'appointmentSlots',
        `Unblocked UK booking slot ${dateIso} ${timeHHMM}`
      );
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `appointmentSlots/${slotKey}`);
    }
  }

  try {
    const payload: Omit<AppointmentSlotDoc, 'id'> = {
      slotKey,
      date: dateIso,
      time: timeHHMM,
      status: 'blocked',
      createdAt: now,
      updatedAt: now,
    };

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(slotRef);
      if (snap.exists()) {
        throw new Error(
          'That UK time slot is already booked or blocked.'
        );
      }
      tx.set(slotRef, payload);
    });

    await logAdminAudit(
      user,
      'create',
      'appointmentSlots',
      `Blocked UK booking slot ${dateIso} ${timeHHMM}`
    );

    return { id: slotKey, ...payload };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already booked')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `appointmentSlots/${slotKey}`);
  }
}
