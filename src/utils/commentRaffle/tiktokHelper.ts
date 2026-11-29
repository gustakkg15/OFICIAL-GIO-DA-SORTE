import type { InspectLinkResponse } from './types';

/**
 * 100% client-side, read-only TikTok Web console helper.
 * Reads visible comments from the organizer's own open TikTok video tab
 * and copies them cleanly in `@handle | comment | likes` format.
 * Zero API keys, zero OAuth, zero homologação, zero external requests.
 */
export const TIKTOK_QUICK_CAPTURE_SCRIPT = `(() => {
  const clean = (s) => String(s || '').replace(/\\s+/g, ' ').trim();
  const rows = [];
  const seen = new Set();

  // Primary selector set (TikTok Web 2024-2026)
  const items = document.querySelectorAll(
    '[data-e2e="comment-item"], [class*="DivCommentItemWrapper"], [class*="DivCommentContentContainer"]'
  );

  items.forEach((el) => {
    const userLink = el.querySelector('a[href*="/@"]');
    const hrefMatch = userLink?.getAttribute('href')?.match(/\\/@([A-Za-z0-9._]+)/);
    const userNode =
      el.querySelector('[data-e2e="comment-username-1"]') ||
      el.querySelector('[data-e2e="comment-username-2"]') ||
      userLink;
    const textNode =
      el.querySelector('[data-e2e="comment-level-1"]') ||
      el.querySelector('[data-e2e="comment-level-2"]') ||
      el.querySelector('p[data-e2e]');
    const likesNode = el.querySelector('[data-e2e="comment-like-count"]');

    const rawHandle = hrefMatch ? hrefMatch[1] : clean(userNode?.textContent || '').replace(/^@/, '');
    const text = clean(textNode?.textContent || '');
    const likes = clean(likesNode?.textContent || '');

    if (!rawHandle || !text) return;
    const handle = '@' + rawHandle.replace(/^@/, '');
    const key = handle.toLowerCase() + '::' + text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    rows.push(likes ? handle + ' | ' + text + ' | ' + likes : handle + ' | ' + text);
  });

  if (rows.length === 0) {
    console.warn('[GIO DA SORTE] Nenhum comentário visível encontrado. Role os comentários do vídeo do TikTok e tente novamente.');
    return;
  }

  const output = rows.join('\\n');
  if (typeof copy === 'function') {
    copy(output);
    console.log('[GIO DA SORTE] ' + rows.length + ' comentários do TikTok copiados! Volte ao sorteador e cole (Ctrl+V).');
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(output).then(() => {
      console.log('[GIO DA SORTE] ' + rows.length + ' comentários do TikTok copiados! Volte ao sorteador e cole (Ctrl+V).');
    });
  } else {
    console.log(output);
    console.log('[GIO DA SORTE] Copie a lista acima (' + rows.length + ' comentários).');
  }
})();`;

export const TIKTOK_DEMO_URL = 'https://www.tiktok.com/@gioborelli/video/7419283746512345678';

export const TIKTOK_DEMO_COMMENTS_TEXT = [
  '@ana.carolina | Eu quero muito ganhar esse prêmio! @lucas.silva @mari.souza #giodasorte | 42 curtidas',
  '@pedro_henrique | Participando do sorteio do vídeo! @rafa.costa @bia.lima #giodasorte | 18 curtidas',
  '@juliana.fit | Que vídeo incrível Gio! Quero ganhar @camila.dias #giodasorte | 31 curtidas',
  '@mateus.dev | Presente na live e comentando aqui! @joao.pedro @thiago.alves #giodasorte | 15 curtidas',
  '@fernanda.oliveira | Torcendo muito!! @carol.mendes @paula.rocha #giodasorte | 27 curtidas',
  '@gabriel.santos | Já segui o perfil e marquei os amigos @diego.luz @bruno.melo #giodasorte | 9 curtidas',
  '@larissa.m | Esse prêmio vai ser meu! @amanda.reis #giodasorte | 21 curtidas',
  '@rodrigo.lima | Comentando pra garantir minha chance @felipe.nunes @caio.vaz #giodasorte | 12 curtidas',
  '@sofia.costa | Amei o conteúdo, quero muito participar! @isabela.f @clara.s #giodasorte | 36 curtidas',
  '@vitor.almeida | Bora ganhar! @marcelo.r @gustavo.p #giodasorte | 14 curtidas',
  '@beatriz.nunes | Nunca ganhei nada, hoje vai! @leticia.g @helena.b #giodasorte | 29 curtidas',
  '@daniel.ferreira | Participando com fé @andre.silva #giodasorte | 7 curtidas',
].join('\n');

export function buildTikTokDemoInspection(): InspectLinkResponse {
  return {
    link: {
      platform: 'tiktok',
      originalUrl: TIKTOK_DEMO_URL,
      normalizedUrl: TIKTOK_DEMO_URL,
      postId: '7419283746512345678',
      authorHandleHint: '@gioborelli',
    },
    metadata: {
      platform: 'tiktok',
      normalizedUrl: TIKTOK_DEMO_URL,
      postId: '7419283746512345678',
      title: 'Sorteio Especial TikTok PRO — Comente #giodasorte e marque seus amigos!',
      authorName: '@gioborelli',
      embedAvailable: false,
      metadataSource: 'url_validation_only',
      checkedAt: new Date().toISOString(),
    },
    collectionStatus: 'unavailable',
    reasonCode: 'TIKTOK_NO_PUBLIC_COMMENT_API',
    reasonTitle: 'Modo TikTok PRO sem homologação ativo (Demonstração pronta)',
    reasonMessage:
      'Vídeo de demonstração carregado para testar o fluxo completo do TikTok PRO sem precisar de homologação, OAuth ou conta paga.',
    manualFallbackRecommended: true,
  };
}
