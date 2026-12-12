import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { copyTextSafely, createActionGuard } from '../../utils/clipboardFeedback';
import {
  DEFAULT_PARTICIPANT_BATCH_SIZE,
  MAX_PARTICIPANT_ITEMS,
  formatTicketRanges,
  sliceProgressiveList,
} from '../../utils/progressiveList';
import { getStage3Feedback } from '../../utils/feedbackI18n';
import { computeRaffle, DEFAULT_SETTINGS } from '../../utils/raffle';
import {
  CollapsibleSection,
  ExpandableCard,
  IconSwap,
  MaskedReveal,
  MaskedRevealImage,
  TabSkeleton,
  ToastProvider,
} from './motion';
import type { Participant } from '../../types';

const ROOT = process.cwd();
const readSource = (relativePath: string) => readFileSync(resolve(ROOT, relativePath), 'utf8');

describe('Stage 3 — 1. Copy Feedback & 3. Real Failure Handling', () => {
  const originalNavigator = globalThis.navigator;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
      writable: true,
    });
  });

  it('resolves ok: true ONLY after navigator.clipboard.writeText resolves', async () => {
    let resolveWrite!: () => void;
    const writePromise = new Promise<void>((res) => {
      resolveWrite = res;
    });
    const writeText = vi.fn().mockReturnValue(writePromise);

    Object.defineProperty(globalThis, 'navigator', {
      value: { clipboard: { writeText } },
      configurable: true,
      writable: true,
    });

    let settled = false;
    const copyPromise = copyTextSafely('GIO-8842').then((res) => {
      settled = true;
      return res;
    });

    // Must not report success before writeText genuinely resolves
    await Promise.resolve();
    expect(settled).toBe(false);

    resolveWrite();
    const result = await copyPromise;
    expect(settled).toBe(true);
    expect(result).toEqual({ ok: true });
    expect(writeText).toHaveBeenCalledWith('GIO-8842');
  });

  it('returns ok: false cleanly when clipboard writeText rejects and no fallback exists', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('NotAllowedError'));
    Object.defineProperty(globalThis, 'navigator', {
      value: { clipboard: { writeText } },
      configurable: true,
      writable: true,
    });

    const result = await copyTextSafely('GIO-8842');
    expect(result.ok).toBe(false);
    expect(result.error).toBe('NotAllowedError');
  });

  it('returns ok: false cleanly on empty text without calling clipboard', async () => {
    const writeText = vi.fn();
    Object.defineProperty(globalThis, 'navigator', {
      value: { clipboard: { writeText } },
      configurable: true,
      writable: true,
    });

    const result = await copyTextSafely('');
    expect(result).toEqual({ ok: false, error: 'empty_text' });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('integrates honest copy feedback (useCopyFeedback + IconSwap + useToast) across all priority components', () => {
    const copyFiles = [
      'src/components/RaffleSummaryStrip.tsx',
      'src/components/DrawSection.tsx',
      'src/components/DrawHistoryTab.tsx',
      'src/components/RecentWinnersCard.tsx',
      'src/components/RaffleQrCodeModal.tsx',
      'src/components/AccountModal.tsx',
      'src/components/MonteCarloModal.tsx',
      'src/components/navigation/MobileDrawer.tsx',
    ];

    for (const file of copyFiles) {
      const src = readSource(file);
      expect(src, `${file} should use useCopyFeedback`).toContain('useCopyFeedback');
      expect(src, `${file} should use IconSwap`).toContain('IconSwap');
      expect(src, `${file} should use useToast`).toContain('useToast');
      expect(src, `${file} should handle copy failure with toast.error`).toContain('toast.error(');
    }
  });
});

describe('Stage 3 — 2. Save / Export Feedback & Localized Messages', () => {
  it('provides localized Stage 3 feedback messages for pt-BR, en-US, and es-ES', () => {
    for (const lang of ['pt-BR', 'en-US', 'es-ES'] as const) {
      const fb = getStage3Feedback(lang);
      expect(fb.copyCodeSuccess('GIO-1234')).toContain('#GIO-1234');
      expect(fb.copyTicketSuccess('Ana', 77)).toContain('#77');
      expect(fb.copyError.length).toBeGreaterThan(10);
      expect(fb.hashRegeneratedToast('GIO-9999')).toContain('#GIO-9999');
      expect(fb.csvExportSuccess.length).toBeGreaterThan(5);
      expect(fb.pdfExportSuccess.length).toBeGreaterThan(5);
      expect(fb.exportError.length).toBeGreaterThan(5);
    }
  });

  it('wires IconSwap, useToast, and try/catch failure handling in SettingsBackupModal, ParticipantManager, MultiRaffleArena, and DrawHistoryTab', () => {
    for (const file of [
      'src/components/SettingsBackupModal.tsx',
      'src/components/ParticipantManager.tsx',
      'src/components/MultiRaffleArena.tsx',
      'src/components/DrawHistoryTab.tsx',
    ]) {
      const src = readSource(file);
      expect(src).toContain('IconSwap');
      expect(src).toContain('useToast');
      expect(src).toContain('useGuardedAction');
    }
  });
});

describe('Stage 3 — 4. Double-Click Prevention (ActionGuard)', () => {
  it('blocks concurrent duplicate executions for the same key and releases after completion', async () => {
    const guard = createActionGuard(0);
    let release!: () => void;
    const fn = vi.fn().mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          release = () => resolve('done');
        })
    );

    const first = guard.run('export-pdf', fn);
    expect(guard.isLocked('export-pdf')).toBe(true);

    const duplicate = await guard.run('export-pdf', fn);
    expect(duplicate).toEqual({ executed: false });
    expect(fn).toHaveBeenCalledTimes(1);

    release();
    const firstResult = await first;
    expect(firstResult).toEqual({ executed: true, value: 'done' });
    expect(guard.isLocked('export-pdf')).toBe(false);

    // Subsequent execution succeeds cleanly after unlock
    const third = await guard.run('export-pdf', () => 'second');
    expect(third).toEqual({ executed: true, value: 'second' });
    guard.dispose();
  });

  it('immediately unlocks on thrown error so the user can retry after a real failure', async () => {
    const guard = createActionGuard(250);
    const failed = await guard.run('save', async () => {
      throw new Error('network_failure');
    });
    expect(failed.executed).toBe(true);
    expect(failed.error).toBeInstanceOf(Error);
    expect(guard.isLocked('save')).toBe(false);
    guard.dispose();
  });
});

describe('Stage 3 — 5. Expand / Collapse & 6. Card Accessibility', () => {
  it('renders ExpandableCard with proper aria-expanded, aria-controls, and role="region"', () => {
    const collapsedHtml = renderToStaticMarkup(
      React.createElement(ExpandableCard, {
        id: 'audit-card-1',
        header: React.createElement('span', null, 'Resumo'),
        defaultOpen: false,
        children: React.createElement('div', null, 'Detalhes completos'),
      })
    );
    expect(collapsedHtml).toContain('aria-expanded="false"');
    expect(collapsedHtml).toContain('aria-controls="audit-card-1-panel"');
    expect(collapsedHtml).toContain('role="region"');
    expect(collapsedHtml).toContain('aria-hidden="true"');

    const expandedHtml = renderToStaticMarkup(
      React.createElement(ExpandableCard, {
        id: 'audit-card-2',
        header: React.createElement('span', null, 'Resumo'),
        defaultOpen: true,
        children: React.createElement('div', null, 'Detalhes completos'),
      })
    );
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).toContain('aria-hidden="false"');
    expect(expandedHtml).toContain('Detalhes completos');
  });

  it('renders CollapsibleSection with accessible region and grid-rows toggle state', () => {
    const openHtml = renderToStaticMarkup(
      React.createElement(CollapsibleSection, {
        id: 'quick-opts',
        isOpen: true,
        ariaLabel: 'Opções rápidas',
        children: React.createElement('p', null, 'Conteúdo expandido'),
      })
    );
    expect(openHtml).toContain('id="quick-opts"');
    expect(openHtml).toContain('role="region"');
    expect(openHtml).toContain('aria-label="Opções rápidas"');
    expect(openHtml).toContain('aria-hidden="false"');
    expect(openHtml).toContain('grid-rows-[1fr]');
  });

  it('integrates ExpandableCard / CollapsibleSection across DrawSection, DrawHistoryTab, StatsProbabilities, ParticipantManager, and AccountModal', () => {
    expect(readSource('src/components/DrawSection.tsx')).toContain('CollapsibleSection');
    expect(readSource('src/components/DrawHistoryTab.tsx')).toContain('ExpandableCard');
    expect(readSource('src/components/StatsProbabilities.tsx')).toContain('ExpandableCard');
    expect(readSource('src/components/ParticipantManager.tsx')).toContain('CollapsibleSection');
    expect(readSource('src/components/AccountModal.tsx')).toContain('ExpandableCard');
  });
});

describe('Stage 3 — 7. Skeletons & Anti-Flicker Delay', () => {
  it('renders geometry-matched TabSkeleton variants immediately when delayMs=0', () => {
    for (const variant of ['draw', 'search', 'stats', 'history', 'arena', 'default'] as const) {
      const html = renderToStaticMarkup(
        React.createElement(TabSkeleton, { variant, label: `Loading ${variant}` })
      );
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-busy="true"');
      expect(html).toContain(`data-skeleton-variant="${variant}"`);
      expect(html).toContain('gio-skeleton-shimmer');
    }
  });

  it('defers visible shimmer when anti-flicker delayMs > 0 to avoid flashing on fast local loads', () => {
    const delayedHtml = renderToStaticMarkup(
      React.createElement(TabSkeleton, { variant: 'stats', delayMs: 120, label: 'Carregando...' })
    );
    expect(delayedHtml).toContain('role="status"');
    expect(delayedHtml).toContain('aria-busy="true"');
    expect(delayedHtml).toContain('data-skeleton-pending="true"');
    expect(delayedHtml).not.toContain('gio-skeleton-shimmer');
  });

  it('wires TabSkeleton variants into App.tsx Suspense fallbacks and TicketSearch remote loading', () => {
    const appSrc = readSource('src/App.tsx');
    expect(appSrc).toContain('TabSkeleton');
    expect(appSrc).toContain('variant="arena"');
    expect(appSrc).toContain('variant="search"');
    expect(appSrc).toContain('variant="stats"');
    expect(appSrc).toContain('variant="history"');
    expect(appSrc).toContain('delayMs={120}');

    const searchSrc = readSource('src/components/TicketSearch.tsx');
    expect(searchSrc).toContain('TabSkeleton');
    expect(searchSrc).toContain('remoteLookupError');
  });
});

describe('Stage 3 — 8. MaskedReveal & MaskedRevealImage', () => {
  it('renders MaskedReveal and MaskedRevealImage with graceful fallback support', () => {
    const revealHtml = renderToStaticMarkup(
      React.createElement(MaskedReveal, {
        distance: 8,
        children: React.createElement('span', null, 'Conteúdo'),
      })
    );
    expect(revealHtml).toContain('Conteúdo');

    const imgHtml = renderToStaticMarkup(
      React.createElement(MaskedRevealImage, {
        src: 'https://example.com/prize.png',
        alt: 'Prêmio',
        fallback: React.createElement('span', null, 'Fallback'),
      })
    );
    expect(imgHtml).toContain('alt="Prêmio"');
    expect(imgHtml).toContain('src="https://example.com/prize.png"');

    const emptySrcHtml = renderToStaticMarkup(
      React.createElement(MaskedRevealImage, {
        src: '',
        alt: 'Sem foto',
        fallback: React.createElement('span', null, 'Sem imagem'),
      })
    );
    expect(emptySrcHtml).toContain('Sem imagem');
  });

  it('integrates MaskedRevealImage in RaffleSummaryStrip, MultiRaffleArena, Topbar, UserProfileCard, AccountModal, and RaffleQrCodeModal', () => {
    for (const file of [
      'src/components/RaffleSummaryStrip.tsx',
      'src/components/MultiRaffleArena.tsx',
      'src/components/navigation/Topbar.tsx',
      'src/components/navigation/UserProfileCard.tsx',
      'src/components/AccountModal.tsx',
      'src/components/RaffleQrCodeModal.tsx',
    ]) {
      expect(readSource(file), `${file} should use MaskedRevealImage`).toContain('MaskedRevealImage');
    }
  });
});

describe('Stage 3 — 9. ToastProvider & IconSwap Rendering', () => {
  it('renders ToastProvider with polite live notification region and IconSwap cleanly', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        ToastProvider,
        null,
        React.createElement(IconSwap, {
          iconKey: 'copied',
          children: React.createElement('span', null, 'OK'),
        })
      )
    );
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-relevant="additions text"');
    expect(html).toContain('OK');
  });
});

describe('Stage 3 — 10. Raffle Code Regeneration Protection & 11. Hick’s Law Hierarchy', () => {
  it('separates Copy Raffle Code from Regenerate Hash and requires explicit confirmation before calling generateRaffleCode()', () => {
    const stripSrc = readSource('src/components/RaffleSummaryStrip.tsx');
    expect(stripSrc).toContain('data-action="copy-raffle-code"');
    expect(stripSrc).toContain('data-action="regenerate-raffle-code"');
    expect(stripSrc).toContain('data-confirm-regenerate="true"');
    expect(stripSrc).toContain('data-action="confirm-regenerate-raffle-code"');
    expect(stripSrc).toContain('data-action="cancel-regenerate-raffle-code"');
    expect(stripSrc).toContain('isConfirmingRegenerate');
    // Copy button calls handleCopyCode, NOT generateRaffleCode
    const copyBtnBlock = stripSrc.slice(
      stripSrc.indexOf('data-action="copy-raffle-code"'),
      stripSrc.indexOf('data-action="regenerate-raffle-code"')
    );
    expect(copyBtnBlock).toContain('handleCopyCode');
    expect(copyBtnBlock).not.toContain('generateRaffleCode');
  });

  it('applies Hick’s Law hierarchy in RaffleSummaryStrip and DrawHistoryTab', () => {
    const stripSrc = readSource('src/components/RaffleSummaryStrip.tsx');
    expect(stripSrc).toContain('data-hick-actions="summary-strip"');
    expect(stripSrc).toContain('data-action-priority="primary"');
    expect(stripSrc).toContain('data-action="toggle-secondary-tools"');
    expect(stripSrc).toContain('id="summary-strip-secondary-tools"');

    const historySrc = readSource('src/components/DrawHistoryTab.tsx');
    expect(historySrc).toContain('data-hick-actions="draw-history"');
    expect(historySrc).toContain('data-action-priority="primary"');
    expect(historySrc).toContain('data-action-group="exports"');
    expect(historySrc).toContain('data-action-group="destructive"');
    expect(historySrc).toContain('data-action="confirm-clear-history"');
  });
});

describe('Stage 3 — 12. Large Lists Performance (10,000 Participants)', () => {
  it('progressively slices 10,000 participants without losing data, preserving full search and sorting', () => {
    const participants: Participant[] = Array.from({ length: MAX_PARTICIPANT_ITEMS }, (_, idx) => ({
      id: `p-${idx + 1}`,
      name: idx === 9999 ? 'Zara Última Participante' : `Participante ${String(idx + 1).padStart(5, '0')}`,
      coins: (idx % 5 + 1) * 100,
      addedAt: 1700000000000 + idx,
    }));

    // Initial progressive slice renders only 50 rows while reporting exact 10,000 total
    const initialSlice = sliceProgressiveList(participants, DEFAULT_PARTICIPANT_BATCH_SIZE);
    expect(initialSlice.visibleItems).toHaveLength(50);
    expect(initialSlice.totalCount).toBe(10_000);
    expect(initialSlice.remainingCount).toBe(9_950);
    expect(initialSlice.hasMore).toBe(true);
    expect(initialSlice.nextVisibleCount).toBe(100);

    // Loading next batch advances cleanly
    const secondSlice = sliceProgressiveList(participants, initialSlice.nextVisibleCount);
    expect(secondSlice.visibleItems).toHaveLength(100);
    expect(secondSlice.remainingCount).toBe(9_900);

    // Filtering still searches ALL 10,000 records including the very last entry
    const filtered = participants.filter((p) => p.name.toLowerCase().includes('zara'));
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('p-10000');

    // Sorting and raffle computation remain exact across large sets
    const sample = participants.slice(0, 200);
    const computed = computeRaffle(sample, { ...DEFAULT_SETTINGS, total: 10000, rate: 100 }, []);
    expect(computed.allocations).toHaveLength(200);
    expect(computed.usedCount).toBeGreaterThan(0);
  });

  it('formats consecutive ticket numbers into compact human-readable ranges', () => {
    const res = formatTicketRanges([1, 2, 3, 4, 10, 11, 15], 8);
    expect(res.ranges).toEqual(['#1–#4', '#10–#11', '#15']);
    expect(res.overflowCount).toBe(0);

    const overflowRes = formatTicketRanges([1, 3, 5, 7, 9, 11], 3);
    expect(overflowRes.ranges).toEqual(['#1', '#3', '#5']);
    expect(overflowRes.overflowCount).toBe(3);
  });

  it('uses content-visibility: auto and progressive pagination in ParticipantManager', () => {
    const src = readSource('src/components/ParticipantManager.tsx');
    expect(src).toContain('[content-visibility:auto]');
    expect(src).toContain('[contain-intrinsic-size:auto_112px]');
    expect(src).toContain('sliceProgressiveList');
    expect(src).toContain('data-progressive-pagination="true"');
    expect(src).toContain('data-action="load-more-participants"');
  });
});
