import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMarkdownPost, type ParsedBlogPost } from '../../src/lib/markdownParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_BLOG_DIR = path.resolve(__dirname, '../../content/blog');

let cachedBuiltInPosts: ParsedBlogPost[] | null = null;
let cachedBuiltInSlugs: Set<string> | null = null;

/**
 * Loads the built-in Markdown guides from content/blog/*.md for server-side
 * slug collision checks, Overview metrics, dynamic sitemap/RSS merging, and tests.
 */
export function getBuiltInBlogPostsServer(): ParsedBlogPost[] {
  if (cachedBuiltInPosts) return cachedBuiltInPosts;
  try {
    if (!fs.existsSync(CONTENT_BLOG_DIR)) {
      cachedBuiltInPosts = [];
      cachedBuiltInSlugs = new Set();
      return cachedBuiltInPosts;
    }
    const files = fs
      .readdirSync(CONTENT_BLOG_DIR)
      .filter((f) => f.endsWith('.md'))
      .sort();
    const posts: ParsedBlogPost[] = [];
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(CONTENT_BLOG_DIR, file), 'utf-8');
        posts.push(parseMarkdownPost(raw));
      } catch {
        // Skip malformed file without breaking server startup
      }
    }
    posts.sort((a, b) => b.datePublished.localeCompare(a.datePublished));
    cachedBuiltInPosts = posts;
    cachedBuiltInSlugs = new Set(posts.map((p) => p.slug));
    return posts;
  } catch {
    cachedBuiltInPosts = [];
    cachedBuiltInSlugs = new Set();
    return cachedBuiltInPosts;
  }
}

export function getBuiltInBlogSlugsServer(): Set<string> {
  if (!cachedBuiltInSlugs) {
    getBuiltInBlogPostsServer();
  }
  return cachedBuiltInSlugs ?? new Set();
}

export function clearBuiltInBlogCacheForTest(): void {
  cachedBuiltInPosts = null;
  cachedBuiltInSlugs = null;
}
