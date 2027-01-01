import type { Corpus, CorpusName } from './bench';

type Question = Corpus['questions'][number];
/** Newer sets list each document once. Here every question gets its passages. */
interface NewSet { version: string; authoring: string; fidelity: Corpus['fidelity']; documents: { id: string; passages: string[] }[]; questions: (Omit<Question, 'passages'> & { document: string })[] }
const withPassages = (set: NewSet): Question[] => {
  const passages = new Map(set.documents.map((document) => [document.id, document.passages]));
  return set.questions.map(({ document, ...question }) => ({ ...question, passages: passages.get(document)! }));
};

/**
 * Test sets load only on the research page, so ordinary readers never download them.
 * A held-out set that has been scored several times moves to the development set.
 */
export async function loadCorpus(name: CorpusName): Promise<Corpus> {
  const older = (await import('../../benchmark/heldout.json')).default as Corpus;
  if (name === 'development') {
    const [base, questions, added] = await Promise.all([import('../../benchmark/dev_v1.0.1.json'), import('../../benchmark/heldout-questions_v2.0.0.json'), import('../../benchmark/dev_v2.0.0.json')]);
    const first = base.default as Corpus;
    const next = added.default as unknown as NewSet;
    return { ...first, version: '2.0.0', fidelity: [...first.fidelity, ...older.fidelity, ...next.fidelity], questions: [...first.questions, ...(questions.default.questions as Question[]), ...withPassages(next)] };
  }
  const sealed = (await import('../../benchmark/heldout_v3.0.0.json')).default as unknown as NewSet;
  return { version: sealed.version, authoring: sealed.authoring, fidelity: sealed.fidelity, details: older.details, questions: withPassages(sealed) };
}
