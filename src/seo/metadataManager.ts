import type { AppTabId } from '../components/navigation/navConfig';
import type { AppLocale } from '../i18n/translations';
import {
  EPHEMERAL_QUERY_PARAMS,
  getTabSeoMetadata,
} from './routeRegistry';

export interface SyncMetadataOptions {
  activeTab: AppTabId;
  locale: AppLocale;
  isViewingExternalRaffle: boolean;
  search?: string;
}

export function hasEphemeralRaffleQuery(search: string): boolean {
  if (!search) return false;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    return EPHEMERAL_QUERY_PARAMS.some((key) => {
      const value = params.get(key);
      return typeof value === 'string' && value.trim().length > 0;
    });
  } catch {
    return false;
  }
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  if (tag.getAttribute('content') !== content) {
    tag.setAttribute('content', content);
  }
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  if (link.getAttribute('href') !== href) {
    link.setAttribute('href', href);
  }
}

/**
 * Synchronizes runtime document metadata (<title>, description, canonical, robots, OpenGraph/Twitter)
 * while enforcing canonical root hygiene and noindex on ephemeral query-string raffle lookups.
 */
export function syncDocumentMetadata({
  activeTab,
  locale,
  isViewingExternalRaffle,
  search,
}: SyncMetadataOptions): void {
  if (typeof document === 'undefined') return;

  const meta = getTabSeoMetadata(activeTab, locale);
  const queryStr =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  const shouldNoIndex = isViewingExternalRaffle || hasEphemeralRaffleQuery(queryStr);
  const robotsValue = shouldNoIndex ? 'noindex, follow' : 'index, follow';

  if (document.title !== meta.title) {
    document.title = meta.title;
  }

  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', robotsValue);
  upsertCanonicalLink(meta.canonicalUrl);

  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('property', 'og:locale', meta.ogLocale);

  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
}
