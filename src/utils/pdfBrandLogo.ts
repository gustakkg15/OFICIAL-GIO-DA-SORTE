import { jsPDF } from 'jspdf';

const BASE_URL = import.meta.env.BASE_URL || '/';
export const PDF_BRAND_LOGO_URL = `${BASE_URL}assets/aistudio/Logo__G__neon_com_trevo_verde_a2633fdd.png`;

let cachedLogoDataUrl: string | null = null;
let inFlightLogoPromise: Promise<string | null> | null = null;

/**
 * Loads the official GIO DA SORTE logo PNG from /assets/aistudio and converts it
 * to a cached PNG data URL suitable for jsPDF.addImage().
 * Safely resolves to null in non-browser environments (SSR / Node / Vitest).
 */
export function loadBrandLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl) {
    return Promise.resolve(cachedLogoDataUrl);
  }
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  if (inFlightLogoPromise) {
    return inFlightLogoPromise;
  }

  inFlightLogoPromise = new Promise<string | null>((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0, size, size);
          const dataUrl = canvas.toDataURL('image/png');
          cachedLogoDataUrl = dataUrl;
          resolve(dataUrl);
        } catch {
          resolve(null);
        }
      };

      img.onerror = () => {
        resolve(null);
      };

      img.src = PDF_BRAND_LOGO_URL;
    } catch {
      resolve(null);
    }
  }).finally(() => {
    inFlightLogoPromise = null;
  });

  return inFlightLogoPromise;
}

/**
 * Synchronous accessor returning the cached logo data URL if already loaded.
 */
export function getCachedBrandLogoDataUrl(): string | null {
  return cachedLogoDataUrl;
}

/**
 * Draws the official GIO DA SORTE logo inside a rounded badge frame on any jsPDF document,
 * with a clean vector fallback when running offline or in headless tests.
 */
export function drawPdfBrandLogoBadge(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  logoDataUrl?: string | null,
  borderColor: [number, number, number] = [92, 164, 255]
): void {
  const radius = Math.max(1.6, size * 0.22);

  // Dark navy backing badge
  doc.setFillColor(5, 13, 32);
  doc.setDrawColor(borderColor[0], borderColor[1], borderColor[2]);
  doc.setLineWidth(0.45);
  doc.roundedRect(x, y, size, size, radius, radius, 'FD');

  const isPng = Boolean(logoDataUrl && logoDataUrl.startsWith('data:image/png'));
  const isJpeg = Boolean(
    logoDataUrl && (logoDataUrl.startsWith('data:image/jpeg') || logoDataUrl.startsWith('data:image/jpg'))
  );

  if (logoDataUrl && (isPng || isJpeg)) {
    try {
      const pad = Math.max(0.45, size * 0.05);
      doc.addImage(
        logoDataUrl,
        isPng ? 'PNG' : 'JPEG',
        x + pad,
        y + pad,
        size - pad * 2,
        size - pad * 2
      );
      // Re-stroke rounded frame neatly on top
      doc.setDrawColor(borderColor[0], borderColor[1], borderColor[2]);
      doc.setLineWidth(0.45);
      doc.roundedRect(x, y, size, size, radius, radius, 'S');
      return;
    } catch {
      // Fall through to crisp vector emblem
    }
  }

  // Vector fallback emblem ("G" + emerald clover accent)
  const cx = x + size / 2;
  const cy = y + size / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Math.max(7, size * 0.72));
  doc.setTextColor(255, 255, 255);
  doc.text('G', cx - size * 0.08, cy + size * 0.22, { align: 'center' });

  doc.setFillColor(1, 141, 62);
  doc.circle(cx + size * 0.22, cy + size * 0.18, Math.max(1.1, size * 0.14), 'F');
}
