import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { itemNumber, joinLines, startsItem } from './lines';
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
interface Line { text: string; y: number; size: number; x: number; right: number }

/** Joins the pieces of text a PDF stores into lines, paragraphs, headings and list items. */
export function layoutText(items: readonly Item[]): string {
  const lines: Line[] = [];
  let current: Line | null = null;
  let lastRight = 0;
  for (const item of items) {
    if (!item.str && !item.end) continue;
    const sameLine: boolean = current !== null && Math.abs(current.y - item.y) < Math.max(2, current.size * 0.5) && item.x >= lastRight - current.size * 2;
    // A PDF often fills the space between columns with one wide blank. It is a gap, not a word space.
    if (item.str && !item.str.trim() && item.width > (current?.size ?? 10) * 1.5) continue;
    if (item.str) {
      if (current && sameLine) {
        const gap = item.x - lastRight;
        const wide = gap > current.size * 2.5 && item.str.trim() && !current.text.endsWith(' ');
        const space = gap > current.size * 0.18 && !current.text.endsWith(' ') && !item.str.startsWith(' ');
        current.text += (wide ? '   ' : space ? ' ' : '') + item.str;
        if (item.str.trim()) current.size = Math.max(current.size, item.size);
      } else {
        current = { text: item.str, y: item.y, size: item.size || 10, x: item.x, right: 0 };
        lines.push(current);
      }
      lastRight = item.x + item.width;
      current.right = lastRight;
    }
  }
  const solid = lines.map((line) => ({ ...line, cells: line.text.trim().split(/ {3,}/), text: line.text.replace(/\s{2,}/g, ' ').trim() })).filter((line) => line.text);
  if (!solid.length) return '';
  // The most common letter size, by amount of text, is the body size.
  const weight = new Map<number, number>();
  for (const line of solid) weight.set(Math.round(line.size), (weight.get(Math.round(line.size)) ?? 0) + line.text.length);
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]![0];
  const gaps = solid.slice(1).map((line, index) => solid[index]!.y - line.y).filter((gap) => gap > 0).sort((a, b) => a - b);
  const usual = gaps[Math.floor(gaps.length * 0.35)] ?? body * 1.3;
  const out: string[] = [];
  let previous: Line | null = null;
  let previousHeading = false;
  let last: number | null = null;
  for (const [index, line] of solid.entries()) {
    // Text side by side on two or more lines is a table or columns. Joining it would mix two sentences into one.
    const beside = (other: { cells: string[] } | undefined) => (other?.cells.length ?? 0) > 1;
    if (beside(line) && (beside(solid[index - 1]) || beside(solid[index + 1]))) {
      if (!beside(solid[index - 1])) out.push('');
      out.push(`| ${line.cells.map((cell) => cell.trim().replaceAll('|', '/')).join(' | ')} |`);
      if (!beside(solid[index + 1])) out.push('');
      previous = null;
      previousHeading = false;
      continue;
    }
    const heading = line.size >= body * 1.15 && line.text.length < 140 && !/[.;,]$/.test(line.text);
    const gap = previous ? previous.y - line.y : Infinity;
    const item = startsItem(line.text, previous?.text ?? null, last, gap > usual * 1.45);
    if (item) last = itemNumber(line.text);
    const newBlock: boolean = !previous || heading !== previousHeading || item || gap > usual * 1.45 || gap < -body;
    const text = item ? line.text.replace(/^[•▪◦*-]\s+/, '- ') : line.text;
    if (heading) {
      if (previousHeading && !newBlock) out[out.length - 1] += ` ${text}`;
      else out.push('', `${line.size >= body * 1.5 ? '#' : '##'} ${text}`);
    } else if (newBlock) out.push(...(item ? [text] : ['', text]));
    else {
      out.push(joinLines(out.pop()!, text));
    }
    previous = line;
    previousHeading = heading;
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** What someone typed or ticked in a PDF form. It is kept apart from the page text in the file. */
async function formEntries(page: PDFPageProxy): Promise<string[]> {
  const entries: string[] = [];
  for (const field of await page.getAnnotations()) {
    const name = String(field.alternativeText || field.fieldName || '').trim();
    if (field.subtype === 'FreeText') { const note = String(field.contentsObj?.str ?? '').replace(/\s+/g, ' ').trim(); if (note) entries.push(`- ${note}`); continue; }
    if (field.subtype !== 'Widget' || field.pushButton) continue;
    const ticked = field.checkBox ? field.fieldValue === field.exportValue : field.radioButton ? field.fieldValue === field.buttonValue : null;
    if (ticked !== null) { if (ticked && field.fieldValue && field.fieldValue !== 'Off') entries.push(`- ${name}: ✓ ${field.radioButton ? field.fieldValue : ''}`.trim()); continue; }
    const value = [field.fieldValue ?? ''].flat().join(', ').replace(/\s+/g, ' ').trim();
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
