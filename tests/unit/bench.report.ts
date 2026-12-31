/** Prints totals for both test sets. Run with: npm run bench. Item details stay out of the output on purpose. */
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'vitest';
import { METHODS, METRICS, runBench, type Corpus, type CorpusName } from '../../src/research/bench';

test('totals', async () => {
  for (const [name, file] of [['development', 'dev'], ['held-out', 'heldout']] as [CorpusName, string][]) {
    const path = `benchmark/${file}.json`;
    if (!existsSync(path)) continue;
    const corpus = JSON.parse(readFileSync(path, 'utf8')) as Corpus;
    for (const method of METHODS) {
      const run = await runBench(corpus, name, method);
      const line = METRICS.map((metric) => `${metric} ${run.scores[metric].hits}/${run.scores[metric].total}`).join('  ');
      const languages = Object.entries(run.byLanguage).map(([key, score]) => `${key} ${score.hits}/${score.total}`).join(' ');
      console.log(`${name} ${run.corpusHash} ${method}\n  ${line}\n  faithful by language: ${languages}`);
    }
  }
});
