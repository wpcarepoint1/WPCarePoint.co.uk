import type { PublicPortfolioCaseStudy } from './portfolioTypes';

let cachedProjects: PublicPortfolioCaseStudy[] | null = null;
let inflightPromise: Promise<PublicPortfolioCaseStudy[]> | null = null;

async function fetchJsonSafely(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) return null;
    const parsed = (await res.json()) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Fetches verified, published, sanitised portfolio projects.
 * Tries the Express API first (local dev / Node server) and cleanly falls back
 * to the build-generated static snapshot (/data/portfolio-public.json) on static hosting.
 */
export async function fetchPublicPortfolioProjects(
  forceRefresh = false
): Promise<PublicPortfolioCaseStudy[]> {
  if (!forceRefresh && cachedProjects !== null) {
    return cachedProjects;
  }
  if (!forceRefresh && inflightPromise) {
    return inflightPromise;
  }
  inflightPromise = (async () => {
    const apiData = await fetchJsonSafely('/api/portfolio/public');
    if (apiData && Array.isArray(apiData.projects)) {
      const list = apiData.projects as PublicPortfolioCaseStudy[];
      cachedProjects = list;
      return list;
    }

    const staticData = await fetchJsonSafely('/data/portfolio-public.json');
    if (staticData && Array.isArray(staticData.projects)) {
      const list = staticData.projects as PublicPortfolioCaseStudy[];
      cachedProjects = list;
      return list;
    }

    return [];
  })().finally(() => {
    inflightPromise = null;
  });
  return inflightPromise;
}

export async function fetchPublicPortfolioCaseStudy(
  slug: string
): Promise<PublicPortfolioCaseStudy | null> {
  const clean = slug.trim().toLowerCase();
  if (!clean) return null;

  const apiData = await fetchJsonSafely(`/api/portfolio/public/${encodeURIComponent(clean)}`);
  if (apiData && apiData.project && typeof apiData.project === 'object') {
    return apiData.project as PublicPortfolioCaseStudy;
  }

  // Fallback to static snapshot for static GitHub Pages deployments
  const all = await fetchPublicPortfolioProjects();
  return all.find((p) => p.slug === clean) ?? null;
}

export function clearPublicPortfolioCache(): void {
  cachedProjects = null;
}
