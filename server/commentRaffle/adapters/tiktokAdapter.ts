import type { InspectLinkResult, SocialCommentAdapter, SocialPostMetadata, ValidatedSocialLink } from '../types';

const TIKTOK_OEMBED_ENDPOINT = 'https://www.tiktok.com/oembed';
const OEMBED_TIMEOUT_MS = 5000;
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

  // Official public oEmbed works on canonical tiktok.com URLs without OAuth or API keys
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
    const metadata = await fetchTikTokPublicOEmbed(link);

    return {
      link,
      metadata,
      collectionStatus: 'unavailable',
      reasonCode: 'TIKTOK_NO_PUBLIC_COMMENT_API',
      reasonTitle: 'Importação gratuita via publicação (TikTok)',
      reasonMessage:
        'Não é possível carregar os comentários automaticamente desta publicação sem autorização da plataforma. Abra a publicação, copie os comentários e importe-os aqui.',
      manualFallbackRecommended: true,
    };
  },
};
