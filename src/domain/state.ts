import type { DocumentState } from './types';

/** Every allowed move. Anything else is a bug or a late result, and is refused. */
const MOVES: Record<DocumentState, readonly DocumentState[]> = {
  queued: ['extracting', 'cancelled', 'failed'],
  extracting: ['ocr', 'ready', 'needs_review', 'failed', 'cancelled'],
  ocr: ['ready', 'needs_review', 'failed', 'cancelled'],
  ready: ['queued', 'needs_review'],
  needs_review: ['queued', 'ready'],
  failed: ['queued'],
  cancelled: ['queued'],
};

export const canMove = (from: DocumentState, to: DocumentState): boolean => MOVES[from].includes(to);

export const isWorking = (state: DocumentState): boolean =>
  state === 'queued' || state === 'extracting' || state === 'ocr';

export const isReadable = (state: DocumentState): boolean =>
  state === 'ready' || state === 'needs_review';
