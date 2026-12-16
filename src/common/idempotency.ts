import { ConflictException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { BusinessMember, Prisma } from '../generated/prisma/client.js';

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export async function withIdempotency<T>(
  tx: Prisma.TransactionClient,
  member: BusinessMember,
  operation: string,
  key: string,
  request: unknown,
  run: () => Promise<T>,
): Promise<T> {
  const keyHash = digest(key);
  const requestHash = digest(canonical(request));
  const lock = `${member.businessId}:${member.id}:${operation}:${keyHash}`;

  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))::text`;

  const where = {
    businessId_memberId_operation_keyHash: {
      businessId: member.businessId,
      memberId: member.id,
      operation,
      keyHash,
    },
  };
  const existing = await tx.idempotencyCommand.findUnique({ where });
  if (existing) {
    if (existing.requestHash !== requestHash) throw new ConflictException();
    return existing.result as T;
  }

  const result = await run();
  const storedResult = JSON.parse(
    JSON.stringify(result),
  ) as Prisma.InputJsonValue;
  await tx.idempotencyCommand.create({
    data: {
      businessId: member.businessId,
      memberId: member.id,
      operation,
      keyHash,
      requestHash,
      result: storedResult,
    },
  });
  return result;
}
