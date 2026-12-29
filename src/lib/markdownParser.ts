export type MarkdownBlock =
  | { type: 'h2'; id: string; text: string }
  | { type: 'h3'; id: string; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'image'; src: string; alt: string };

export interface BlogPostFrontmatter {
  title: string;
  metaTitle: string;
  slug: string;
  description: string;
  excerpt?: string;
  summaryAnswer?: string;
  category: string;
  tags?: string[];
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  ogTitle?: string;
  ogDescription?: string;
  canonicalOverride?: string;
  datePublished: string;
  dateModified: string;
  readingTime: string;
  author: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
  companionPostPath?: string;
  companionPostLabel?: string;
}

export interface ParsedBlogPost extends BlogPostFrontmatter {
  routePath: string;
  canonicalUrl: string;
  blocks: MarkdownBlock[];
}

export function isStaticDocumentPath(href: string): boolean {
  const clean = href.split('#')[0].split('?')[0].trim().toLowerCase();
  if (!clean.startsWith('/') || clean.startsWith('//')) {
    return false;
  }
  if (
    clean === '/rss.xml' ||
    clean === '/sitemap.xml' ||
    clean === '/robots.txt' ||
    clean === '/llms.txt' ||
    clean === '/llms-full.txt'
  ) {
    return true;
  }
  return /\.(?:txt|xml|json|pdf|ics|png|jpe?g|webp|svg|ico|avif)$/i.test(clean);
}

/**
 * Validates image URLs so only same-origin relative paths (excluding //) or
 * explicit https:// URLs are permitted. Blocks javascript:, data:, vbscript:, etc.
 */
export function isSafeBlogImageUrl(raw: string | undefined | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (/[\u0000-\u001F\u007F"'<>\\]/.test(trimmed)) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !trimmed.includes('..');
  }
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Validates optional canonical URL override (same-site HTTPS or root-relative /blog/.../).
 */
export function isSafeCanonicalUrl(raw: string | undefined | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return false;
  if (/[\u0000-\u001F\u007F"'<>\\\s]/.test(trimmed)) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !trimmed.includes('..');
  }
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Sanitises authored Markdown by stripping executable HTML tags, event handlers,
 * and dangerous URI schemes while keeping legitimate Markdown structure intact.
 */
export function sanitizeBlogMarkdown(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  let out = raw.replace(/\r\n/g, '\n');
  // Remove script/style/iframe/object/embed/svg/math blocks completely
  out = out.replace(
    /<(script|style|iframe|object|embed|svg|math|form|textarea|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,
    ''
  );
  // Remove standalone dangerous or raw HTML tags (preserve code spans separately if needed)
  out = out.replace(
    /<\/?(script|style|iframe|object|embed|svg|math|form|input|button|select|option|textarea|link|meta|base|frame|frameset|applet|img|video|audio|source|body|html|head)\b[^>]*\/?>/gi,
    ''
  );
  // Neutralise inline event handler attributes if any stray tag remains
  out = out.replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Neutralise javascript:, vbscript:, and data: links/images in Markdown syntax
  out = out.replace(
    /(!?\[[^\]]*\])\((?:\s*(?:javascript|vbscript|data)\s*:[^)]*)\)/gi,
    '$1(#)'
  );
  return out.trim();
}

export function estimateReadingTime(markdown: string): string {
  const words = (markdown || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_`|[\]()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 220));
  return `${mins} min read`;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

function isTableRowLine(line: string): boolean {
  return line.startsWith('|') && line.endsWith('|') && line.length > 2;
}

function isTableDelimiterLine(line: string): boolean {
  return /^\|(?:\s*:?-{2,}:?\s*\|)+$/.test(line);
}

function splitTableCells(line: string): string[] {
  return line
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * Parses a YAML-style frontmatter block (`--- ... ---`) and lightweight
 * Markdown body (h2, h3, paragraphs, unordered/ordered lists, blockquotes,
 * tables, safe images) into structured blocks. Pure TypeScript with zero
 * DOM / Node dependencies so both browser React views and Vite prerender share it.
 */
export function parseMarkdownPost(raw: string): ParsedBlogPost {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    throw new Error('Markdown post is missing valid --- frontmatter block.');
  }

  const [, fmRaw, bodyRaw] = match;
  const meta: Record<string, string> = {};
  for (const line of fmRaw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    let value = trimmed.slice(colonIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).replace(/\\"/g, '"');
    }
    meta[key] = value;
  }

  const slug = (meta.slug || '').trim().toLowerCase();
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    throw new Error(`Invalid blog post slug: "${slug}"`);
  }

  const safeBody = sanitizeBlogMarkdown(bodyRaw);
  const blocks: MarkdownBlock[] = [];
  const usedHeadingIds = new Map<string, number>();
  const allocateHeadingId = (text: string): string => {
    const base = slugifyHeading(text) || 'section';
    const seen = usedHeadingIds.get(base) ?? 0;
    usedHeadingIds.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };
  const lines = safeBody.split('\n');
  let paragraphLines: string[] = [];
  let ulItems: string[] = [];
  let olItems: string[] = [];
  let quoteLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'p', text: paragraphLines.join(' ').trim() });
      paragraphLines = [];
    }
  };

  const flushUl = () => {
    if (ulItems.length > 0) {
      blocks.push({ type: 'ul', items: [...ulItems] });
      ulItems = [];
    }
  };

  const flushOl = () => {
    if (olItems.length > 0) {
      blocks.push({ type: 'ol', items: [...olItems] });
      olItems = [];
    }
  };

  const flushQuote = () => {
    if (quoteLines.length > 0) {
      blocks.push({ type: 'blockquote', lines: [...quoteLines] });
      quoteLines = [];
    }
  };

  const flushAll = () => {
    flushParagraph();
    flushUl();
    flushOl();
    flushQuote();
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      flushAll();
      continue;
    }
    if (line.startsWith('## ')) {
      flushAll();
      const text = line.slice(3).trim();
      blocks.push({ type: 'h2', id: allocateHeadingId(text), text });
      continue;
    }
    if (line.startsWith('### ')) {
      flushAll();
      const text = line.slice(4).trim();
      blocks.push({ type: 'h3', id: allocateHeadingId(text), text });
      continue;
    }
    const imageMatch = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imageMatch) {
      flushAll();
      const alt = imageMatch[1].trim();
      const src = imageMatch[2].trim();
      if (isSafeBlogImageUrl(src)) {
        blocks.push({ type: 'image', src, alt: alt || 'Article illustration' });
      }
      continue;
    }
    if (
      isTableRowLine(line) &&
      i + 1 < lines.length &&
      isTableDelimiterLine(lines[i + 1].trim())
    ) {
      flushAll();
      const headers = splitTableCells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!isTableRowLine(rowLine)) {
          i -= 1;
          break;
        }
        const cells = splitTableCells(rowLine);
        if (cells.length > 0) {
          rows.push(headers.map((_, colIdx) => cells[colIdx] ?? ''));
        }
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }
    if (line.startsWith('>')) {
      flushParagraph();
      flushUl();
      flushOl();
      quoteLines.push(line.replace(/^>\s?/, '').trim());
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      flushParagraph();
      flushOl();
      flushQuote();
      ulItems.push(line.slice(2).trim());
      continue;
    }
    const olMatch = line.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      flushParagraph();
      flushUl();
      flushQuote();
      olItems.push(olMatch[1].trim());
      continue;
    }
    flushUl();
    flushOl();
    flushQuote();
    paragraphLines.push(line);
  }
  flushAll();

  const routePath = `/blog/${slug}/`;
  const parsedTags = meta.tags
    ? meta.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 12)
    : undefined;
  const featuredImageUrl =
    meta.featuredImageUrl && isSafeBlogImageUrl(meta.featuredImageUrl)
      ? meta.featuredImageUrl.trim()
      : undefined;
  const canonicalOverride =
    meta.canonicalUrl && isSafeCanonicalUrl(meta.canonicalUrl)
      ? meta.canonicalUrl.startsWith('/')
        ? `https://wpcarepoint.co.uk${meta.canonicalUrl}`
        : meta.canonicalUrl
      : undefined;

  return {
    title: meta.title || slug,
    metaTitle: meta.metaTitle || meta.title || slug,
    slug,
    description: meta.description || meta.excerpt || '',
    excerpt: meta.excerpt || undefined,
    summaryAnswer: meta.summaryAnswer || undefined,
    category: meta.category || 'Technical Guide',
    tags: parsedTags && parsedTags.length > 0 ? parsedTags : undefined,
    featuredImageUrl,
    featuredImageAlt: meta.featuredImageAlt || undefined,
    ogTitle: meta.ogTitle || undefined,
    ogDescription: meta.ogDescription || undefined,
    canonicalOverride,
    datePublished: meta.datePublished || '2026-12-08',
    dateModified: meta.dateModified || meta.datePublished || '2026-12-08',
    readingTime: meta.readingTime || estimateReadingTime(safeBody),
    author: meta.author || 'WPCarePoint Engineering Team',
    relatedServicePath: meta.relatedServicePath || '/services/',
    relatedServiceLabel: meta.relatedServiceLabel || 'Explore UK Services',
    companionPostPath: meta.companionPostPath || undefined,
    companionPostLabel: meta.companionPostLabel || undefined,
    routePath,
    canonicalUrl: canonicalOverride || `https://wpcarepoint.co.uk${routePath}`,
    blocks,
  };
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

function isSafeMarkdownHref(href: string): boolean {
  if (href.startsWith('/') && !href.startsWith('//')) {
    return true;
  }
  if (/^#[a-z0-9][a-z0-9_-]*$/i.test(href)) {
    return true;
  }
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+(?:\?.*)?$/i.test(href)) {
    return true;
  }
  return href.startsWith('https://') || href.startsWith('http://');
}

/**
 * Safely tokenises inline **bold**, *italic*, `code`, and validated [label](href)
 * links without raw HTML injection.
 */
export function tokeniseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(\*\*[^*]+\*\*|(?<!\*)\*[^*\n]+\*(?!\*)|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const segment = match[0];
    if (segment.startsWith('**') && segment.endsWith('**')) {
      tokens.push({ type: 'bold', value: segment.slice(2, -2) });
    } else if (segment.startsWith('*') && segment.endsWith('*') && segment.length > 2) {
      tokens.push({ type: 'italic', value: segment.slice(1, -1) });
    } else if (segment.startsWith('`') && segment.endsWith('`')) {
      tokens.push({ type: 'code', value: segment.slice(1, -1) });
    } else if (segment.startsWith('[')) {
      const linkMatch = segment.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (linkMatch && isSafeMarkdownHref(linkMatch[2])) {
        tokens.push({ type: 'link', label: linkMatch[1], href: linkMatch[2] });
      } else {
        tokens.push({ type: 'text', value: segment });
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return tokens;
}

export function formatUkDate(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const day = Number.parseInt(match[3], 10);
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  return `${day} ${months[monthIdx] ?? match[2]} ${match[1]}`;
}
