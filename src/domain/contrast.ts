/** Contrast of two colors, as WCAG 2.2 defines it. Colors are written as #rrggbb. */
const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((part) => part / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((m, n) => m - n) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

export const STRONG = 7;
export const READABLE = 4.5;
/** WCAG sets no upper limit, but above this some readers find the page harsh, so the app points to softer pairs. */
export const HARSH = 15;
/** Black or white, whichever is easier to read here. One of them always reaches at least 4.5 to 1. */
export const safeText = (paper: string) => (contrast('#000000', paper) >= contrast('#ffffff', paper) ? '#000000' : '#ffffff');
export const isDark = (paper: string) => safeText(paper) === '#ffffff';
/** The reader's text color, or black or white when theirs could not be read. */
export const shownText = (text: string, paper: string) => (contrast(text, paper) >= READABLE ? text : safeText(paper));

/** The nearest stronger shade of the same color that reaches 7 to 1, or null when the background is too much in between. */
export function strongerText(text: string, paper: string): string | null {
  const from = channels(text);
  const to = channels(safeText(paper));
  for (let step = 0; step <= 100; step++) {
    const mixed = `#${from.map((part, at) => Math.round(part + ((to[at]! - part) * step) / 100).toString(16).padStart(2, '0')).join('')}`;
    if (contrast(mixed, paper) >= STRONG) return mixed;
  }
  return null;
}

export const COLOR_PAIRS = [
  // Soft pairs come first: they pass 7 to 1 without the glare of pure black and white.
  { name: 'softBlack', paper: '#f6f6f4', text: '#3a3a3a' },
  { name: 'softWhite', paper: '#242424', text: '#d2d2d0' },
  { name: 'black', paper: '#ffffff', text: '#000000' },
  { name: 'white', paper: '#000000', text: '#ffffff' },
  { name: 'cream', paper: '#fff8e1', text: '#2b2110' },
  { name: 'blue', paper: '#e3f0ff', text: '#10233f' },
  { name: 'green', paper: '#e6f5e4', text: '#13301a' },
  { name: 'pink', paper: '#fde8f0', text: '#3d0a24' },
  { name: 'gray', paper: '#e6e6e6', text: '#1a1a1a' },
  { name: 'night', paper: '#0b1f3a', text: '#ffe98a' },
] as const;
