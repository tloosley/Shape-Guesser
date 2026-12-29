import type { ShareSummary } from '../game/share.ts';

/** The address of the app itself, without any screen or private state. */
export const appUrl = (): string => `${location.origin}${location.pathname}`;

export type ShareOutcome = 'shared' | 'copied' | 'saved' | 'cancelled' | 'failed';

const wasCancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or a page without clipboard permission.
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
}

export async function shareString(text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (error) {
      if (wasCancelled(error)) return 'cancelled';
    }
  }
  return (await copy(text)) ? 'copied' : 'failed';
}

const NAVY = '#12213f';
const PAPER = '#f5ecd9';
const CORAL = '#ff7452';
const SAND = '#d8cbb0';

/** Draws the result card on the device. It contains the summary only, never the answer. */
export async function drawCard(summary: ShareSummary, url: string): Promise<Blob> {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas is not available');
  await document.fonts?.load('64px "Young Serif"').catch(() => undefined);
  const display = '"Young Serif", Georgia, serif';
  const body = 'system-ui, sans-serif';

  c.fillStyle = PAPER;
  c.fillRect(0, 0, size, size);
  // The neatline, as around every shape in the game.
  c.lineWidth = 28;
  c.strokeStyle = NAVY;
  c.setLineDash([81, 81]);
  c.strokeRect(54, 54, size - 108, size - 108);
  c.setLineDash([]);
  c.lineWidth = 4;
  c.strokeRect(38, 38, size - 76, size - 76);
  c.strokeRect(70, 70, size - 140, size - 140);

  c.fillStyle = NAVY;
  c.textBaseline = 'alphabetic';
  c.font = `76px ${display}`;
  c.fillText(summary.title, 130, 210, 820);
  c.font = `44px ${body}`;
  c.fillText(summary.result, 130, 284, 820);

  const top = 350;
  const rowHeight = 88;
  summary.rows.forEach((row, i) => {
    const y = top + i * rowHeight;
    c.fillStyle = SAND;
    c.fillRect(130, y, 640, 56);
    c.fillStyle = row.found ? CORAL : NAVY;
    c.fillRect(130, y, row.found ? 640 : 640 * Math.min(0.97, row.closeness / 100), 56);
    c.fillStyle = NAVY;
    c.font = `600 42px ${body}`;
    c.fillText(row.found ? 'Found' : `${row.closeness}%`, 800, y + 43);
  });

  c.font = `34px ${body}`;
  c.fillText(url.replace(/^https?:\/\//, '').replace(/\/$/, ''), 130, 960, 820);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The image could not be made'))), 'image/png');
  });
}

export async function shareImage(blob: Blob, name: string): Promise<ShareOutcome> {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (wasCancelled(error)) return 'cancelled';
    }
  }
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
  return 'saved';
}
