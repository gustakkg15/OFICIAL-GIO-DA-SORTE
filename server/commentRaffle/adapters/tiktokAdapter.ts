import type { InspectLinkResult, SocialCommentAdapter, SocialPostMetadata, ValidatedSocialLink } from '../types';
import { validateSocialUrl } from '../urlValidator';

const TIKTOK_OEMBED_ENDPOINT = 'https://www.tiktok.com/oembed';
const OEMBED_TIMEOUT_MS = 5000;
const SHORT_LINK_TIMEOUT_MS = 4000;
const MAX_REDIRECT_HOPS = 3;
const MAX_OEMBED_BYTES = 128 * 1024;

function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 1024) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

/**
 * Resolves TikTok mobile short links (vm.tiktok.com, vt.tiktok.com, tiktok.com/t/...)
 * to canonical tiktok.com/@user/video/ID URLs so public oEmbed works without OAuth/API keys.
 * Enforces strict SSRF protection: every redirect hop must pass validateSocialUrl for TikTok.
 */
export async function resolveTikTokShortLinkSafely(
  link: ValidatedSocialLink,
  fetchImpl: typeof fetch = fetch
): Promise<ValidatedSocialLink> {
  if (!link.isShortLink) {
    return link;
  }

  let currentLink = link;
  let currentUrl = link.normalizedUrl;

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop++) {
    try {
      const response = await fetchImpl(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent': 'GIODaSorte/2.0 (TikTok Short Link Resolver)',
        },
        signal: AbortSignal.timeout(SHORT_LINK_TIMEOUT_MS),
      });

      // Immediately cancel body consumption to avoid downloading HTML payloads
      try {
        await response.body?.cancel();
      } catch {
        // Ignore stream cancel errors
      }

      if (response.status < 300 || response.status >= 400) {
        break;
      }

      const locationHeader = response.headers.get('location');
      if (!locationHeader || locationHeader.length > 2048) {
        break;
      }

      let resolvedTarget: string;
      try {
        resolvedTarget = new URL(locationHeader, currentUrl).toString();
      } catch {
        break;
      }

      // Strictly enforce TikTok host allowlist & HTTPS-only validation on EVERY hop
      const validated = validateSocialUrl(resolvedTarget);
      if (!validated.ok || validated.link.platform !== 'tiktok') {
        break;
      }

      currentLink = {
        ...validated.link,
        originalUrl: link.originalUrl,
      };
      currentUrl = validated.link.normalizedUrl;

      if (!validated.link.isShortLink) {
        return currentLink;
      }
    } catch {
      break;
    }
  }

  return currentLink;
}

async function fetchTikTokPublicOEmbed(link: ValidatedSocialLink): Promise<SocialPostMetadata> {
  const checkedAt = new Date().toISOString();
  const baseMetadata: SocialPostMetadata = {
    platform: 'tiktok',
    normalizedUrl: link.normalizedUrl,
    postId: link.postId,
    authorName: link.authorHandleHint,
    embedAvailable: false,
    metadataSource: 'url_validation_only',
    checkedAt,
  };

  // Official public oEmbed works on canonical tiktok.com URLs without OAuth, API keys or homologação
  const oembedUrl = `${TIKTOK_OEMBED_ENDPOINT}?url=${encodeURIComponent(link.normalizedUrl)}`;

  try {
    const response = await fetch(oembedUrl, {
      method: 'GET',
      redirect: 'error',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'GIODaSorte/2.0 (Official oEmbed Metadata Lookup)',
      },
      signal: AbortSignal.timeout(OEMBED_TIMEOUT_MS),
    });

    if (!response.ok) {
      return baseMetadata;
    }

    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > MAX_OEMBED_BYTES) {
      return baseMetadata;
    }

    const rawText = await response.text();
    if (rawText.length > MAX_OEMBED_BYTES) {
      return baseMetadata;
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    const title = typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 300) : undefined;
    const authorName =
      typeof parsed.author_name === 'string' && parsed.author_name.trim()
        ? parsed.author_name.trim().slice(0, 120)
        : link.authorHandleHint;
    const authorUrl = isSafeHttpsUrl(parsed.author_url) ? parsed.author_url : undefined;
    const thumbnailUrl = isSafeHttpsUrl(parsed.thumbnail_url) ? parsed.thumbnail_url : undefined;
    const hasHtml = typeof parsed.html === 'string' && parsed.html.trim().length > 0;

    return {
      platform: 'tiktok',
      normalizedUrl: link.normalizedUrl,
      postId: link.postId,
      title,
      authorName,
      authorUrl,
      thumbnailUrl,
      embedAvailable: hasHtml,
      metadataSource: 'tiktok_oembed_official',
      checkedAt,
    };
  } catch {
    // Graceful degradation if TikTok oEmbed times out or is unreachable
    return baseMetadata;
  }
}

export const tiktokAdapter: SocialCommentAdapter = {
  platform: 'tiktok',

  async inspectLink(link: ValidatedSocialLink): Promise<InspectLinkResult> {
    const resolvedLink = await resolveTikTokShortLinkSafely(link);
    const metadata = await fetchTikTokPublicOEmbed(resolvedLink);

    return {
      link: resolvedLink,
      metadata,
      collectionStatus: 'unavailable',
      reasonCode: 'TIKTOK_NO_PUBLIC_COMMENT_API',
      reasonTitle: 'Modo TikTok PRO sem homologação ativo',
      reasonMessage:
        'Vídeo validado sem precisar de aprovação de app, OAuth ou chave da API do TikTok. Use o Coletor Rápido do navegador, cole os comentários copiados do vídeo ou envie um arquivo CSV/TXT/JSON abaixo.',
      manualFallbackRecommended: true,
    };
  },
};
