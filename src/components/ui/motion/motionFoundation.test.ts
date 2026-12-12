import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  ExpandableCard,
  GIO_DURATION,
  GIO_EASE,
  IconSwap,
  MaskedReveal,
  MaskedRevealImage,
  TabSkeleton,
  ToastProvider,
} from './index';

const ROOT_DIR = process.cwd();

describe('Stage 1 — Design System Tokens, Mobile Scroll & Reduced Motion', () => {
  const tokensCss = fs.readFileSync(
    path.join(ROOT_DIR, 'src/styles/design-tokens.css'),
    'utf-8'
  );
  const indexCss = fs.readFileSync(path.join(ROOT_DIR, 'src/index.css'), 'utf-8');

  it('unifies the official GIO DA SORTE color palette across design-tokens.css and index.css', () => {
    const officialColors = ['#050D20', '#0866F5', '#00A9FF', '#8B7CFF', '#20C997'];
    for (const hex of officialColors) {
      expect(tokensCss).toContain(hex);
      expect(indexCss).toContain(hex);
    }

    // Divergent legacy tokens must no longer exist in core token & theme files
    expect(tokensCss).not.toContain('#00D2FF');
    expect(tokensCss).not.toContain('#8B5CF6');
    expect(indexCss).not.toContain('#00D2FF');
    expect(indexCss).not.toContain('#8B5CF6');
  });

  it('restores natural vertical mobile scroll while blocking horizontal overscroll', () => {
    expect(indexCss).toContain('overscroll-behavior-x: none;');
    expect(indexCss).toContain('overscroll-behavior-y: auto;');
    expect(indexCss).not.toMatch(/overscroll-behavior\s*:\s*none\s*;/);
    expect(indexCss).toContain('.gio-scroll-contain');
    expect(indexCss).toContain('overscroll-behavior: contain;');
  });

  it('disables decorative animations under prefers-reduced-motion while preserving functional spinners', () => {
    expect(tokensCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(tokensCss).toContain('.animate-gio-float');
    expect(tokensCss).toContain('.animate-pulse-subtle');
    expect(tokensCss).toContain('.gio-skeleton-shimmer::after');
    expect(tokensCss).toContain('.animate-spin:not([data-functional-spinner="true"])');
    expect(tokensCss).toContain('.animate-spin[data-functional-spinner="true"]');
  });
});

describe('Stage 1 — Reusable Motion UI Library', () => {
  it('exposes GPU-first motion timing and easing tokens', () => {
    expect(GIO_DURATION.iconSwap).toBe(0.15);
    expect(GIO_DURATION.reduced).toBeLessThan(GIO_DURATION.iconSwap);
    expect(GIO_EASE.out).toHaveLength(4);
  });

  it('renders IconSwap with stable wrapper classes and active icon', () => {
    const html = renderToStaticMarkup(
      React.createElement(IconSwap, {
        iconKey: 'copied',
        children: React.createElement('span', { 'data-icon': 'check' }, 'OK'),
      })
    );
    expect(html).toContain('gio-icon-swap');
    expect(html).toContain('data-icon="check"');
  });

  it('renders ExpandableCard with accessible aria-expanded and linked region', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExpandableCard, {
        id: 'audit-card',
        title: 'Detalhes do sorteio',
        subtitle: 'Resumo contextual',
        defaultExpanded: true,
        children: React.createElement('p', null, 'Conteúdo expandido'),
      })
    );
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-controls="audit-card-panel"');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-labelledby="audit-card-trigger"');
    expect(html).toContain('Conteúdo expandido');
  });

  it('renders MaskedReveal and MaskedRevealImage cleanly', () => {
    const revealHtml = renderToStaticMarkup(
      React.createElement(MaskedReveal, {
        direction: 'up',
        children: React.createElement('div', null, 'Banner oficial'),
      })
    );
    expect(revealHtml).toContain('Banner oficial');

    const imgHtml = renderToStaticMarkup(
      React.createElement(MaskedRevealImage, {
        src: '/og-image.jpg',
        alt: 'Prêmio principal',
      })
    );
    expect(imgHtml).toContain('alt="Prêmio principal"');
    expect(imgHtml).toContain('gio-skeleton-shimmer');
  });

  it('renders TabSkeleton variants with accessible loading status', () => {
    const variants = ['draw', 'search', 'stats', 'history', 'arena', 'default'] as const;
    for (const variant of variants) {
      const html = renderToStaticMarkup(
        React.createElement(TabSkeleton, { variant, label: `Carregando ${variant}` })
      );
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-busy="true"');
      expect(html).toContain('gio-skeleton-shimmer');
      expect(html).toContain(`Carregando ${variant}`);
    }
  });

  it('renders ToastProvider with non-blocking polite live region', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        ToastProvider,
        null,
        React.createElement('main', null, 'App root')
      )
    );
    expect(html).toContain('App root');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('pointer-events-none');
  });
});
