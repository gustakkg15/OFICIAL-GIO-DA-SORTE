import type { SupportedPlatform } from './types';

export interface ClientLinkPreview {
  status: 'empty' | 'valid' | 'unsupported' | 'invalid';
  platform?: SupportedPlatform;
  normalizedUrl?: string;
  postId?: string;
  authorHandleHint?: string;
  message?: string;
}

const TIKTOK_HOSTS = new Set([
  'tiktok.com',
  'www.tiktok.com',
  'm.tiktok.com',
  'vm.tiktok.com',
  'vt.tiktok.com',
]);

const INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
]);

const BLOCKED_PLATFORMS = [
  { regex: /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i, label: 'YouTube' },
  { regex: /(^|\.)facebook\.com$|(^|\.)fb\.watch$/i, label: 'Facebook' },
  { regex: /(^|\.)x\.com$|(^|\.)twitter\.com$/i, label: 'X (Twitter)' },
];

export function detectSocialLinkClient(raw: string): ClientLinkPreview {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { status: 'empty' };
  }

  let candidate = trimmed;
  if (/\s/.test(candidate)) {
    const embeddedUrlMatch = candidate.match(/https?:\/\/[^\s"'<>]+/i);
    if (embeddedUrlMatch) {
      candidate = embeddedUrlMatch[0].replace(/[),.;!?]+$/, '');
    }
  }
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    if (/^(www\.|m\.|vm\.|vt\.)?(tiktok\.com|instagram\.com)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return {
        status: 'invalid',
        message: 'Cole o link completo de um vídeo do TikTok ou publicação do Instagram.',
      };
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      status: 'invalid',
      message: 'Formato de link inválido. Verifique se o endereço foi copiado por completo.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { status: 'invalid', message: 'Use apenas links HTTP ou HTTPS.' };
  }

  const host = parsed.hostname.toLowerCase();

  for (const blocked of BLOCKED_PLATFORMS) {
    if (blocked.regex.test(host)) {
      return {
        status: 'unsupported',
        message: `${blocked.label} não é suportado. Este módulo aceita somente links do TikTok e Instagram.`,
      };
    }
  }

  const segments = parsed.pathname.split('/').filter(Boolean);

  if (TIKTOK_HOSTS.has(host)) {
    if ((host === 'vm.tiktok.com' || host === 'vt.tiktok.com') && segments[0]) {
      return {
        status: 'valid',
        platform: 'tiktok',
        normalizedUrl: `https://${host}/${segments[0]}/`,
        postId: segments[0],
      };
    }
    if (segments[0] === 't' && segments[1]) {
      return {
        status: 'valid',
        platform: 'tiktok',
        normalizedUrl: `https://www.tiktok.com/t/${segments[1]}/`,
        postId: segments[1],
      };
    }
    if (
      segments.length >= 3 &&
      segments[0].startsWith('@') &&
      (segments[1] === 'video' || segments[1] === 'photo') &&
      /^\d{6,24}$/.test(segments[2])
    ) {
      return {
        status: 'valid',
        platform: 'tiktok',
        normalizedUrl: `https://www.tiktok.com/${segments[0]}/${segments[1]}/${segments[2]}`,
        postId: segments[2],
        authorHandleHint: segments[0],
      };
    }
    if (
      segments.length >= 2 &&
      (segments[0] === 'video' || segments[0] === 'photo') &&
      /^\d{6,24}$/.test(segments[1])
    ) {
      return {
        status: 'valid',
        platform: 'tiktok',
        normalizedUrl: `https://www.tiktok.com/${segments[0]}/${segments[1]}`,
        postId: segments[1],
      };
    }
    if (segments[0] === 'embed') {
      const idCandidate = segments[1] === 'v2' ? segments[2] : segments[1];
      if (idCandidate && /^\d{6,24}$/.test(idCandidate)) {
        return {
          status: 'valid',
          platform: 'tiktok',
          normalizedUrl: `https://www.tiktok.com/video/${idCandidate}`,
          postId: idCandidate,
        };
      }
    }
    if (segments.length >= 2 && segments[0] === 'v') {
      const id = segments[1].replace(/\.html$/i, '');
      if (/^\d{6,24}$/.test(id)) {
        return {
          status: 'valid',
          platform: 'tiktok',
          normalizedUrl: `https://www.tiktok.com/video/${id}`,
          postId: id,
        };
      }
    }
    return {
      status: 'invalid',
      platform: 'tiktok',
      message: 'Link do TikTok reconhecido, mas aponte diretamente para um vídeo ou foto (/video/ID).',
    };
  }

  if (INSTAGRAM_HOSTS.has(host)) {
    if (segments[0]?.toLowerCase() === 'share') {
      if (
        segments.length >= 3 &&
        ['p', 'reel', 'reels', 'tv'].includes(segments[1].toLowerCase()) &&
        /^[A-Za-z0-9_-]{5,64}$/.test(segments[2])
      ) {
        const shareKind = segments[1].toLowerCase() === 'reels' ? 'reel' : segments[1].toLowerCase();
        return {
          status: 'valid',
          platform: 'instagram',
          normalizedUrl: `https://www.instagram.com/share/${shareKind}/${segments[2]}`,
          postId: segments[2],
        };
      }
      if (segments.length >= 2 && /^[A-Za-z0-9_-]{5,64}$/.test(segments[1])) {
        return {
          status: 'valid',
          platform: 'instagram',
          normalizedUrl: `https://www.instagram.com/share/${segments[1]}`,
          postId: segments[1],
        };
      }
    }

    let kindIdx = -1;
    let authorHandleHint: string | undefined;
    if (segments.length >= 2 && ['p', 'reel', 'reels', 'tv'].includes(segments[0].toLowerCase())) {
      kindIdx = 0;
    } else if (
      segments.length >= 3 &&
      ['p', 'reel', 'reels', 'tv'].includes(segments[1].toLowerCase())
    ) {
      authorHandleHint = `@${segments[0]}`;
      kindIdx = 1;
    }

    if (kindIdx !== -1 && segments[kindIdx + 1] && /^[A-Za-z0-9_-]{5,64}$/.test(segments[kindIdx + 1])) {
      const kind = segments[kindIdx].toLowerCase() === 'reels' ? 'reel' : segments[kindIdx].toLowerCase();
      const postId = segments[kindIdx + 1];
      return {
        status: 'valid',
        platform: 'instagram',
        normalizedUrl: `https://www.instagram.com/${kind}/${postId}/`,
        postId,
        authorHandleHint,
      };
    }

    return {
      status: 'invalid',
      platform: 'instagram',
      message: 'Link do Instagram reconhecido, mas aponte diretamente para uma publicação (/p/, /reel/ ou /share/).',
    };
  }

  return {
    status: 'unsupported',
    message: 'Apenas links do TikTok e Instagram são aceitos neste módulo.',
  };
}
