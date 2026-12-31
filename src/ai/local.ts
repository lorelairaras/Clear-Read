import type { Segment } from '../domain/types';
import { buildMessages, checkReply, replyJsonSchema, type CheckedReply } from './contract';

/**
 * The only address the app may contact outside its own site. It is this computer.
 * The security policy in index.html blocks every other address, so document text cannot be sent
 * to an outside service even if this code had a mistake.
 */
export const LOCAL_MODEL_URL = 'http://localhost:11434';
const REPLY_LIMIT_MS = 180_000;

export type ModelErrorCode = 'unreachable' | 'refused' | 'timeout' | 'bad-reply' | 'cancelled';
export class ModelError extends Error {
  constructor(readonly code: ModelErrorCode) {
    super(code);
    this.name = 'ModelError';
  }
}

async function call(path: string, init: RequestInit, limit: number, signal?: AbortSignal): Promise<unknown> {
  const timer = AbortSignal.timeout(limit);
  let response: Response;
  try {
    response = await fetch(`${LOCAL_MODEL_URL}${path}`, { ...init, signal: signal ? AbortSignal.any([signal, timer]) : timer, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new ModelError('refused');
    return await response.json();
  } catch (error) {
    if (error instanceof ModelError) throw error;
    if (signal?.aborted) throw new ModelError('cancelled');
    if (timer.aborted) throw new ModelError('timeout');
    throw new ModelError(error instanceof SyntaxError ? 'bad-reply' : 'unreachable');
  }
}

export async function listModels(): Promise<string[]> {
  const reply = (await call('/api/tags', {}, 5000)) as { models?: { name?: unknown }[] };
  if (!Array.isArray(reply?.models)) throw new ModelError('bad-reply');
  return reply.models.map((model) => model.name).filter((name): name is string => typeof name === 'string');
}

export async function explainWithModel(model: string, segments: readonly Segment[], sourceLanguage: string, target: 'en' | 'fil', signal: AbortSignal): Promise<CheckedReply> {
  const body = JSON.stringify({ model, stream: false, format: replyJsonSchema, options: { temperature: 0 }, messages: buildMessages(segments, target) });
  const reply = (await call('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }, REPLY_LIMIT_MS, signal)) as { message?: { content?: unknown } };
  const content = reply?.message?.content;
  if (typeof content !== 'string') throw new ModelError('bad-reply');
  try {
    return checkReply(content, segments, sourceLanguage, target);
  } catch {
    throw new ModelError('bad-reply');
  }
}
