import { useRef, useState } from 'react';
import { listModels, ModelError, type ModelErrorCode } from '../ai/local';
import { makeBackup, restoreBackup } from '../storage/backup';
import { setDraft } from './draft';
import { deleteEverything, listDocuments, listReports } from '../storage/repository';
import { cancelProcessing } from '../import/pipeline';
import { isWorking } from '../domain/state';
import { Await, Confirm, Notice, useAnnounce } from './components';
import { saveFile, usePageTitle, useStored } from './hooks';
import { useT, type Key } from './i18n';
import { setPrefs, usePrefs } from './prefs';
import { ReadingPrefs } from './ReadingPrefs';

const today = () => new Date().toLocaleDateString('en-CA');
const megabytes = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

export function Settings() {
  const t = useT();
  usePageTitle(t('settings'));
  return (
    <div className="settings">
      <h1>{t('settings')}</h1>
      <section><h2>{t('settingsReading')}</h2><ReadingPrefs /></section>
      <Data />
      <LocalModel />
    </div>
  );
}

function Data() {
  const t = useT();
  const announce = useAnnounce();
  const input = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const stored = useStored(async () => ({ reports: await listReports(), used: (await navigator.storage?.estimate?.())?.usage ?? 0 }), 'data');
  const work = async (action: () => Promise<string | null>, failed: Key = 'be_other') => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ text, bad: false });
    } catch (error) {
      const key = `be_${(error as Error).message}`;
      setMessage({ text: t((['be_backup-unreadable', 'be_backup-invalid', 'be_backup-incomplete'].includes(key) ? key : failed) as Key), bad: true });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section>
      <h2>{t('settingsData')}</h2>
      <p>{t('dataWhere')}</p>
      <Await value={stored}>{({ reports, used }) => (
        <>
          <p className="muted">{t('storageUsed', { used: megabytes(used) })}</p>
          <div className="actions">
            <button type="button" disabled={busy} onClick={() => void work(async () => { saveFile(`clearread-backup-${today()}.json`, JSON.stringify(await makeBackup()), 'application/json'); return null; }, 'backupFailed')}>{t('backup')}</button>
            <button type="button" disabled={busy} onClick={() => input.current?.click()}>{t('restore')}</button>
            <input ref={input} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label={t('restore')} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void work(async () => { const { added, skipped } = await restoreBackup(await file.text()); return t('restored', { added, skipped }); }); }} />
          </div>
          <p className="muted">{t('backupHelp')}</p>
          <p>{t('reportsSaved', { n: reports.length })}</p>
          {reports.length > 0 && <button type="button" onClick={() => saveFile(`clearread-reports-${today()}.json`, JSON.stringify(reports, null, 2), 'application/json')}>{t('saveReports')}</button>}
        </>
      )}</Await>
      <div role="status">{message && !message.bad && <p className="right">{message.text}</p>}</div>
      <div role="alert">{message?.bad && <Notice tone="warn">{message.text}</Notice>}</div>
      <button type="button" className="danger-text" onClick={() => setConfirming(true)}>{t('deleteAll')}</button>
      {confirming && <Confirm title={t('deleteAllTitle')} body={t('deleteAllBody')} action={t('deleteAll')} onClose={() => setConfirming(false)}
        onConfirm={() => { setConfirming(false); setDraft(''); void work(async () => { for (const document of await listDocuments()) if (isWorking(document.state)) await cancelProcessing(document.id); await deleteEverything(); announce(t('deletedAll')); return null; }, 'deleteFailed'); }} />}
    </section>
  );
}

function LocalModel() {
  const t = useT();
  const prefs = usePrefs();
  const [models, setModels] = useState<string[] | null>(null);
  const [error, setError] = useState<ModelErrorCode | null>(null);
  const find = async () => {
    setError(null);
    try {
      const names = await listModels();
      setModels(names);
      // The reader chooses. Nothing is picked for them.
      if (!names.includes(prefs.model)) setPrefs({ model: '' });
    } catch (failure) {
      setModels(null);
      setError(failure instanceof ModelError ? failure.code : 'unreachable');
    }
  };
  return (
    <section>
      <h2>{t('settingsModel')}</h2>
      <p>{t('modelSetup')}</p>
      <label className="check"><input type="checkbox" checked={prefs.modelOn} onChange={(event) => setPrefs({ modelOn: event.target.checked })} /><span>{t('modelEnable')}</span></label>
      {prefs.modelOn && (
        <>
          <button type="button" onClick={() => void find()}>{t('modelFind')}</button>
          <div role="alert">{error && <Notice tone="warn">{t(`me_${error}`)}</Notice>}</div>
          <div role="status">{models && !models.length && <p>{t('modelNone')}</p>}{!models && prefs.model && <p>{t('modelChosen', { model: prefs.model })}</p>}</div>
          {models && models.length > 0 && <label className="field short"><span>{t('modelChoose')}</span><select value={prefs.model} onChange={(event) => setPrefs({ model: event.target.value })}><option value="">{t('modelPick')}</option>{models.map((name) => <option key={name}>{name}</option>)}</select></label>}
        </>
      )}
    </section>
  );
}
