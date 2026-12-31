import type { Corpus, CorpusName } from './bench';

/** Test sets load only on the research page, so ordinary readers never download them. */
export async function loadCorpus(name: CorpusName): Promise<Corpus> {
  if (name === 'development') return (await import('../../benchmark/dev.json')).default as Corpus;
  const [base, fresh] = await Promise.all([import('../../benchmark/heldout.json'), import('../../benchmark/heldout-questions_v2.0.0.json')]);
  return { ...(base.default as Corpus), version: '2.0.0', questions: fresh.default.questions as Corpus['questions'] };
}
