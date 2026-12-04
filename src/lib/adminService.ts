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
  setDoc,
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
  type AuditLogDoc,
  type CareBotConfigDoc,
  type CarePlanDoc,
  type ClientLeadDoc,
  type FaqItemDoc,
  type PortfolioItemDoc,
  type ServiceTrackDoc,
  type SiteSettingsDoc,
} from './adminTypes';

export interface ResolvedAdminAccess {
  allowed: boolean;
  role: AdminRole | null;
  isPrimaryOwner: boolean;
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
  } catch {
    return { allowed: false, role: null, isPrimaryOwner: false };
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
  const actorEmail = user.email || PRIMARY_ADMIN_EMAIL;
  try {
    await addDoc(collection(db, 'auditLogs'), {
      action: trimTo(action, BLUEPRINT_LIMITS.audit.action),
      entity: trimTo(entity, BLUEPRINT_LIMITS.audit.entity),
      summary: trimTo(summary, BLUEPRINT_LIMITS.audit.summary),
      actorUid: user.uid,
      actorEmail: trimTo(actorEmail, 160),
      createdAt: new Date().toISOString(),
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
  leads: ClientLeadDoc[];
  carebotConfig: CareBotConfigDoc | null;
  adminUsers: AdminUserDoc[];
  auditLogs: AuditLogDoc[];
}

export async function loadAdminWorkspace(
  role: AdminRole
): Promise<AdminWorkspaceSnapshot> {
  const isAdmin = role === 'admin';

  const [
    settingsSnap,
    servicesSnap,
    plansSnap,
    faqsSnap,
    portfolioSnap,
    carebotSnap,
    leadsSnap,
    usersSnap,
    auditSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'siteSettings', 'brand')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'siteSettings/brand')
    ),
    getDocs(query(collection(db, 'services'), orderBy('sortOrder', 'asc'))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'services')
    ),
    getDocs(query(collection(db, 'carePlans'), orderBy('sortOrder', 'asc'))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'carePlans')
    ),
    getDocs(query(collection(db, 'faqs'), orderBy('sortOrder', 'asc'))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'faqs')
    ),
    getDocs(query(collection(db, 'portfolio'), orderBy('sortOrder', 'asc'))).catch(
      (e) => handleFirestoreError(e, OperationType.LIST, 'portfolio')
    ),
    getDoc(doc(db, 'carebotConfig', 'uk')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, 'carebotConfig/uk')
    ),
    isAdmin
      ? getDocs(
          query(collection(db, 'leads'), orderBy('updatedAt', 'desc'), limit(200))
        ).catch((e) => handleFirestoreError(e, OperationType.LIST, 'leads'))
      : Promise.resolve(null),
    isAdmin
      ? getDocs(collection(db, 'adminUsers')).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, 'adminUsers')
        )
      : Promise.resolve(null),
    isAdmin
      ? getDocs(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(80))
        ).catch((e) => handleFirestoreError(e, OperationType.LIST, 'auditLogs'))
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
    carebotConfig: carebotSnap.exists()
      ? (carebotSnap.data() as CareBotConfigDoc)
      : null,
    leads: leadsSnap
      ? leadsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClientLeadDoc, 'id'>),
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
