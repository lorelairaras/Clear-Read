import { Bookmark } from 'lucide-react';
import { useState } from 'react';
import type { MarkKind, MarkRecord } from '../domain/types';
import { deleteMark, listDocuments, listMarks, saveMark } from '../storage/repository';
import { documentLang, NoteDialog } from './Blocks';
import { Await, Empty, Field, Page, useAnnounce } from './components';
import { usePageTitle, useStored } from './hooks';
import { useT } from './i18n';
import { href } from './router';

export function Saved() {
  const t = useT();
  usePageTitle(t('saved'));
  const announce = useAnnounce();
  const [kind, setKind] = useState<MarkKind | ''>('');
  const [editing, setEditing] = useState<MarkRecord | null>(null);
  const stored = useStored(async () => {
    const [marks, documents] = await Promise.all([listMarks(), listDocuments()]);
    return { marks, documents: new Map(documents.map((document) => [document.id, document])) };
  }, 'saved');
  return (
    <Page title={t('saved')} lead={t('savedLead')}>
      <Await value={stored}>{({ marks, documents }) => {
        if (!marks.length) return <Empty icon={<Bookmark aria-hidden />} title={<h2>{t('savedNone')}</h2>} action={<a className="button" href={href('documents')}>{t('documents')}</a>}><p>{t('savedNoneBody')}</p></Empty>;
        const shown = marks.filter((mark) => !kind || mark.kind === kind);
        return (
          <>
            <Field className="short" label={t('filterKind')}><select value={kind} onChange={(event) => setKind(event.target.value as MarkKind | '')}><option value="">{t('showAll')}</option>{(['bookmark', 'highlight', 'note'] as const).map((value) => <option key={value} value={value}>{t(`m_${value}`)}</option>)}</select></Field>
            <p className="muted" role="status">{shown.length ? '' : t('noResults')}</p>
            <ul className="marks">
              {shown.map((mark) => {
                const document = documents.get(mark.documentId);
                if (!document) return null;
                return (
                  <li key={mark.id}>
                    <p className="muted">{t(`m_${mark.kind}`)} · {document.title} · {t(document.hasRealPages ? 'page' : 'part')} {mark.page}{mark.version !== document.currentVersion && ` · ${t('fromVersion', { n: mark.version })}`}</p>
                    <blockquote lang={documentLang(document)}><a href={href('read', document.id, { page: mark.page, s: mark.segmentId, v: mark.version === document.currentVersion ? null : mark.version })}>{mark.quote}</a></blockquote>
                    {mark.note && <p className="note-text">{mark.note}</p>}
                    <div className="actions small">{mark.kind === 'note' && <button type="button" onClick={() => setEditing(mark)}>{t('editNote')}</button>}<button type="button" onClick={() => void deleteMark(mark.id).then(() => announce(t('markRemoved')))}>{t('deleteMark')}<span className="sr-only">: {mark.quote.slice(0, 50)}</span></button></div>
                  </li>
                );
              })}
            </ul>
          </>
        );
      }}</Await>
      {editing && <NoteDialog quote={editing.quote} initial={editing.note} onClose={() => setEditing(null)} onSave={async (note) => { await saveMark({ ...editing, note, updatedAt: new Date().toISOString() }); setEditing(null); announce(t('noteSaved')); }} />}
    </Page>
  );
}
