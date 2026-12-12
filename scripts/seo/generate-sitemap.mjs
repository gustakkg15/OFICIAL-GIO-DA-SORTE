#!/usr/bin/env node
/**
 * Generates public/sitemap.xml for GIO DA SORTE (https://giodasorte.com.br).
 * Zero external dependencies — run via `node scripts/seo/generate-sitemap.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..');

const SITE_ORIGIN = 'https://giodasorte.com.br';
const todayIso = new Date().toISOString().slice(0, 10);

const PUBLIC_ROUTES = [
  {
    path: '/',
    changefreq: 'weekly',
    priority: '1.0',
  },
];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSitemapXml(routes, lastmod) {
  const urls = routes
    .map((route) => {
      const normalized = route.path.startsWith('/') ? route.path : `/${route.path}`;
      const loc = `${SITE_ORIGIN}${normalized}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        `    <changefreq>${escapeXml(route.changefreq)}</changefreq>`,
        `    <priority>${escapeXml(route.priority)}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    '</urlset>',
    '',
  ].join('\n');
}

const xml = buildSitemapXml(PUBLIC_ROUTES, todayIso);
const outputPath = path.join(projectRoot, 'public', 'sitemap.xml');
fs.writeFileSync(outputPath, xml, 'utf8');
console.log(`[SEO] Generated ${path.relative(projectRoot, outputPath)} (${PUBLIC_ROUTES.length} URL(s))`);
