import type { DocumentFormat } from '../domain/types';

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_PASTE_CHARS = 1_000_000;
const MAX_UNPACKED_BYTES = 200 * 1024 * 1024;
export const ACCEPT = '.pdf,.docx,.txt,.md,.markdown,.png,.jpg,.jpeg,.webp,.bmp';

export type ImportErrorCode =
  | 'empty' | 'too-large' | 'unsupported' | 'mismatch' | 'corrupt' | 'password' | 'unpacks-too-large'
  | 'no-text' | 'storage-full' | 'interrupted' | 'ocr-failed' | 'unexpected';

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code);
    this.name = 'ImportError';
  }
}

const starts = (bytes: Uint8Array, signature: number[], at = 0) => signature.every((value, index) => bytes[at + index] === value);

/** Reads what the file really is from its first bytes. The name alone is not trusted. */
export function detectFormat(name: string, bytes: Uint8Array): { format: DocumentFormat; mimeType: string } {
  if (!bytes.length) throw new ImportError('empty');
  const extension = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  let found: { format: DocumentFormat; mimeType: string } | null = null;
  if (head.includes('%PDF-')) found = { format: 'pdf', mimeType: 'application/pdf' };
  else if (starts(bytes, [0x89, 0x50, 0x4e, 0x47])) found = { format: 'image', mimeType: 'image/png' };
  else if (starts(bytes, [0xff, 0xd8, 0xff])) found = { format: 'image', mimeType: 'image/jpeg' };
  else if (starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8)) found = { format: 'image', mimeType: 'image/webp' };
  else if (starts(bytes, [0x42, 0x4d]) && extension === 'bmp') found = { format: 'image', mimeType: 'image/bmp' };
  else if (starts(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    if (extension !== 'docx') throw new ImportError('unsupported');
    found = { format: 'docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
  } else if (starts(bytes, [0xd0, 0xcf, 0x11, 0xe0])) {
    // Old Office files, and Word files locked with a password, both start this way.
    throw new ImportError(extension === 'docx' ? 'password' : 'unsupported');
  }
  if (found) return found;
  if (['txt', 'text', 'md', 'markdown'].includes(extension)) {
    const utf16 = starts(bytes, [0xff, 0xfe]) || starts(bytes, [0xfe, 0xff]);
    if (!utf16 && bytes.subarray(0, 8192).includes(0)) throw new ImportError('mismatch');
    return extension.startsWith('m') ? { format: 'markdown', mimeType: 'text/markdown' } : { format: 'text', mimeType: 'text/plain' };
  }
  throw new ImportError(ACCEPT.includes(`.${extension}`) && extension ? 'mismatch' : 'unsupported');
}

/**
 * Refuses zip files built to fill memory. The sizes written in a zip can lie, so each part is
 * unpacked as a stream and counted, and nothing is kept.
 */
export async function checkZip(bytes: Uint8Array<ArrayBuffer>, limit = MAX_UNPACKED_BYTES): Promise<void> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 65_557); at -= 1) {
    if (view.getUint32(at, true) === 0x06054b50) { end = at; break; }
  }
  if (end < 0) throw new ImportError('corrupt');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) throw new ImportError('corrupt');
    if (total + view.getUint32(at + 24, true) > limit) throw new ImportError('unpacks-too-large');
    const local = view.getUint32(at + 42, true);
    if (local + 30 > bytes.length || view.getUint32(local, true) !== 0x04034b50) throw new ImportError('corrupt');
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const packed = bytes.subarray(start, start + view.getUint32(at + 20, true));
    if (view.getUint16(at + 10, true) === 0) total += packed.length;
    else {
      const reader = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      try {
        for (let part = await reader.read(); !part.done; part = await reader.read()) {
          total += part.value.length;
          if (total > limit) break;
        }
      } catch {
        throw new ImportError('corrupt');
      } finally {
        void reader.cancel().catch(() => undefined);
      }
    }
    if (total > limit) throw new ImportError('unpacks-too-large');
    at += 46 + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
}

export function decodeText(bytes: Uint8Array): { text: string; guessed: boolean } {
  if (starts(bytes, [0xff, 0xfe])) return { text: new TextDecoder('utf-16le').decode(bytes), guessed: false };
  if (starts(bytes, [0xfe, 0xff])) return { text: new TextDecoder('utf-16be').decode(bytes), guessed: false };
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), guessed: false };
  } catch {
    return { text: new TextDecoder('windows-1252').decode(bytes), guessed: true };
  }
}

export async function hashBytes(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
}
