import { useState } from 'react';
import { comparable, METHODS, METRICS, runBench, SHARED_METRICS, type CorpusName, type Method, type Metric, type RunRecord, type Score } from '../research/bench';
import { loadCorpus } from '../research/corpora';
import { deleteRun, listRuns, saveRun } from '../storage/repository';
import { Await, Notice } from './components';
import { saveFile, usePageTitle, useStored } from './hooks';

/** For researchers, in English only, and kept away from the reading screens on purpose. */
const METHOD_LABEL: Record<Method, string> = { checked: 'Rules with meaning checks (what readers see)', unchecked: 'Rules without meaning checks', original: 'Original text, no change' };
const CORPUS_LABEL: Record<CorpusName, string> = { development: 'Development set', 'held-out': 'Held-out set' };
const METRIC_LABEL: Record<Metric, [string, string]> = {
  factsKept: ['Listed facts still present', 'facts'], itemsFaithful: ['Items with every fact present and no wrong claim', 'items'], sentencesReworded: ['Sentences given simpler wording', 'sentences'],
  detailsFound: ['Expected key details found', 'details'], detailsWronglyAdded: ['Key details wrongly added (lower is better)', 'kinds checked'],
  answerFirst: ['Right passage shown first', 'answerable questions'], answerInThree: ['Right passage in the first three', 'answerable questions'], didNotClaimAnswer: ['Unanswerable questions not presented as answered', 'unanswerable questions'],
};
const percent = ({ hits, total }: Score) => (total ? `${hits === total ? 100 : Math.min(99, Math.round((hits / total) * 100))}%` : 'no data');
/** 95% Wilson interval. The items are not a random sample, so it shows spread, not certainty. */
export function interval({ hits, total }: Score): string {
  if (!total) return '';
  const z = 1.96;
  const p = hits / total;
  const middle = p + (z * z) / (2 * total);
  const spread = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
  const scale = 1 + (z * z) / total;
  return `${Math.round(Math.max(0, (middle - spread) / scale) * 100)}–${Math.round(Math.min(1, (middle + spread) / scale) * 100)}%`;
}
const runName = (run: RunRecord) => `${METHOD_LABEL[run.method].split(' (')[0]}, ${CORPUS_LABEL[run.corpus]} ${run.corpusVersion}, ${new Date(run.createdAt).toLocaleString()}`;

export function Research() {
  usePageTitle('Test results');
  const runs = useStored(listRuns, 'runs');
  const [corpus, setCorpus] = useState<CorpusName>('held-out');
  const [method, setMethod] = useState<Method>('checked');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await saveRun(await runBench(await loadCorpus(corpus), corpus, method));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="research" lang="en">
      <h1>Test results</h1>
      <p className="lead">Runs the reading engine on made-up test sentences, in this browser.</p>
      <Notice title="What these scores can and cannot show">
        Every test item was written by AI for this project. No person or native Filipino speaker has reviewed them, and no readers took part. The scores check the software. They do not show that people understand documents better.
      </Notice>
      <section>
        <h2>New run</h2>
        <div className="filters">
          <label className="field"><span>Test set</span><select value={corpus} onChange={(event) => setCorpus(event.target.value as CorpusName)}>{(['held-out', 'development'] as const).map((name) => <option key={name} value={name}>{CORPUS_LABEL[name]}</option>)}</select></label>
          <label className="field grow"><span>Method</span><select value={method} onChange={(event) => setMethod(event.target.value as Method)}>{METHODS.map((name) => <option key={name} value={name}>{METHOD_LABEL[name]}</option>)}</select></label>
          <button type="button" className="primary" disabled={busy} onClick={() => void run()}>Run the test</button>
        </div>
        <p className="muted">{corpus === 'development' ? 'The rules were tuned on this set, so its scores are expected to be high.' : 'Written separately from the engine. It was scored several times while the engine was being repaired, so it is no longer a fully independent check.'}</p>
        <div role="alert">{failed && <Notice tone="warn">The test could not run. Nothing was saved.</Notice>}</div>
      </section>
      <Await value={runs}>{(list) => <Compare runs={list} />}</Await>
    </div>
  );
}

function Compare({ runs }: { runs: RunRecord[] }) {
  const [baseId, setBase] = useState('');
  const [nextId, setNext] = useState('');
  const base = runs.find((run) => run.id === baseId);
  const next = runs.find((run) => run.id === nextId);
  const status = base && next ? comparable(base, next) : null;
  const reason = { 'same-run': 'You chose the same run twice.', corpus: 'These runs used different test sets, so their scores cannot be compared.', scoring: 'These runs were counted in different ways, so their scores cannot be compared.', yes: '' };
  return (
    <>
      <section>
        <h2>Compare two runs</h2>
        {runs.length < 2 ? <div className="empty"><p><strong>No runs to compare yet</strong></p><p>Run the test at least twice, with a different method each time.</p></div> : (
          <>
            <div className="filters">
              <label className="field grow"><span>Baseline run</span><select value={base ? baseId : ''} onChange={(event) => setBase(event.target.value)}><option value="">Choose a run</option>{runs.map((run) => <option key={run.id} value={run.id}>{runName(run)}</option>)}</select></label>
              <label className="field grow"><span>Candidate run</span><select value={next ? nextId : ''} onChange={(event) => setNext(event.target.value)}><option value="">Choose a run</option>{runs.map((run) => <option key={run.id} value={run.id}>{runName(run)}</option>)}</select></label>
            </div>
            <div role="status">{status && status !== 'yes' && <Notice tone="warn">{reason[status]}</Notice>}</div>
            {status === 'yes' && <><Scores runs={[base!, next!]} /><p className="muted">Key details and question search work the same way for every method, so they are listed under each saved run and not compared here. The original text always scores 100% for faithfulness, because nothing in it changes.</p></>}
          </>
        )}
      </section>
      {runs.length > 0 && <section><h2>Saved runs</h2>{runs.map((run) => (
        <details key={run.id}><summary>{runName(run)}</summary>
          <Scores runs={[run]} />
          <p className="muted">Test set check code {run.corpusHash}. Scoring {run.scoring}. Wording rules {run.wordingVersion}. Items kept faithful by language: {Object.entries(run.byLanguage).map(([language, score]) => `${language} ${score.hits} of ${score.total}`).join(', ')}.</p>
          <h3>Failures ({run.findings.length})</h3>
          {run.findings.length === 0 ? <p>None on this set.</p> : <ul className="passages">{run.findings.map((finding) => <li key={finding.itemId}><p><strong>{finding.itemId}</strong> ({finding.lang}, {finding.category})</p><p>Input: {finding.source}</p><p>Result: {finding.output}</p><p className="unsure">{finding.problem}</p></li>)}</ul>}
          <div className="actions"><button type="button" onClick={() => saveFile(`clearread-run-${run.id.slice(0, 8)}.json`, JSON.stringify(run, null, 2), 'application/json')}>Save this run</button><button type="button" onClick={() => void deleteRun(run.id)}>Delete this run</button></div>
        </details>
      ))}</section>}
    </>
  );
}

function Scores({ runs }: { runs: RunRecord[] }) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className="table-scroll" tabIndex={0} role="group" aria-label="Scores">
      <table>
        <thead><tr><th scope="col">Measure</th>{runs.map((run, index) => <th scope="col" key={run.id}>{runs.length === 1 ? 'Score' : index ? 'Candidate' : 'Baseline'}</th>)}{runs.length === 2 && <th scope="col">Change</th>}</tr></thead>
        <tbody>{METRICS.filter((metric) => runs.length === 1 || !SHARED_METRICS.includes(metric)).map((metric) => {
          const change = runs.length === 2 ? runs[1]!.scores[metric].hits - runs[0]!.scores[metric].hits : 0;
          return <tr key={metric}><th scope="row">{METRIC_LABEL[metric][0]}</th>{runs.map((run) => { const score = run.scores[metric]; return <td key={run.id}>{score.hits} of {score.total} {METRIC_LABEL[metric][1]} ({percent(score)}; 95% interval {interval(score)})</td>; })}{runs.length === 2 && <td>{change === 0 ? 'No change' : `${change > 0 ? '+' : '−'}${Math.abs(change)}`}</td>}</tr>;
        })}</tbody>
      </table>
    </div>
  );
}
