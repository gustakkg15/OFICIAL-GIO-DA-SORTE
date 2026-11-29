import type { InspectLinkResult, SocialCommentAdapter, SocialPostMetadata, ValidatedSocialLink } from '../types';

const INSTAGRAM_OEMBED_ENDPOINT = 'https://graph.facebook.com/v25.0/instagram_oembed';
const OEMBED_TIMEOUT_MS = 5000;
const MAX_OEMBED_BYTES = 128 * 1024;

async function fetchInstagramPublicOEmbed(link: ValidatedSocialLink): Promise<SocialPostMetadata> {
  const checkedAt = new Date().toISOString();
  const baseMetadata: SocialPostMetadata = {
    platform: 'instagram',
    normalizedUrl: link.normalizedUrl,
    postId: link.postId,
    authorName: link.authorHandleHint,
    embedAvailable: false,
    metadataSource: 'url_validation_only',
    checkedAt,
  };

  // Meta tokenless oEmbed returns only embed structural info (provider_name, html, type) — never comments
  const oembedUrl = `${INSTAGRAM_OEMBED_ENDPOINT}?url=${encodeURIComponent(link.normalizedUrl)}`;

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
    const hasHtml = typeof parsed.html === 'string' && parsed.html.trim().length > 0;

    return {
      platform: 'instagram',
      normalizedUrl: link.normalizedUrl,
      postId: link.postId,
      authorName: link.authorHandleHint,
      embedAvailable: hasHtml,
      metadataSource: hasHtml ? 'instagram_oembed_tokenless' : 'url_validation_only',
      checkedAt,
    };
  } catch {
    return baseMetadata;
  }
}

export const instagramAdapter: SocialCommentAdapter = {
  platform: 'instagram',

  async inspectLink(link: ValidatedSocialLink): Promise<InspectLinkResult> {
    const metadata = await fetchInstagramPublicOEmbed(link);

    return {
      link,
      metadata,
      collectionStatus: 'unavailable',
      reasonCode: 'INSTAGRAM_OAUTH_AND_BUSINESS_REQUIRED',
      reasonTitle: 'Importação gratuita via publicação (Instagram)',
      reasonMessage:
        'Não é possível carregar os comentários automaticamente desta publicação sem autorização da plataforma. Abra a publicação, copie os comentários e importe-os aqui.',
      manualFallbackRecommended: true,
    };
  },
};
