import { plainSentence } from '../domain/plain';
import { segmentPages } from '../domain/segment';
import type { DocumentRecord, MarkRecord, VersionRecord } from '../domain/types';
import { getVersion, listMarks } from '../storage/repository';
import { saveFile } from './hooks';
import type { Translate } from './i18n';

/** Original text, simpler wording where it differs, and the reader's notes, in one Markdown file. */
export function buildExport(document: DocumentRecord, version: VersionRecord, marks: readonly MarkRecord[], t: Translate): string {
  const label = t(document.hasRealPages ? 'page' : 'part');
  const segments = segmentPages(version.pages);
  const lines = [`# ${document.title}`, '', `${document.fileName} · ${t('versionN', { n: version.version })} · ClearRead ${__APP_VERSION__}`, '', `> ${t('simplifiedNote')}`];
  for (const page of version.pages) {
    lines.push('', `## ${label} ${page.number}`, '');
    if (page.status === 'unread') lines.push(`[${t('unreadPage')}]`, '');
    if (page.status === 'uncertain') lines.push(`[${t('uncertainPage')}]`, '');
    lines.push(page.text);
    const changed = segments.filter((segment) => segment.page === page.number).map((segment) => ({ segment, plain: plainSentence(segment, document.language) })).filter(({ plain }) => plain.status === 'reworded');
    if (changed.length) {
      lines.push('', `### ${t('simplified')}`, '');
      for (const { segment, plain } of changed) lines.push(`- ${t('original')}: ${segment.text}`, `  ${t('simplified')}: ${plain.lines.join(' ')}`);
    }
  }
  if (marks.length) {
    lines.push('', `## ${t('saved')}`, '');
    for (const mark of marks) lines.push(`- ${t(`m_${mark.kind}`)} · ${label} ${mark.page} · ${t('versionN', { n: mark.version })}: “${mark.quote}”${mark.note ? `\n  ${mark.note.replace(/\n/g, '\n  ')}` : ''}`);
  }
  return `${lines.join('\n')}\n`;
}

export async function exportDocument(document: DocumentRecord, t: Translate) {
  const [version, marks] = await Promise.all([getVersion(document.id, document.currentVersion), listMarks(document.id)]);
  if (version) saveFile(`${document.title}.md`, buildExport(document, version, marks, t), 'text/markdown');
}
