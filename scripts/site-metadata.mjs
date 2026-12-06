import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

function guideGroup(path) {
  if (/^\/guides\/index(?:\.[a-z]{2})?\.html$/.test(path)) return 'library';
  if (/^\/guides\/credits(?:\.[a-z]{2})?\.html$/.test(path)) return 'credits';

  const article = /^\/guides\/[a-z]{2}\/([^/]+)\.html$/.exec(path);
  return article ? 'article/' + article[1] : undefined;
}

function languageLinks(versions) {
  if (!versions || versions.size < 2) return [];

  const links = [...versions]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([language, url]) =>
      '<link rel="alternate" hreflang="' + language + '" href="' + url + '">');
  if (versions.has('en')) {
    links.push('<link rel="alternate" hreflang="x-default" href="' + versions.get('en') + '">');
  }
  return links;
}

function rewritePage(page, canonicalPaths, groups, googleTag) {
  const headPattern = /(<head(?:\s[^>]*)?>)([\s\S]*?)(<\/head\s*>)/i;
  if (!headPattern.test(page.html)) throw new Error('Missing HTML head in ' + page.file);

  const metadata = [
    '<link rel="canonical" href="' + page.url.href + '">',
    ...languageLinks(groups.get(page.group)),
  ].join('\n');

  const html = page.html.replace(headPattern, (_, opening, contents, closing) => {
    const head = contents.replace(/<link\b[^>]*>/gi, (tag) => {
      const isCanonical = /\brel=["']canonical["']/i.test(tag);
      const isTranslation = /\brel=["']alternate["']/i.test(tag) && /\bhreflang\s*=/i.test(tag);
      return isCanonical || isTranslation ? '' : tag;
    });
    const analytics = head.includes(googleTag) ? '' : '\n' + googleTag + '\n';
    return opening + analytics + head + '\n' + metadata + '\n' + closing;
  });

  return html.replace(/<a\b[^>]*>/gi, (anchor) =>
    anchor.replace(/(\bhref=)(["'])([^"']+)\2/i, (match, attribute, quote, href) => {
      const target = new URL(href, page.url);
      const canonical = canonicalPaths.get(target.pathname);
      if (target.origin !== page.url.origin || !canonical) return match;

      return attribute + quote + canonical + target.search + target.hash + quote;
    }));
}

function indexable(page) {
  if (page.group === 'credits') return false;

  const meta = page.html.match(/<meta\b[^>]*>/gi) ?? [];
  return !meta.some((tag) =>
    /\bname=["'](?:robots|googlebot)["']/i.test(tag) && /\bcontent=["'][^"']*\bnoindex\b/i.test(tag));
}

export async function writeSiteMetadata(dir, site, googleTag) {
  const root = fileURLToPath(dir);
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((file) => file.isFile() && file.name.endsWith('.html'));
  const groups = new Map();
  const canonicalPaths = new Map();

  const pages = await Promise.all(files.map(async (entry) => {
    const file = join(entry.parentPath, entry.name);
    const path = '/' + relative(root, file).split(sep).map(encodeURIComponent).join('/');
    const canonical = path.endsWith('/index.html') ? path.slice(0, -10) : path.slice(0, -5);
    const url = new URL(canonical, site);
    const html = await readFile(file, 'utf8');
    canonicalPaths.set(path, canonical);

    const group = guideGroup(path);
    if (group) {
      const language = /<html\b[^>]*\blang=(["'])([a-z]{2}(?:-[a-z]{2})?)\1/i.exec(html)?.[2];
      const versions = groups.get(group) ?? new Map();
      if (!language || versions.has(language)) throw new Error('Missing or duplicate language for ' + path);
      versions.set(language, url.href);
      groups.set(group, versions);
    }
    return { file, html, group, url };
  }));

  for (const page of pages) {
    await writeFile(page.file, rewritePage(page, canonicalPaths, groups, googleTag), 'utf8');
  }

  const urls = pages.filter(indexable).map((page) => page.url.href).sort();
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => '  <url><loc>' + url + '</loc></url>'),
    '</urlset>',
    '',
  ].join('\n');
  await writeFile(join(root, 'sitemap.xml'), sitemap, 'utf8');

  return { pages: pages.length, urls: urls.length };
}
