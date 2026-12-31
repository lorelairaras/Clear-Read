import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { says } from '../../src/research/bench';
import { checkZip } from '../../src/import/validate';

/** One zip entry whose written size can be a lie. */
function zip(content: Buffer, claimed: number): Uint8Array<ArrayBuffer> {
  const packed = deflateRawSync(content);
  const local = Buffer.alloc(31);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(claimed, 22); local.writeUInt16LE(1, 26); local.write('a', 30);
  const central = Buffer.alloc(47);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(claimed, 24); central.writeUInt16LE(1, 28); central.write('a', 46);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(local.length + packed.length, 16);
  return new Uint8Array(Buffer.concat([local, packed, central, end]));
}

describe('zip size check', () => {
  it('counts what really comes out, not what the file claims', async () => {
    await expect(checkZip(zip(Buffer.alloc(3_000_000), 1000), 1_000_000)).rejects.toMatchObject({ code: 'unpacks-too-large' });
    await expect(checkZip(zip(Buffer.from('hello'), 5), 1_000_000)).resolves.toBeUndefined();
  });
});

describe('scoring', () => {
  it('does not accept a longer number', () => {
    expect(says('the fee is php 2500.', 'PHP 250')).toBe(false);
    expect(says('the fee is php 250.50.', 'PHP 250')).toBe(false);
    expect(says('the fee is php 250.', 'PHP 250')).toBe(true);
    expect(says('the fee is php 250.00.', 'PHP 250')).toBe(true);
  });
});
