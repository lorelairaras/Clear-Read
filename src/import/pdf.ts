import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { HARD_GAP, layoutLines, SOFT_GAP, type Cell, type Line } from './layout';
import { ImportError } from './validate';

const assets = `${import.meta.env.BASE_URL}vendor/pdfjs/`;

export async function openPdf(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  try {
    return await pdfjs.getDocument({
      data: new Uint8Array(data.slice(0)),
      cMapUrl: `${assets}cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${assets}standard_fonts/`,
      wasmUrl: `${assets}wasm/`,
    }).promise;
  } catch (error) {
    throw new ImportError((error as Error).name === 'PasswordException' ? 'password' : 'corrupt');
  }
}

interface Item { str: string; x: number; y: number; size: number; width: number; end: boolean }

/** Groups the pieces of text a PDF stores into lines, then lays them out. Here `y` grows up the page. */
export function layoutText(items: readonly Item[]): string {
  const lines: Line[] = [];
  let line: Line | null = null;
  let before: Item | null = null;
  for (const item of items) {
    // Blanks carry no meaning: the real distance to the next word decides.
    if (!item.str.trim()) continue;
    // Some files draw a word twice to make it bold.
    if (before && before.str === item.str && Math.abs(before.x - item.x) < 1 && Math.abs(before.y - item.y) < 1) continue;
    const y = -item.y;
    const size = item.size || 10;
    const cell: Cell | undefined = line?.cells.at(-1);
    const gap = cell ? item.x - cell.right : 0;
    const digits = /^[\d\s,–-]*\d[\d\s,–-]*$/;
    if (line && cell && gap > -line.size * 2 && Math.abs(line.y - y) < Math.max(2, Math.max(line.size, size) * 0.6)) {
      const raised = line.y - y;
      const small = Math.min(line.size, size) < Math.max(line.size, size) * 0.8;
      if (size <= line.size && raised > line.size * (small ? 0.12 : 0.2) && gap < line.size * 0.6 && digits.test(item.str)) {
        // A raised number is a footnote mark or cents. "PHP 500" with a raised 1 must not become 5001.
        const mark = item.str.trim();
        cell.text += /(?:^|[\s\d])(?:m|cm|mm|km|ft|in)$/i.test(cell.text) && /^[23]$/.test(mark) ? (mark === '2' ? '²' : '³') : ` [${mark}]`;
        cell.right = item.x + item.width;
        before = item;
        continue;
      }
      if (small || Math.abs(raised) < Math.max(2, line.size * 0.5)) {
        if (small && size > line.size && line.cells.length === 1 && digits.test(cell.text)) cell.text = `[${cell.text.trim()}] `;
        if (gap > line.size * SOFT_GAP) line.cells.push({ text: item.str, x: item.x, right: item.x + item.width, soft: gap <= line.size * HARD_GAP });
        else {
          const blank = gap > line.size * 0.18 || gap < -line.size * 0.3 || (before !== null && /\s$/.test(before.str));
          cell.text += (blank ? ' ' : '') + item.str;
          cell.right = item.x + item.width;
        }
        if (size > line.size) Object.assign(line, { size, y });
        before = item;
        continue;
      }
    }
    line = { cells: [{ text: item.str, x: item.x, right: item.x + item.width }], y, size };
    lines.push(line);
    before = item;
  }
  return layoutLines(lines);
}

/** What someone typed or ticked in a PDF form. It is kept apart from the page text in the file. */
async function formEntries(page: PDFPageProxy): Promise<string[]> {
  const entries: string[] = [];
  for (const field of await page.getAnnotations()) {
    const name = String(field.alternativeText || field.fieldName || '').trim();
    if (field.subtype === 'FreeText') { const note = String(field.contentsObj?.str ?? '').replace(/\s+/g, ' ').trim(); if (note) entries.push(`- ${note}`); continue; }
    if (field.subtype !== 'Widget' || field.pushButton || field.hidden) continue;
    // Never store a password, but say that something was typed there.
    if (field.password) { if (field.fieldValue) entries.push(`- ${name}: (hidden)`); continue; }
    const ticked = field.checkBox ? field.fieldValue === field.exportValue : field.radioButton ? field.fieldValue === field.buttonValue : null;
    if (ticked !== null) { if (ticked && field.fieldValue && field.fieldValue !== 'Off') entries.push(`- ${name}: ✓ ${field.radioButton ? field.fieldValue : ''}`.trim()); continue; }
    // A list can store a code such as "02" for "No, cancel". The reader needs the words.
    const shown = (value: string) => field.options?.find((option: { exportValue: string; displayValue: string }) => option.exportValue === value)?.displayValue ?? value;
    const value = [field.fieldValue ?? ''].flat().map(shown).join(', ').replace(/\s+/g, ' ').trim();
    if (value) entries.push(`- ${name}: ${value}`);
  }
  return entries;
}

/** Doubtful means much of the text runs sideways, so its order cannot be trusted. */
export async function pageText(page: PDFPageProxy): Promise<{ text: string; doubtful: boolean }> {
  const { Util } = await import('pdfjs-dist');
  const content = await page.getTextContent();
  // Positions as a reader sees them, after any page rotation.
  const { transform } = page.getViewport({ scale: 1 });
  const items: Item[] = [];
  let letters = 0;
  let sideways = 0;
  for (const item of content.items) {
    if (!('str' in item)) continue;
    const [a, b, , , x, y] = Util.transform(transform, item.transform as number[]) as number[];
    letters += item.str.trim().length;
    if (Math.abs(b!) > Math.abs(a!) * 0.2 || a! < 0) sideways += item.str.trim().length;
    items.push({ str: item.str, x: x!, y: -y!, size: Math.hypot(a!, b!) || item.height, width: item.width, end: item.hasEOL });
  }
  const entries = await formEntries(page);
  return { text: [layoutText(items), ...(entries.length ? [entries.join('\n')] : [])].filter(Boolean).join('\n\n'), doubtful: sideways > letters * 0.2 };
}

/** Whether anything is drawn on the page, and how much of it pictures cover. Hidden text means a scan that was already read. */
export async function drawn(page: PDFPageProxy): Promise<{ anything: boolean; picture: number; hiddenText: boolean }> {
  const { OPS, Util } = await import('pdfjs-dist');
  const list = await page.getOperatorList();
  const { width, height } = page.getViewport({ scale: 1, rotation: 0 });
  const pictures: number[] = [OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject, OPS.paintImageXObjectRepeat];
  const shapes: number[] = [OPS.constructPath, OPS.shadingFill];
  let place = [1, 0, 0, 1, 0, 0];
  const saved: number[][] = [];
  let anything = false;
  let picture = 0;
  let hiddenText = false;
  list.fnArray.forEach((operation, index) => {
    const values = list.argsArray[index] as unknown[] | null;
    if (operation === OPS.save || operation === OPS.paintFormXObjectBegin) saved.push(place);
    if (operation === OPS.restore || operation === OPS.paintFormXObjectEnd) place = saved.pop() ?? place;
    if (operation === OPS.transform) place = Util.transform(place, values as number[]);
    if (operation === OPS.paintFormXObjectBegin && Array.isArray(values?.[0])) place = Util.transform(place, values[0] as number[]);
    if (pictures.includes(operation)) {
      anything = true;
      picture += Math.abs(place[0]! * place[3]! - place[1]! * place[2]!) / (width * height);
    }
    if (shapes.includes(operation)) anything = true;
    if (operation === OPS.setTextRenderingMode && values?.[0] === 3) hiddenText = true;
  });
  return { anything, picture, hiddenText };
}

export async function renderPage(page: PDFPageProxy, canvas: HTMLCanvasElement, width: number, maxPixels = 8_000_000): Promise<void> {
  const base = page.getViewport({ scale: 1 });
  let scale = width / base.width;
  const pixels = base.width * base.height * scale * scale;
  if (pixels > maxPixels) scale *= Math.sqrt(maxPixels / pixels);
  const viewport = page.getViewport({ scale });
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvas, viewport }).promise;
}
