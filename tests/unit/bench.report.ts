/** Prints totals for both test sets. Run with: npm run bench. Item details stay out of the output on purpose. */
import { test } from 'vitest';
import { METHODS, METRICS, runBench, type CorpusName } from '../../src/research/bench';
import { loadCorpus } from '../../src/research/corpora';

test('totals', async () => {
  for (const name of ['development', 'held-out'] as CorpusName[]) {
    const corpus = await loadCorpus(name);
    for (const method of METHODS) {
      const run = await runBench(corpus, name, method);
      const line = METRICS.map((metric) => `${metric} ${run.scores[metric].hits}/${run.scores[metric].total}`).join('  ');
      const languages = Object.entries(run.byLanguage).map(([key, score]) => `${key} ${score.hits}/${score.total}`).join(' ');
      console.log(`${name} ${run.corpusVersion} ${run.corpusHash} ${method}\n  ${line}\n  faithful by language: ${languages}`);
    }
  }
});
