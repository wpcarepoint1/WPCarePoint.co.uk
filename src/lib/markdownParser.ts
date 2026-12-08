export type MarkdownBlock =
  | { type: 'h2'; id: string; text: string }
  | { type: 'h3'; id: string; text: string }
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] };

export interface BlogPostFrontmatter {
  title: string;
  metaTitle: string;
  slug: string;
  description: string;
  category: string;
  datePublished: string;
  dateModified: string;
  readingTime: string;
  author: string;
  relatedServicePath: string;
  relatedServiceLabel: string;
}

export interface ParsedBlogPost extends BlogPostFrontmatter {
  routePath: string;
  canonicalUrl: string;
  blocks: MarkdownBlock[];
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

/**
 * Parses a YAML-style frontmatter block (`--- ... ---`) and lightweight
 * Markdown body (h2, h3, paragraphs, unordered lists) into structured blocks.
 * Pure TypeScript with zero DOM / Node dependencies so both browser React views
 * and the Vite build prerenderer share one parser.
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
      value = value.slice(1, -1);
    }
    meta[key] = value;
  }

  const slug = (meta.slug || '').trim().toLowerCase();
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    throw new Error(`Invalid blog post slug: "${slug}"`);
  }

  const blocks: MarkdownBlock[] = [];
  const lines = bodyRaw.split('\n');
  let paragraphLines: string[] = [];
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'p', text: paragraphLines.join(' ').trim() });
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'ul', items: [...listItems] });
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    if (line.startsWith('## ')) {
      flushParagraph();
      flushList();
      const text = line.slice(3).trim();
      blocks.push({ type: 'h2', id: slugifyHeading(text), text });
      continue;
    }
    if (line.startsWith('### ')) {
      flushParagraph();
      flushList();
      const text = line.slice(4).trim();
      blocks.push({ type: 'h3', id: slugifyHeading(text), text });
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      flushParagraph();
      listItems.push(line.slice(2).trim());
      continue;
    }
    flushList();
    paragraphLines.push(line);
  }
  flushParagraph();
  flushList();

  const routePath = `/blog/${slug}/`;
  return {
    title: meta.title || slug,
    metaTitle: meta.metaTitle || meta.title || slug,
    slug,
    description: meta.description || '',
    category: meta.category || 'Technical Guide',
    datePublished: meta.datePublished || '2026-12-08',
    dateModified: meta.dateModified || meta.datePublished || '2026-12-08',
    readingTime: meta.readingTime || '5 min read',
    author: meta.author || 'WPCarePoint Engineering Team',
    relatedServicePath: meta.relatedServicePath || '/services/',
    relatedServiceLabel: meta.relatedServiceLabel || 'Explore UK Services',
    routePath,
    canonicalUrl: `https://wpcarepoint.co.uk${routePath}`,
    blocks,
  };
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'code'; value: string };

/**
 * Safely tokenises inline **bold** and `code` spans without raw HTML injection.
 */
export function tokeniseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const segment = match[0];
    if (segment.startsWith('**') && segment.endsWith('**')) {
      tokens.push({ type: 'bold', value: segment.slice(2, -2) });
    } else if (segment.startsWith('`') && segment.endsWith('`')) {
      tokens.push({ type: 'code', value: segment.slice(1, -1) });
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
