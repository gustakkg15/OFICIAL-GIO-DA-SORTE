import type { SupportedPlatform, ValidatedSocialLink } from './types';

const MAX_URL_LENGTH = 2048;

const TIKTOK_ALLOWED_HOSTS = new Set([
  'tiktok.com',
  'www.tiktok.com',
  'm.tiktok.com',
  'vm.tiktok.com',
  'vt.tiktok.com',
]);

const INSTAGRAM_ALLOWED_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
]);

const UNSUPPORTED_SOCIAL_HOSTS = [
  { match: /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i, name: 'YouTube' },
  { match: /(^|\.)facebook\.com$|(^|\.)fb\.watch$/i, name: 'Facebook' },
  { match: /(^|\.)x\.com$|(^|\.)twitter\.com$/i, name: 'X (Twitter)' },
];

export type LinkValidationResult =
  | { ok: true; link: ValidatedSocialLink }
  | { ok: false; code: string; message: string };

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.startsWith('[')
  ) {
    return true;
  }
  // Block any raw IPv4 literal
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(lower)) {
    return true;
  }
  return false;
}

/**
 * Strictly validates and normalizes TikTok and Instagram publication URLs.
 * Enforces HTTPS-only allowlisted hostnames and rejects private/loopback/unsupported URLs.
 */
export function validateSocialUrl(rawInput: unknown): LinkValidationResult {
  if (typeof rawInput !== 'string') {
    return {
      ok: false,
      code: 'INVALID_URL',
      message: 'Informe um link válido do TikTok ou Instagram.',
    };
  }

  let trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: 'EMPTY_URL',
      message: 'Cole o link de um vídeo do TikTok ou de uma publicação do Instagram.',
    };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      code: 'URL_TOO_LONG',
      message: 'O link informado é longo demais.',
    };
  }

  // Extract URL if user pasted mobile share text like "Confira este vídeo! https://vm.tiktok.com/ZM..."
  if (/\s/.test(trimmed)) {
    const embeddedUrlMatch = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
    if (embeddedUrlMatch) {
      trimmed = embeddedUrlMatch[0].replace(/[),.;!?]+$/, '');
    }
  }

  // Allow user to paste without scheme (e.g. "www.instagram.com/p/ABC/")
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    if (/^(www\.|m\.|vm\.|vt\.)?(tiktok\.com|instagram\.com)\//i.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      return {
        ok: false,
        code: 'INVALID_SCHEME',
        message: 'Link inválido. Use um endereço completo do TikTok ou Instagram (https://...).',
      };
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      code: 'MALFORMED_URL',
      message: 'Não foi possível ler esse link. Verifique se foi copiado por completo.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      ok: false,
      code: 'UNSUPPORTED_PROTOCOL',
      message: 'Por segurança, apenas links HTTP/HTTPS do TikTok ou Instagram são aceitos.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      code: 'CREDENTIALS_IN_URL',
      message: 'Links com credenciais embutidas não são permitidos.',
    };
  }

  if (parsed.port && parsed.port !== '443' && parsed.port !== '80') {
    return {
      ok: false,
      code: 'CUSTOM_PORT_BLOCKED',
      message: 'Links com portas customizadas não são permitidos.',
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (isPrivateOrLocalHostname(hostname)) {
    return {
      ok: false,
      code: 'PRIVATE_HOST_BLOCKED',
      message: 'Endereço não permitido. Informe um link público do TikTok ou Instagram.',
    };
  }

  // Friendly explicit rejection for unsupported platforms
  for (const unsupported of UNSUPPORTED_SOCIAL_HOSTS) {
    if (unsupported.match.test(hostname)) {
      return {
        ok: false,
        code: 'PLATFORM_NOT_SUPPORTED',
        message: `${unsupported.name} não faz parte deste módulo. O Sorteio por Comentário PRO suporta exclusivamente TikTok e Instagram.`,
      };
    }
  }

  if (TIKTOK_ALLOWED_HOSTS.has(hostname)) {
    return parseTikTokLink(parsed, rawInput.trim());
  }

  if (INSTAGRAM_ALLOWED_HOSTS.has(hostname)) {
    return parseInstagramLink(parsed, rawInput.trim());
  }

  return {
    ok: false,
    code: 'PLATFORM_NOT_SUPPORTED',
    message: 'Plataforma não suportada. Cole um link oficial do TikTok (tiktok.com) ou Instagram (instagram.com).',
  };
}

function parseTikTokLink(parsed: URL, originalUrl: string): LinkValidationResult {
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);

  // Short links: vm.tiktok.com/{code} or vt.tiktok.com/{code} or tiktok.com/t/{code}
  if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    const shortCode = segments[0];
    if (!shortCode || !/^[A-Za-z0-9_-]{4,64}$/.test(shortCode)) {
      return {
        ok: false,
        code: 'TIKTOK_POST_NOT_FOUND',
        message: 'Link curto do TikTok incompleto. Copie novamente o link do vídeo.',
      };
    }
    return {
      ok: true,
      link: {
        platform: 'tiktok',
        originalUrl,
        normalizedUrl: `https://${host}/${shortCode}/`,
        postId: shortCode,
        isShortLink: true,
      },
    };
  }

  if (segments[0] === 't' && segments[1] && /^[A-Za-z0-9_-]{4,64}$/.test(segments[1])) {
    return {
      ok: true,
      link: {
        platform: 'tiktok',
        originalUrl,
        normalizedUrl: `https://www.tiktok.com/t/${segments[1]}/`,
        postId: segments[1],
        isShortLink: true,
      },
    };
  }

  // Standard: /@username/video/1234567890123456789 or /@username/photo/1234567890
  if (
    segments.length >= 3 &&
    segments[0].startsWith('@') &&
    (segments[1] === 'video' || segments[1] === 'photo') &&
    /^\d{6,24}$/.test(segments[2])
  ) {
    const handle = segments[0].slice(0, 64);
    const kind = segments[1];
    const postId = segments[2];
    return {
      ok: true,
      link: {
        platform: 'tiktok',
        originalUrl,
        normalizedUrl: `https://www.tiktok.com/${handle}/${kind}/${postId}`,
        postId,
        authorHandleHint: handle,
      },
    };
  }

  // Direct format without handle: /video/1234567890 or /photo/1234567890
  if (
    segments.length >= 2 &&
    (segments[0] === 'video' || segments[0] === 'photo') &&
    /^\d{6,24}$/.test(segments[1])
  ) {
    return {
      ok: true,
      link: {
        platform: 'tiktok',
        originalUrl,
        normalizedUrl: `https://www.tiktok.com/${segments[0]}/${segments[1]}`,
        postId: segments[1],
      },
    };
  }

  // Embed format: /embed/v2/1234567890 or /embed/1234567890
  if (segments[0] === 'embed') {
    const idCandidate = segments[1] === 'v2' ? segments[2] : segments[1];
    if (idCandidate && /^\d{6,24}$/.test(idCandidate)) {
      return {
        ok: true,
        link: {
          platform: 'tiktok',
          originalUrl,
          normalizedUrl: `https://www.tiktok.com/video/${idCandidate}`,
          postId: idCandidate,
        },
      };
    }
  }

  // Mobile format: /v/1234567890.html
  if (segments.length >= 2 && segments[0] === 'v') {
    const numericId = segments[1].replace(/\.html$/i, '');
    if (/^\d{6,24}$/.test(numericId)) {
      return {
        ok: true,
        link: {
          platform: 'tiktok',
          originalUrl,
          normalizedUrl: `https://www.tiktok.com/video/${numericId}`,
          postId: numericId,
        },
      };
    }
  }

  return {
    ok: false,
    code: 'TIKTOK_POST_NOT_FOUND',
    message:
      'Cole o link direto de um vídeo ou foto do TikTok (ex.: https://www.tiktok.com/@usuario/video/1234567890).',
  };
}

function parseInstagramLink(parsed: URL, originalUrl: string): LinkValidationResult {
  const segments = parsed.pathname.split('/').filter(Boolean);

  // Instagram modern mobile share links: /share/reel/{code}, /share/p/{code}, /share/{code}
  // Must be checked BEFORE /{username}/reel/{code} so "share" is never treated as a username.
  if (segments[0]?.toLowerCase() === 'share') {
    if (
      segments.length >= 3 &&
      ['p', 'reel', 'reels', 'tv'].includes(segments[1].toLowerCase()) &&
      /^[A-Za-z0-9_-]{5,64}$/.test(segments[2])
    ) {
      const shareKind = segments[1].toLowerCase() === 'reels' ? 'reel' : segments[1].toLowerCase();
      return {
        ok: true,
        link: {
          platform: 'instagram',
          originalUrl,
          normalizedUrl: `https://www.instagram.com/share/${shareKind}/${segments[2]}`,
          postId: segments[2],
          isShortLink: true,
        },
      };
    }
    if (segments.length >= 2 && /^[A-Za-z0-9_-]{5,64}$/.test(segments[1])) {
      return {
        ok: true,
        link: {
          platform: 'instagram',
          originalUrl,
          normalizedUrl: `https://www.instagram.com/share/${segments[1]}`,
          postId: segments[1],
          isShortLink: true,
        },
      };
    }
  }

  // Format 1: /p/{shortcode}, /reel/{shortcode}, /reels/{shortcode}, /tv/{shortcode}
  let kindIdx = -1;
  let authorHandleHint: string | undefined;

  if (segments.length >= 2 && ['p', 'reel', 'reels', 'tv'].includes(segments[0].toLowerCase())) {
    kindIdx = 0;
  } else if (
    segments.length >= 3 &&
    /^[A-Za-z0-9._]{1,64}$/.test(segments[0]) &&
    ['p', 'reel', 'reels', 'tv'].includes(segments[1].toLowerCase())
  ) {
    authorHandleHint = `@${segments[0]}`;
    kindIdx = 1;
  }

  if (kindIdx !== -1) {
    const rawKind = segments[kindIdx].toLowerCase();
    const canonicalKind = rawKind === 'reels' ? 'reel' : rawKind;
    const shortcode = segments[kindIdx + 1];
    if (shortcode && /^[A-Za-z0-9_-]{5,64}$/.test(shortcode)) {
      return {
        ok: true,
        link: {
          platform: 'instagram',
          originalUrl,
          normalizedUrl: `https://www.instagram.com/${canonicalKind}/${shortcode}/`,
          postId: shortcode,
          authorHandleHint,
        },
      };
    }
  }

  return {
    ok: false,
    code: 'INSTAGRAM_POST_NOT_FOUND',
    message:
      'Cole o link direto de um post ou Reel do Instagram (ex.: https://www.instagram.com/p/CODIGO/, /reel/CODIGO/ ou /share/...).',
  };
}

export function isSupportedPlatform(value: unknown): value is SupportedPlatform {
  return value === 'tiktok' || value === 'instagram';
}
