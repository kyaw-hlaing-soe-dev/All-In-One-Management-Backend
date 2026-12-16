import { describe, expect, it, vi } from 'vitest';
import type { BusinessMember, Prisma } from '../generated/prisma/client.js';
import { withIdempotency } from './idempotency.js';

function fixture() {
  const rows: Record<string, unknown>[] = [];
  const createCommand = vi.fn(
    async ({ data }: { data: Record<string, unknown> }) => {
      rows.push(data);
      return data;
    },
  );
  const tx = {
    $queryRaw: vi.fn(),
    idempotencyCommand: {
      findUnique: vi.fn(async () => rows[0] ?? null),
      create: createCommand,
    },
  } as unknown as Prisma.TransactionClient;
  const member = {
    id: 'member-id',
    businessId: 'business-id',
  } as BusinessMember;
  return { tx, member, createCommand };
}

describe('withIdempotency', () => {
  it('replays a saved result for the same key and payload', async () => {
    const { tx, member, createCommand } = fixture();
    const run = vi.fn(async () => ({ id: 'saved-result' }));

    await expect(
      withIdempotency(
        tx,
        member,
        'inventory.adjust',
        'key-1',
        { delta: 3 },
        run,
      ),
    ).resolves.toEqual({ id: 'saved-result' });
    await expect(
      withIdempotency(
        tx,
        member,
        'inventory.adjust',
        'key-1',
        { delta: 3 },
        run,
      ),
    ).resolves.toEqual({ id: 'saved-result' });

    expect(run).toHaveBeenCalledTimes(1);
    expect(createCommand).toHaveBeenCalledTimes(1);
  });

  it('rejects reusing a key with a different payload', async () => {
    const { tx, member } = fixture();
    const run = vi.fn(async () => ({ id: 'saved-result' }));
    await withIdempotency(
      tx,
      member,
      'inventory.adjust',
      'key-1',
      { delta: 3 },
      run,
    );

    await expect(
      withIdempotency(
        tx,
        member,
        'inventory.adjust',
        'key-1',
        { delta: 4 },
        run,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(run).toHaveBeenCalledTimes(1);
  });
});
