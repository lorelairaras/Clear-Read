import { Choice } from './components';
import { useT } from './i18n';
import { resetReading, setPrefs, usePrefs } from './prefs';

/** Changes apply straight away, so the reader can see each one before deciding. */
export function ReadingPrefs({ preview = true }: { preview?: boolean }) {
  const t = useT();
  const prefs = usePrefs();
  return (
    <div className="prefs">
      <Choice label={t('textSize')} value={prefs.size} onChange={(size) => setPrefs({ size })} options={(['s', 'm', 'l', 'xl'] as const).map((value) => ({ value, label: t(`size_${value}`), show: <span className={`letter ${value}`}>A</span> }))} />
      <Choice label={t('spacing')} value={prefs.spacing} onChange={(spacing) => setPrefs({ spacing })} options={(['s', 'm', 'l'] as const).map((value) => ({ value, label: t(`space_${value}`) }))} />
      <Choice label={t('width')} value={prefs.width} onChange={(width) => setPrefs({ width })} options={(['s', 'm', 'l'] as const).map((value) => ({ value, label: t(`width_${value}`) }))} />
      <Choice label={t('typeface')} value={prefs.face} onChange={(face) => setPrefs({ face })} options={(['serif', 'clear'] as const).map((value) => ({ value, label: t(`face_${value}`) }))} />
      <Choice label={t('theme')} value={prefs.theme} onChange={(theme) => setPrefs({ theme })} options={(['system', 'light', 'dark', 'contrast'] as const).map((value) => ({ value, label: t(`theme_${value}`) }))} />
      <label className="check"><input type="checkbox" checked={prefs.showChanges} onChange={(event) => setPrefs({ showChanges: event.target.checked })} /><span>{t('showChanges')}<small>{t('showChangesHelp')}</small></span></label>
      <label className="check"><input type="checkbox" checked={prefs.showHints} onChange={(event) => setPrefs({ showHints: event.target.checked })} /><span>{t('showHints')}<small>{t('showHintsHelp')}</small></span></label>
      {preview && <p className="reading-text preview">{t('preview')}</p>}
      <label className="field"><span>{t('appLanguage')}</span>
        <select value={prefs.language} onChange={(event) => setPrefs({ language: event.target.value as 'en' | 'fil' })}><option value="en" lang="en">English</option><option value="fil" lang="fil">Filipino</option></select>
        <small>{t('appLanguageHelp')}</small>
      </label>
      <button type="button" className="link" onClick={resetReading}>{t('resetReading')}</button>
    </div>
  );
}
