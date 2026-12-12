import type { AppTabId } from '../components/navigation/navConfig';
import type { AppLocale } from '../i18n/translations';

export const SITE_ORIGIN = 'https://giodasorte.com.br';
export const SITE_NAME = 'GIO DA SORTE';
export const OG_IMAGE_URL = `${SITE_ORIGIN}/og-image.jpg`;
export const LOGO_URL = `${SITE_ORIGIN}/assets/aistudio/Logo__G__neon_com_trevo_verde_a2633fdd.png`;

export interface PublicRouteDefinition {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  indexable: boolean;
}

/**
 * Single source of truth for public indexable SPA routes (Phase 1).
 * Shared with server.ts so Cloud Run serves HTTP 200 for known routes
 * and HTTP 404 (with X-Robots-Tag: noindex, nofollow) for unknown paths.
 */
export const PUBLIC_SITEMAP_ROUTES: readonly PublicRouteDefinition[] = [
  {
    path: '/',
    changefreq: 'weekly',
    priority: '1.0',
    indexable: true,
  },
] as const;

export const KNOWN_PUBLIC_PATHS: ReadonlySet<string> = new Set([
  ...PUBLIC_SITEMAP_ROUTES.map((route) => route.path),
  '/index.html',
]);

/**
 * Query parameters that open ephemeral public raffle views.
 * These URLs must keep canonical="/" and set robots="noindex, follow"
 * to avoid duplicate indexing and protect temporary draw pages.
 */
export const EPHEMERAL_QUERY_PARAMS = ['sorteio', 'code', 'raffle'] as const;

export interface SeoMetadataEntry {
  title: string;
  description: string;
  canonicalUrl: string;
  ogLocale: string;
}

const DEFAULT_SEO_BY_LOCALE: Record<AppLocale, Omit<SeoMetadataEntry, 'canonicalUrl'>> = {
  'pt-BR': {
    title: 'GIO DA SORTE – Plataforma de Sorteios ao Vivo e Moedas',
    description:
      'Plataforma gratuita de sorteios ao vivo para TikTok LIVE e streamers: sorteio proporcional por moedas, globo e roleta, OBS Overlay e auditoria CSPRNG.',
    ogLocale: 'pt_BR',
  },
  'en-US': {
    title: 'GIO DA SORTE – Live Coin & Ticket Giveaway Platform',
    description:
      'Free live giveaway platform for TikTok LIVE and streamers: proportional coin-to-ticket draws, animated globe & wheel, OBS Overlay, and CSPRNG audit.',
    ogLocale: 'en_US',
  },
  'es-ES': {
    title: 'GIO DA SORTE – Plataforma de Sorteos en Vivo y Monedas',
    description:
      'Plataforma gratuita de sorteos en vivo para TikTok LIVE y streamers: sorteos proporcionales por monedas, globo y ruleta, OBS Overlay y auditoría CSPRNG.',
    ogLocale: 'es_ES',
  },
};

const TAB_TITLE_BY_LOCALE: Record<AppLocale, Record<AppTabId, string>> = {
  'pt-BR': {
    draw: 'GIO DA SORTE – Plataforma de Sorteios ao Vivo e Moedas',
    search: 'Consultar Bilhetes da Sorte | GIO DA SORTE',
    stats: 'Estatísticas e Probabilidades | GIO DA SORTE',
    history: 'Histórico e Auditoria de Sorteios | GIO DA SORTE',
    help: 'Como Funciona o Sorteio por Moedas | GIO DA SORTE',
    support: 'Suporte e Contato | GIO DA SORTE',
  },
  'en-US': {
    draw: 'GIO DA SORTE – Live Coin & Ticket Giveaway Platform',
    search: 'Lucky Ticket Lookup | GIO DA SORTE',
    stats: 'Draw Stats & Probabilities | GIO DA SORTE',
    history: 'Draw History & Audit Log | GIO DA SORTE',
    help: 'How Coin Giveaways Work | GIO DA SORTE',
    support: 'Support & Help Center | GIO DA SORTE',
  },
  'es-ES': {
    draw: 'GIO DA SORTE – Plataforma de Sorteos en Vivo y Monedas',
    search: 'Consultar Boletos de la Suerte | GIO DA SORTE',
    stats: 'Estadísticas y Probabilidades | GIO DA SORTE',
    history: 'Historial y Auditoría de Sorteos | GIO DA SORTE',
    help: 'Cómo Funciona el Sorteo por Monedas | GIO DA SORTE',
    support: 'Soporte y Ayuda | GIO DA SORTE',
  },
};

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const clean = pathname.split('?')[0].split('#')[0];
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

export function isKnownPublicPath(pathname: string): boolean {
  return KNOWN_PUBLIC_PATHS.has(normalizePathname(pathname));
}

export function getTabSeoMetadata(activeTab: AppTabId, locale: AppLocale): SeoMetadataEntry {
  const base = DEFAULT_SEO_BY_LOCALE[locale] || DEFAULT_SEO_BY_LOCALE['pt-BR'];
  const tabTitles = TAB_TITLE_BY_LOCALE[locale] || TAB_TITLE_BY_LOCALE['pt-BR'];
  return {
    title: tabTitles[activeTab] || base.title,
    description: base.description,
    canonicalUrl: `${SITE_ORIGIN}/`,
    ogLocale: base.ogLocale,
  };
}
