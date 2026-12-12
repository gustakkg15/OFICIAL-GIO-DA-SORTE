import { LOGO_URL, OG_IMAGE_URL, SITE_NAME, SITE_ORIGIN } from './routeRegistry';

export interface StructuredDataGraph {
  '@context': 'https://schema.org';
  '@graph': ReadonlyArray<Record<string, unknown>>;
}

export function buildStructuredDataGraph(): StructuredDataGraph {
  const organizationId = `${SITE_ORIGIN}/#organization`;
  const websiteId = `${SITE_ORIGIN}/#website`;
  const appId = `${SITE_ORIGIN}/#webapp`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
        logo: {
          '@type': 'ImageObject',
          url: LOGO_URL,
          width: 512,
          height: 512,
        },
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        url: `${SITE_ORIGIN}/`,
        name: SITE_NAME,
        description:
          'Plataforma gratuita de sorteios ao vivo para TikTok LIVE e streamers: sorteio proporcional por moedas, globo e roleta, OBS Overlay e auditoria CSPRNG.',
        inLanguage: ['pt-BR', 'en-US', 'es-ES'],
        publisher: {
          '@id': organizationId,
        },
      },
      {
        '@type': 'WebApplication',
        '@id': appId,
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
        image: OG_IMAGE_URL,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript. Modern desktop or mobile web browser.',
        inLanguage: ['pt-BR', 'en-US', 'es-ES'],
        isAccessibleForFree: true,
        description:
          'Sistema gratuito de sorteios ao vivo proporcionais por moedas, presentes e bilhetes da sorte com globo animado, roleta, Modo Telão, OBS Overlay e auditoria criptográfica CSPRNG/SHA-256.',
        featureList: [
          'Sorteio proporcional por moedas e presentes para TikTok LIVE e streamers',
          'Globo animado, roleta interativa, Modo Telão e OBS Overlay transparente',
          'Auditoria criptográfica com CSPRNG e hash SHA-256 da lista de participantes',
          'Consulta pública de bilhetes da sorte por código do sorteio',
          'Geração de certificado oficial em PDF e cartões visuais de vitória',
          'Arena Multi-Sorteio e Modo Batalha',
        ],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'BRL',
          availability: 'https://schema.org/InStock',
        },
        publisher: {
          '@id': organizationId,
        },
      },
    ],
  };
}

export function serializeStructuredDataGraph(): string {
  return JSON.stringify(buildStructuredDataGraph(), null, 2);
}
