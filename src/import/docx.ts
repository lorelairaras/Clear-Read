import { ImportError } from './validate';

/** Turns Word text into light Markdown. Pictures are not read; the caller warns about them. */
export async function readDocx(bytes: ArrayBuffer): Promise<{ text: string; pictures: number }> {
  const mammoth = await import('mammoth');
  let html: string;
  try {
    ({ value: html } = await mammoth.convertToHtml({ arrayBuffer: bytes }, { convertImage: mammoth.images.imgElement(async () => ({ src: '' })) }));
  } catch {
    throw new ImportError('corrupt');
  }
  // DOMParser builds an inert document: scripts do not run and nothing is loaded from it.
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  const lines: string[] = [];
  const clean = (node: Element) => (node.textContent ?? '').replace(/\s+/g, ' ').trim();
  const walk = (parent: Element) => {
    for (const node of parent.children) {
      const tag = node.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) lines.push('', `${'#'.repeat(Number(tag[1]))} ${clean(node)}`, '');
      else if (tag === 'ul' || tag === 'ol') {
        lines.push('');
        [...node.children].forEach((item, index) => {
          const own = [...item.childNodes].filter((child) => !(child instanceof Element && /^(ul|ol)$/i.test(child.tagName)));
          const text = own.map((child) => child.textContent ?? '').join('').replace(/\s+/g, ' ').trim();
          if (text) lines.push(tag === 'ol' ? `${index + 1}. ${text}` : `- ${text}`);
          for (const child of item.children) if (/^(ul|ol)$/i.test(child.tagName)) walk({ children: [child] } as unknown as Element);
        });
        lines.push('');
      } else if (tag === 'table') {
        lines.push('');
        for (const row of node.querySelectorAll('tr')) lines.push(`| ${[...row.children].map((cell) => clean(cell).replaceAll('|', '/')).join(' | ')} |`);
        lines.push('');
      } else if (tag === 'p') {
        const text = clean(node);
        if (text) lines.push('', text, '');
      } else walk(node);
    }
  };
  walk(body);
  return { text: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim(), pictures: body.querySelectorAll('img').length };
}
