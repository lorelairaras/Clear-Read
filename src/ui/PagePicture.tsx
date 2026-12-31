import { useEffect, useRef, useState } from 'react';
import type { DocumentRecord } from '../domain/types';
import { getFile } from '../storage/repository';
import { Notice } from './components';
import { useT } from './i18n';

export const hasPictures = (document: DocumentRecord) => document.format === 'pdf' || document.format === 'image';

/** Shows the page exactly as it is in the original file. */
export function PagePicture({ document, page }: { document: DocumentRecord; page: number }) {
  const t = useT();
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    let address: string | null = null;
    let close: (() => unknown) | null = null;
    setState('loading');
    void (async () => {
      const blob = await getFile(document.id);
      if (!blob) throw new Error('missing');
      if (document.format === 'image') {
        if (!live) return;
        address = URL.createObjectURL(blob);
        setUrl(address);
      } else {
        const { openPdf, renderPage } = await import('../import/pdf');
        const pdf = await openPdf(await blob.arrayBuffer());
        close = () => pdf.loadingTask.destroy();
        if (!live) return void close();
        const width = Math.min(1600, (holder.current?.clientWidth ?? 800) * Math.max(1.5, window.devicePixelRatio));
        await renderPage(await pdf.getPage(page), canvas.current!, width);
      }
      if (live) setState('ready');
    })().catch(() => { if (live) setState('failed'); });
    return () => { live = false; close?.(); if (address) URL.revokeObjectURL(address); };
  }, [document.id, document.format, page]);
  const label = t('pictureAlt', { n: page });
  return (
    <div className="picture" ref={holder}>
      {state === 'loading' && <p className="muted" role="status">{t('loading')}</p>}
      {state === 'failed' ? <Notice tone="warn">{t('pictureFailed')}</Notice>
        : document.format === 'image' ? url && <img src={url} alt={label} onError={() => setState('failed')} />
        : <canvas ref={canvas} role="img" aria-label={label} />}
    </div>
  );
}
