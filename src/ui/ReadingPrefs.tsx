import { useRef } from 'react';
import { COLOR_PAIRS, contrast, HARSH, isDark, READABLE, STRONG, strongerText } from '../domain/contrast';
import { Check, Choice, Field } from './components';
import { useT } from './i18n';
import { resetReading, setPrefs, usePrefs } from './prefs';

/** Changes apply straight away, so the reader can see each one before deciding. */
export function ReadingPrefs({ preview = true }: { preview?: boolean }) {
  const t = useT();
  const prefs = usePrefs();
  return (
    <div className="prefs">
      {preview && <p className="reading-text preview">{t('preview')}</p>}
      <Choice label={t('textSize')} value={prefs.size} onChange={(size) => setPrefs({ size })} options={(['s', 'm', 'l', 'xl'] as const).map((value) => ({ value, label: t(`size_${value}`), show: <span className={`letter ${value}`}>A</span> }))} />
      <Choice label={t('spacing')} value={prefs.spacing} onChange={(spacing) => setPrefs({ spacing })} options={(['s', 'm', 'l'] as const).map((value) => ({ value, label: t(`space_${value}`) }))} />
      <Choice label={t('width')} value={prefs.width} onChange={(width) => setPrefs({ width })} options={(['s', 'm', 'l'] as const).map((value) => ({ value, label: t(`width_${value}`) }))} />
      <Choice label={t('typeface')} value={prefs.face} onChange={(face) => setPrefs({ face })} options={(['serif', 'clear'] as const).map((value) => ({ value, label: t(`face_${value}`) }))} />
      <Choice label={t('theme')} value={prefs.theme} onChange={(theme) => setPrefs({ theme })} options={(['system', 'light', 'dark', 'contrast', 'own'] as const).map((value) => ({ value, label: t(`theme_${value}`) }))} />
      {prefs.theme === 'own' && <OwnColors />}
      <Check><input type="checkbox" checked={prefs.showChanges} onChange={(event) => setPrefs({ showChanges: event.target.checked })} /><span>{t('showChanges')}<small>{t('showChangesHelp')}</small></span></Check>
      <Check><input type="checkbox" checked={prefs.showHints} onChange={(event) => setPrefs({ showHints: event.target.checked })} /><span>{t('showHints')}<small>{t('showHintsHelp')}</small></span></Check>
      <Field label={t('appLanguage')}>
        <select value={prefs.language} onChange={(event) => setPrefs({ language: event.target.value as 'en' | 'fil' })}><option value="en" lang="en">English</option><option value="fil" lang="fil">Filipino</option></select>
        <small>{t('appLanguageHelp')}</small>
      </Field>
      <button type="button" className="link" onClick={resetReading}>{t('resetReading')}</button>
    </div>
  );
}

function OwnColors() {
  const t = useT();
  const { ownText, ownPaper } = usePrefs();
  const textColor = useRef<HTMLInputElement>(null);
  const ratio = contrast(ownText, ownPaper);
  const better = ratio < STRONG ? strongerText(ownText, ownPaper) : null;
  // Rounded down, so that 6.96 is never shown as 7.
  const n = (Math.floor(ratio * 10) / 10).toFixed(1);
  return (
    <div className="own-colors">
      <p>{t('ownPairs')}</p>
      <ul className="choices">
        {COLOR_PAIRS.map(({ name, paper, text }) => (
          <li key={name}><button type="button" aria-pressed={ownPaper === paper && ownText === text} style={{ background: paper, color: text }} onClick={() => setPrefs({ ownPaper: paper, ownText: text })}>{t(`pair_${name}`)}</button></li>
        ))}
      </ul>
      <div className="pickers">
        <Field label={t('ownText')}><input ref={textColor} type="color" value={ownText} onChange={(event) => setPrefs({ ownText: event.target.value })} /></Field>
        <Field label={t('ownPaper')}><input type="color" value={ownPaper} onChange={(event) => setPrefs({ ownPaper: event.target.value })} /></Field>
      </div>
      <p role="status">
        {ratio >= STRONG ? t('ownStrong', { n }) : ratio >= READABLE ? t('ownFair', { n }) : t(isDark(ownPaper) ? 'ownCloseWhite' : 'ownCloseBlack', { n })}
        {ratio > HARSH && <> {t('ownHarsh')}</>}
        {ratio < STRONG && !better && <> {t('ownBetween')}</>}
      </p>
      {better && <button type="button" onClick={() => { setPrefs({ ownText: better }); textColor.current?.focus(); }}>{t('ownFix')}</button>}
    </div>
  );
}
