import { continues, isMarker, joinLines, startsItem, type ListPlaces } from './lines';

/**
 * Turns lines with positions into text, for PDF pages and for pictures.
 *
 * Text is joined only when it sits together on the page. Words next to each other in a file can be far
 * apart for the reader, and joining them can put a child's fee under "Adult fee".
 */
export interface Cell {
  text: string;
  x: number;
  right: number;
  /** The gap before this cell is only a little wide. It counts if the next line has a gap there too. */
  soft?: boolean;
}
/** `y` grows down the page. */
export interface Line { cells: Cell[]; y: number; size: number }

/** Gaps between cells, in letter sizes. */
export const SOFT_GAP = 1.2;
export const HARD_GAP = 2.5;
const BLANK = '–';

interface Block { kind: 'heading' | 'text' | 'item' | 'rows'; text: string; size: number; left: number; right: number; y: number; lastRight: number; lastText: string }

const overlap = (a: { x: number; right: number }, b: { x: number; right: number }) => Math.min(a.right, b.right) - Math.max(a.x, b.x);
const wordCount = (text: string) => text.split(/\s+/).length;

function joinCells(cells: readonly Cell[], keep: (cell: Cell, index: number, all: readonly Cell[]) => boolean): Cell[] {
  const out: Cell[] = [];
  cells.forEach((cell, index) => {
    const before = out.at(-1);
    if (before && !keep(cell, index, cells)) Object.assign(before, { text: `${before.text} ${cell.text}`, right: Math.max(before.right, cell.right) });
    else out.push({ ...cell });
  });
  return out;
}

/** Some files store a table column by column. Short pieces on the same height are put back into rows. */
function restoreRows(lines: Line[]): Line[] {
  const rows: Line[][] = [];
  for (const line of lines) {
    const row = rows.find(([first]) => Math.abs(first!.y - line.y) < line.size * 0.3);
    if (row) row.push(line);
    else rows.push([line]);
  }
  const shared = rows.filter((row) => row.length > 1);
  const cells = shared.flat().flatMap((line) => line.cells);
  if (shared.length < 2 || cells.reduce((sum, cell) => sum + wordCount(cell.text), 0) / cells.length > 3) return lines;
  const merged = new Map(shared.map((row) => [row[0]!, { ...row[0]!, cells: row.flatMap((line) => line.cells).sort((a, b) => a.x - b.x) }]));
  const gone = new Set(shared.flatMap((row) => row.slice(1)));
  return lines.filter((line) => !gone.has(line)).map((line) => merged.get(line) ?? line);
}

/** Where the columns of a table are. The narrowest cells decide, so a wide title cannot join two columns. */
function findColumns(cells: readonly Cell[]): { x: number; right: number }[] {
  const columns: { x: number; right: number }[] = [];
  for (const cell of [...cells].sort((a, b) => a.right - a.x - (b.right - b.x))) {
    const touching = columns.filter((column) => overlap(column, cell) > 0);
    if (!touching.length) columns.push({ x: cell.x, right: cell.right });
    else if (touching.length === 1) Object.assign(touching[0]!, { x: Math.min(touching[0]!.x, cell.x), right: Math.max(touching[0]!.right, cell.right) });
  }
  return columns.sort((a, b) => a.x - b.x);
}

export function layoutLines(input: readonly Line[]): string {
  let lines = input
    .map((line) => {
      const cells = line.cells.map((cell) => ({ ...cell, text: cell.text.replace(/\s+/g, ' ').trim() })).filter((cell) => cell.text);
      // A bullet or number is often set far from its text.
      return { ...line, cells: joinCells(cells, (_cell, index) => !(index === 1 && isMarker(cells[0]!.text))) };
    })
    .filter((line) => line.cells.length);
  if (!lines.length) return '';

  // The most common letter size, by amount of text, is the body size.
  const weight = new Map<number, number>();
  for (const line of lines) for (const cell of line.cells) weight.set(Math.round(line.size), (weight.get(Math.round(line.size)) ?? 0) + cell.text.length);
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]![0] || 10;

  const reach = (line: Line) => ({ x: line.cells[0]!.x, right: line.cells.at(-1)!.right });
  // Usual distance from a line to the next one below it in the same place.
  const gaps: number[] = [];
  lines.forEach((line, index) => {
    let nearest = Infinity;
    for (let other = Math.max(0, index - 30); other < Math.min(lines.length, index + 30); other++) {
      const gap = lines[other]!.y - line.y;
      if (gap > body * 0.5 && gap < nearest && overlap(reach(line), reach(lines[other]!)) > 0) nearest = gap;
    }
    if (nearest < Infinity) gaps.push(nearest);
  });
  gaps.sort((a, b) => a - b);
  const typical = gaps[Math.floor(gaps.length * 0.35)] ?? body * 1.3;
  const usual = gaps.length < 4 ? Math.min(typical, body * 1.6) : typical;

  lines = restoreRows(lines);
  // A small gap separates cells only when a neighbor has a gap in the same place. Otherwise it is stretched text.
  const original = lines;
  lines = lines.map((line, at) => ({
    ...line,
    cells: joinCells(line.cells, (cell, index, all) => {
      if (!cell.soft) return true;
      // Many equal gaps in one line are text stretched to fill the width.
      const widths = all.slice(1).map((next, place) => next.x - all[place]!.right);
      if (widths.length > 2 && Math.max(...widths) < Math.min(...widths) * 1.25) return false;
      const gap = { x: line.cells[index - 1]!.right, right: cell.x };
      return [original[at - 1], original[at + 1]].some((other) => other && Math.abs(other.y - line.y) <= usual * 3.2
        && other.cells.some((next, place) => place > 0 && overlap(gap, { x: other.cells[place - 1]!.right, right: next.x }) > body * 0.5));
    }),
  }));

  const blocks: Block[] = [];
  let open: Block[] = [];
  const reached: ListPlaces = new Map();

  const addLine = (line: Line) => {
    const cell = line.cells[0]!;
    const { text } = cell;
    const heading = line.size >= body * 1.15 && text.length < 140 && !/[.;,]$/.test(text);
    const above = open
      .filter((block) => {
        const gap = line.y - block.y;
        const near = usual * (continues(block.lastText, text) ? 2.6 : 1.45);
        return gap > body * 0.3 && gap <= near && (block.kind === 'heading') === heading && Math.abs(block.size - line.size) < body * 0.15 && overlap({ x: block.left, right: block.right }, cell) > 0;
      })
      .sort((a, b) => b.y - a.y)[0];
    const item = !heading && startsItem(text, above?.lastText ?? null, reached);
    // If the next word would have fitted on the line above, the writer ended that paragraph on purpose.
    let ended = false;
    if (above && !heading && /^\p{Lu}/u.test(text) && !/[,-]$/.test(above.lastText)) {
      const edge = Math.max(...lines.filter((other) => other.cells.length === 1 && Math.abs(other.size - line.size) < body * 0.15 && overlap(reach(other), cell) > 0).map((other) => other.cells[0]!.right));
      const word = ((cell.right - cell.x) * text.split(' ')[0]!.length) / text.length;
      ended = above.lastRight + word + body * 0.3 < above.left + (edge - above.left) * 0.85;
    }
    if (above && !item && !ended) {
      Object.assign(above, { text: joinLines(above.text, text), left: Math.min(above.left, cell.x), right: Math.max(above.right, cell.right), y: line.y, lastRight: cell.right, lastText: text });
      return;
    }
    const block: Block = {
      kind: heading ? 'heading' : item ? 'item' : 'text',
      text: heading ? `${line.size >= body * 1.5 ? '#' : '##'} ${text}` : item ? text.replace(/^[•▪◦*–-]\s+/, '- ') : text,
      size: line.size, left: cell.x, right: cell.right, y: line.y, lastRight: cell.right, lastText: text,
    };
    blocks.push(block);
    open = [...open.slice(-7), block];
  };

  for (let at = 0; at < lines.length; at++) {
    if (lines[at]!.cells.length < 2) { addLine(lines[at]!); continue; }
    // Collect the whole table: rows, and single cells that have more rows below them.
    const follows = (index: number, limit: number) => {
      const gap = lines[index] ? lines[index]!.y - lines[index - 1]!.y : 0;
      return gap > 0 && gap <= usual * limit;
    };
    let end = at;
    for (let next = at + 1; next < lines.length && next <= end + 4 && follows(next, 3.2); next++) if (lines[next]!.cells.length > 1) end = next;
    const columns = findColumns(lines.slice(at, end + 1).filter((line) => line.cells.length > 1).flatMap((line) => line.cells));
    const spans = (cell: Cell) => columns.filter((column) => overlap(column, cell) > 0).length;
    const columnOf = (cell: Cell) => {
      const scores = columns.map((column) => overlap(column, cell));
      return scores.indexOf(Math.max(...scores));
    };
    while (follows(end + 1, 1.6) && lines[end + 1]!.cells.length === 1 && spans(lines[end + 1]!.cells[0]!) === 1 && columnOf(lines[end + 1]!.cells[0]!) > 0) end++;

    let row: string[] = [];
    let rowY = 0;
    const closeRow = () => {
      if (row.length) blocks.push({ kind: 'rows', text: `| ${row.map((text) => text.replaceAll('|', '/') || BLANK).join(' | ')} |`, size: body, left: 0, right: 0, y: rowY, lastRight: 0, lastText: '' });
      row = [];
    };
    open = [];
    for (; at <= end; at++) {
      const line = lines[at]!;
      if (line.cells.length === 1 && (spans(line.cells[0]!) > 1 || line.size >= body * 1.15)) {
        // A full-width sentence between rows is not part of the table.
        closeRow();
        addLine(line);
        continue;
      }
      open = [];
      const placed: string[] = columns.map(() => '');
      for (const cell of line.cells) {
        let column = columnOf(cell);
        while (placed[column] && column < columns.length - 1) column++;
        placed[column] = placed[column] ? `${placed[column]} / ${cell.text}` : cell.text;
      }
      const above = row;
      const enough = line.cells.length > 1 ? 3 : 2;
      if (above.length && line.y - rowY <= usual * 1.5 && placed.every((text, column) => !text || (continues(above[column]!, text) && wordCount(above[column]!) >= enough))) {
        row = above.map((text, column) => (placed[column] ? joinLines(text, placed[column]!) : text));
      } else {
        closeRow();
        row = placed;
      }
      rowY = line.y;
    }
    closeRow();
    at = end;
  }

  return blocks
    .map((block, index) => {
      const before = blocks[index - 1]?.kind;
      return (block.kind === 'item' || (block.kind === 'rows' && before === 'rows') ? '\n' : '\n\n') + block.text;
    })
    .join('')
    .trim();
}
