import { jsPDF } from 'jspdf';
import type { DrawExecutionRecord } from './types';
import {
  drawPdfBrandLogoBadge,
  getCachedBrandLogoDataUrl,
  loadBrandLogoDataUrl,
} from '../pdfBrandLogo';

function sanitizePdfText(value: string, fallback = ''): string {
  const cleaned = String(value || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

function formatPtBrDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(dt);
}

/**
 * Generates an independent PDF Audit Certificate strictly for Sorteio por Comentário PRO.
 * Explicitly declares the data origin (manual import vs official auto) and cryptographic hashes.
 */
export function buildCommentAuditCertificatePdf(
  execution: DrawExecutionRecord,
  brandLogoDataUrl?: string | null
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const W = doc.internal.pageSize.getWidth(); // 210mm
  const H = doc.internal.pageSize.getHeight(); // 297mm
  const resolvedLogo = brandLogoDataUrl ?? getCachedBrandLogoDataUrl();

  // Background Navy Canvas
  doc.setFillColor(5, 13, 32);
  doc.rect(0, 0, W, H, 'F');

  // Main Panel
  doc.setFillColor(11, 23, 48);
  doc.setDrawColor(46, 94, 184);
  doc.setLineWidth(0.6);
  doc.roundedRect(10, 10, W - 20, H - 20, 4, 4, 'FD');

  // Top Brand Accent Strip (#0131CD -> #00D2FF -> #018D3E)
  const stripW = W - 20;
  doc.setFillColor(1, 49, 205);
  doc.rect(10, 10, stripW * 0.6, 2.5, 'F');
  doc.setFillColor(0, 210, 255);
  doc.rect(10 + stripW * 0.6, 10, stripW * 0.2, 2.5, 'F');
  doc.setFillColor(1, 141, 62);
  doc.rect(10 + stripW * 0.8, 10, stripW * 0.2, 2.5, 'F');

  // Official Brand Logo Badge
  drawPdfBrandLogoBadge(doc, 16, 17, 13, resolvedLogo, [92, 164, 255]);

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(124, 160, 255);
  doc.text('GIO DA SORTE  |  SORTEIO POR COMENTARIO PRO', W / 2, 22, { align: 'center' });

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('CERTIFICADO OFICIAL DE AUDITORIA', W / 2, 31, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(159, 179, 209);
  const titleClipped = sanitizePdfText(execution.title, 'Sorteio por Comentario').slice(0, 72);
  doc.text(titleClipped, W / 2, 38, { align: 'center' });

  // Publication & Origin Summary Box
  let y = 45;
  doc.setFillColor(18, 33, 61);
  doc.setDrawColor(56, 117, 224);
  doc.setLineWidth(0.35);
  doc.roundedRect(16, y, W - 32, 33, 2.5, 2.5, 'FD');

  const platformName = execution.platform === 'tiktok' ? 'TikTok' : 'Instagram';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(0, 210, 255);
  doc.text(`PLATAFORMA: ${platformName.toUpperCase()}   |   ORIGEM DOS DADOS: ${sanitizePdfText(execution.dataOriginLabel).toUpperCase()}`, 21, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(226, 232, 244);
  const urlLines = doc.splitTextToSize(`Publicacao: ${sanitizePdfText(execution.sourceUrl)}`, W - 42).slice(0, 2);
  doc.text(urlLines, 21, y + 13.5);

  doc.setFontSize(7.8);
  doc.setTextColor(159, 179, 209);
  doc.text(
    `Elegiveis no snapshot: ${execution.eligibleEntriesCount} entradas (${execution.uniqueParticipantsCount} participantes)   |   Executado em: ${formatPtBrDateTime(execution.executedAt)}`,
    21,
    y + 24
  );
  doc.text(
    `Regras: ${execution.rules.participationMode === 'one_per_person' ? '1 por pessoa' : '1 por comentario'} | Vencedores: ${execution.rules.winnerCount} | Repeticao: ${execution.rules.allowRepeatWinners ? 'Permitida' : 'Bloqueada'}`,
    21,
    y + 29.5
  );

  // Explicit Provenance / Authenticity Disclaimer Box
  y += 38;
  doc.setFillColor(32, 28, 16);
  doc.setDrawColor(245, 185, 66);
  doc.setLineWidth(0.35);
  doc.roundedRect(16, y, W - 32, 18, 2.2, 2.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(252, 211, 77);
  doc.text('DECLARACAO DE ORIGEM E ESCOPO DA AUDITORIA', 21, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(245, 234, 200);
  const disclaimerLines = doc
    .splitTextToSize(sanitizePdfText(execution.dataAuthenticityDisclaimer), W - 42)
    .slice(0, 3);
  doc.text(disclaimerLines, 21, y + 10.2, { lineHeightFactor: 1.25 });

  // Winners Section
  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(53, 208, 127);
  doc.text(`VENCEDORES SORTEADOS (${execution.winners.length})`, 16, y);
  y += 4;

  const maxWinnersOnPage = Math.min(execution.winners.length, 5);
  for (let i = 0; i < maxWinnersOnPage; i++) {
    const w = execution.winners[i];
    const boxH = 17.5;
    doc.setFillColor(16, 36, 68);
    doc.setDrawColor(32, 201, 151);
    doc.setLineWidth(0.35);
    doc.roundedRect(16, y, W - 32, boxH, 2.2, 2.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(252, 211, 77);
    doc.text(`#${w.rank}`, 21, y + 6.8);

    doc.setTextColor(255, 255, 255);
    doc.text(
      `${sanitizePdfText(w.handle)} (${sanitizePdfText(w.displayName)})`.slice(0, 62),
      31,
      y + 6.8
    );

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(124, 160, 255);
    doc.text(`Indice sorteado: ${w.drawnIndex} / ${w.poolSizeAtDraw}`, W - 21, y + 6.8, {
      align: 'right',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(208, 222, 240);
    const commentPreview = sanitizePdfText(w.commentText || '(sem texto de comentario)').slice(0, 125);
    doc.text(`"${commentPreview}"`, 21, y + 13.5);

    y += boxH + 2.5;
  }

  if (execution.winners.length > maxWinnersOnPage) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(159, 179, 209);
    doc.text(
      `+ ${execution.winners.length - maxWinnersOnPage} vencedores adicionais registrados integralmente no arquivo JSON verificavel.`,
      16,
      y + 2
    );
    y += 7;
  }

  // Cryptographic Proof Block
  const cryptoY = Math.max(y + 4, H - 78);
  doc.setFillColor(8, 17, 38);
  doc.setDrawColor(76, 134, 245);
  doc.setLineWidth(0.4);
  doc.roundedRect(16, cryptoY, W - 32, 56, 2.5, 2.5, 'FD');

  const isLocalDraw = execution.coordinationMode === 'local_webcrypto_browser';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(124, 160, 255);
  doc.text(
    isLocalDraw
      ? 'PROVA CRIPTOGRAFICA (WEB CRYPTO CSPRNG LOCAL + SHA-256 SEM HOMOLOGACAO)'
      : 'PROVA CRIPTOGRAFICA (BACKEND CSPRNG + SHA-256 COMMIT-REVEAL)',
    21,
    cryptoY + 7
  );

  const monoRows: [string, string][] = [
    ['Execution ID', execution.id],
    ['Snapshot ID', execution.snapshotId],
    ['Algoritmo', sanitizePdfText(execution.algorithm)],
    [
      'Coordenacao',
      isLocalDraw
        ? 'Web Crypto CSPRNG Local (Modo Sem Homologacao)'
        : 'Cloud Firestore Atomic Precondition (exists: false)',
    ],
    ['Snapshot Hash', execution.snapshotHash],
    ['Commitment Hash', execution.commitmentHash],
    [isLocalDraw ? 'Seed Revelada' : 'Server Seed', execution.serverSeedRevealed],
    ['Result Hash', execution.resultHash],
  ];

  let rowY = cryptoY + 13;
  for (const [label, val] of monoRows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(148, 163, 184);
    doc.text(`${label}:`, 21, rowY);

    doc.setFont('courier', 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(240, 246, 255);
    doc.text(sanitizePdfText(val).slice(0, 86), 50, rowY);
    rowY += 5.1;
  }

  // Footer
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(120, 145, 185);
  doc.text(
    `GIO DA SORTE  |  Congelado: ${formatPtBrDateTime(execution.frozenAt)}  |  Sorteado: ${formatPtBrDateTime(execution.executedAt)}`,
    W / 2,
    H - 14,
    { align: 'center' }
  );

  return doc;
}

export async function downloadCommentAuditCertificatePdf(execution: DrawExecutionRecord): Promise<void> {
  const brandLogoDataUrl = await loadBrandLogoDataUrl();
  const doc = buildCommentAuditCertificatePdf(execution, brandLogoDataUrl);
  const safeId = execution.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  doc.save(`certificado-auditoria-comentarios-${safeId}.pdf`);
}

export function downloadCommentAuditCertificateJson(execution: DrawExecutionRecord): void {
  const payload = {
    schemaVersion: 'gio-comment-raffle-certificate-v2',
    verificationInstructions:
      'Verifique SHA-256(serverSeedRevealed + ":" + snapshotHash + ":" + raffleId) === commitmentHash e valide resultHash no endpoint POST /api/comment-raffle/verify.',
    execution,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeId = execution.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  a.href = url;
  a.download = `certificado-auditoria-comentarios-${safeId}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
