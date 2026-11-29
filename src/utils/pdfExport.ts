import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Winner, RaffleSettings } from '../types';
import { formatDateTime } from './raffle';
import { drawPdfBrandLogoBadge, loadBrandLogoDataUrl } from './pdfBrandLogo';

/**
 * Generates and downloads an elegant, publication-grade A4 PDF report
 * containing the complete list of raffle winners, tickets, prizes, and timestamps.
 */
export async function exportWinnersHistoryPdf(winners: Winner[], settings: RaffleSettings): Promise<void> {
  if (winners.length === 0) return;

  const brandLogoDataUrl = await loadBrandLogoDataUrl();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const raffleTitle = (settings.raffleTitle || 'Sorteio Oficial GIO DA SORTE').trim();
  const organizerName = (settings.organizerName || 'Sorteador Oficial').trim();
  const raffleCode = (settings.raffleCode || 'GIO-7492').trim().toUpperCase();
  const generatedAtLabel = formatDateTime(Date.now());

  // --- 1. OFFICIAL TOP HEADER BANNER ---
  const headerHeight = 38;
  doc.setFillColor(8, 14, 30); // #080E1E GIO Surface Navy
  doc.rect(0, 0, pageWidth, headerHeight, 'F');

  // Dual-tone top hairline bar (Cobalt Blue + Emerald)
  doc.setFillColor(1, 49, 205); // #0131CD
  doc.rect(0, 0, pageWidth * 0.72, 2.2, 'F');
  doc.setFillColor(1, 141, 62); // #018D3E
  doc.rect(pageWidth * 0.72, 0, pageWidth * 0.28, 2.2, 'F');

  // Official GIO DA SORTE Logo Badge
  const logoSize = 16;
  drawPdfBrandLogoBadge(doc, marginX, 11.2, logoSize, brandLogoDataUrl, [92, 164, 255]);
  const textStartX = marginX + logoSize + 4.5;

  // Eyebrow label
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(124, 160, 255); // #7CA0FF
  doc.text('GIO DA SORTE  ·  RELATÓRIO OFICIAL DE GANHADORES', textStartX, 13.0);

  // Main Raffle Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(248, 250, 252); // #F8FAFC
  const titleLines = doc.splitTextToSize(raffleTitle, contentWidth - 48 - logoSize - 4.5);
  doc.text(titleLines[0] || raffleTitle, textStartX, 21.2);

  // Organizer & Issue Date subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(148, 163, 184); // #94A3B8
  doc.text(`Organizador: ${organizerName}  ·  Emitido em ${generatedAtLabel}`, textStartX, 28.5);

  // Right-side Code Badge Box
  const codeBoxWidth = 42;
  const codeBoxX = pageWidth - marginX - codeBoxWidth;
  doc.setFillColor(13, 22, 46); // #0D162E
  doc.setDrawColor(45, 74, 158);
  doc.setLineWidth(0.35);
  doc.roundedRect(codeBoxX, 10, codeBoxWidth, 18.5, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  doc.text('CÓDIGO DA SALA', codeBoxX + codeBoxWidth / 2, 16.2, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(124, 160, 255);
  doc.text(`#${raffleCode}`, codeBoxX + codeBoxWidth / 2, 23.6, { align: 'center' });

  // --- 2. EXECUTIVE SUMMARY CARDS ROW ---
  const summaryY = headerHeight + 7;
  const cardGap = 4;
  const cardWidth = (contentWidth - cardGap * 2) / 3;
  const cardHeight = 18;

  const sortedByDate = [...winners].sort((a, b) => b.drawnAt - a.drawnAt);
  const latestDrawText = sortedByDate[0] ? formatDateTime(sortedByDate[0].drawnAt) : '—';
  const uniqueWinnersCount = new Set(winners.map((w) => w.participantId || w.name.toLowerCase())).size;

  const summaryCards = [
    {
      label: 'TOTAL DE SORTEIOS',
      value: `${winners.length} ${winners.length === 1 ? 'registro' : 'registros'}`,
      sub: `${uniqueWinnersCount} ${uniqueWinnersCount === 1 ? 'ganhador único' : 'ganhadores únicos'}`,
      accent: [1, 49, 205] as [number, number, number],
    },
    {
      label: 'ÚLTIMA REALIZAÇÃO',
      value: latestDrawText,
      sub: sortedByDate[0] ? `Último: ${sortedByDate[0].name}` : '',
      accent: [1, 141, 62] as [number, number, number],
    },
    {
      label: 'REGRA DA SÉRIE',
      value: `${settings.rate.toLocaleString('pt-BR')} moedas / bilhete`,
      sub: settings.exclude ? 'Exclusão de repetidos ativa' : 'Repetição permitida',
      accent: [71, 85, 105] as [number, number, number],
    },
  ];

  summaryCards.forEach((card, idx) => {
    const x = marginX + idx * (cardWidth + cardGap);
    doc.setFillColor(248, 250, 252); // #F8FAFC
    doc.setDrawColor(226, 232, 240); // #E2E8F0
    doc.setLineWidth(0.3);
    doc.roundedRect(x, summaryY, cardWidth, cardHeight, 2, 2, 'FD');

    // Subtle top accent hairline on each summary card
    doc.setFillColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.rect(x, summaryY, cardWidth, 1.1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, x + 3.5, summaryY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const valClipped = doc.splitTextToSize(card.value, cardWidth - 7)[0] || card.value;
    doc.text(valClipped, x + 3.5, summaryY + 11.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    const subClipped = doc.splitTextToSize(card.sub, cardWidth - 7)[0] || card.sub;
    doc.text(subClipped, x + 3.5, summaryY + 15.6);
  });

  // Section heading above table
  const tableTitleY = summaryY + cardHeight + 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('LISTA COMPLETA DE GANHADORES', marginX, tableTitleY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Ordenado do sorteio mais recente para o mais antigo', pageWidth - marginX, tableTitleY, {
    align: 'right',
  });

  // --- 3. STYLED WINNERS TABLE ---
  const tableBody = winners.map((winner, index) => [
    `#${winners.length - index}`,
    winner.name,
    `#${winner.number.toLocaleString('pt-BR')}`,
    winner.prize || settings.currentPrize || 'Prêmio Oficial',
    formatDateTime(winner.drawnAt),
  ]);

  autoTable(doc, {
    startY: tableTitleY + 3.5,
    margin: { left: marginX, right: marginX, bottom: 20, top: 16 },
    head: [['RODADA', 'GANHADOR', 'BILHETE', 'PRÊMIO', 'DATA E HORA']],
    body: tableBody,
    theme: 'grid',
    showHead: 'everyPage',
    styles: {
      font: 'helvetica',
      fontSize: 8.8,
      cellPadding: { top: 3.6, right: 3.5, bottom: 3.6, left: 3.5 },
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.25,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [13, 22, 46], // #0D162E
      textColor: [248, 250, 252],
      fontStyle: 'bold',
      fontSize: 7.6,
      cellPadding: { top: 4.2, right: 3.5, bottom: 4.2, left: 3.5 },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 18, halign: 'center', fontStyle: 'bold', textColor: [71, 85, 105] },
      1: { cellWidth: 48, fontStyle: 'bold', textColor: [15, 23, 42] },
      2: { cellWidth: 26, halign: 'center', fontStyle: 'bold', textColor: [1, 49, 205] },
      3: { cellWidth: 'auto', textColor: [51, 65, 85] },
      4: { cellWidth: 36, halign: 'right', textColor: [71, 85, 105], fontSize: 8.2 },
    },
  });

  // --- 4. PAGE FOOTERS (WITH TOTAL PAGE NUMBERS) ---
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    const footerY = pageHeight - 10;

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, footerY - 4.5, pageWidth - marginX, footerY - 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('GIO DA SORTE · Registro oficial e auditável de sorteios', marginX, footerY);

    doc.setFont('helvetica', 'bold');
    doc.text(`Página ${page} de ${totalPages}`, pageWidth - marginX, footerY, {
      align: 'right',
    });
  }

  const safeSlug = raffleCode.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`gio-da-sorte-ganhadores-${safeSlug || 'oficial'}-${dateStamp}.pdf`);
}
