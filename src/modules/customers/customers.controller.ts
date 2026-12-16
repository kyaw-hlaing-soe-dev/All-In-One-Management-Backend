import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Headers,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { withIdempotency } from '../../common/idempotency.js';
import { parse } from '../../common/pipes/parse.js';
import { SessionAuthGuard, type SessionRequest } from '../auth/index.js';
import { ShopService } from '../memberships/index.js';

const name = z.string().trim().min(1).max(180);
const phone = z.string().trim().min(5).max(30);
const key = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/);
const query = z.object({
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

function csvCell(value: string | null) {
  const safe = value ?? '';
  const formulaSafe = /^[=+\-@]/.test(safe.trimStart()) ? `'${safe}` : safe;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}

@Controller('api/v1/businesses/:businessId/customers')
@UseGuards(SessionAuthGuard)
export class CustomersController {
  constructor(@Inject(ShopService) private shop: ShopService) {}

  @Get()
  list(
    @Param('businessId') id: string,
    @Req() req: SessionRequest,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const filter = parse(query, { q, page, pageSize });
    const where = {
      businessId: id,
      ...(filter.q
        ? {
            OR: [
              { name: { contains: filter.q, mode: 'insensitive' as const } },
              { phone: { contains: filter.q, mode: 'insensitive' as const } },
              { address: { contains: filter.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    return this.shop.run(req, id, 'manage', async (tx) => {
      const [items, total] = await Promise.all([
        tx.customer.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (filter.page - 1) * filter.pageSize,
          take: filter.pageSize,
        }),
        tx.customer.count({ where }),
      ]);
      return { items, page: filter.page, pageSize: filter.pageSize, total };
    });
  }

  @Get('export.csv')
  async exportCsv(
    @Param('businessId') id: string,
    @Req() req: SessionRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.shop.run(req, id, 'manage', (tx) =>
      tx.customer.findMany({
        where: { businessId: id },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          name: true,
          phone: true,
          address: true,
          createdAt: true,
        },
      }),
    );
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader(
      'Content-Disposition',
      'attachment; filename="customers.csv"',
    );
    const rows = [
      ['id', 'name', 'phone', 'address', 'createdAt'],
      ...result.data.map((customer) => [
        customer.id,
        customer.name,
        customer.phone,
        customer.address,
        customer.createdAt.toISOString(),
      ]),
    ];
    return (
      '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
    );
  }

  @Get(':customerId')
  get(
    @Param('businessId') id: string,
    @Param('customerId') rawCustomerId: string,
    @Req() req: SessionRequest,
  ) {
    const customerId = parse(z.uuid(), rawCustomerId);
    return this.shop.run(req, id, 'manage', async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { businessId: id, id: customerId },
      });
      if (!customer) throw new NotFoundException();
      return customer;
    });
  }

  @Post()
  create(
    @Param('businessId') businessId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const input = parse(
      z.strictObject({
        name,
        phone: phone.optional(),
        address: z.string().trim().max(500).optional(),
      }),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, businessId, 'manage', async (tx, member) => {
      const result = await withIdempotency(
        tx,
        member,
        'customer.create',
        commandKey,
        input,
        async () => {
          if (input.phone) {
            const existing = await tx.customer.findFirst({
              where: { businessId, phone: input.phone },
              select: { id: true },
            });
            if (existing)
              throw new ConflictException('Customer phone already exists');
          }
          const customer = await tx.customer.create({
            data: {
              businessId,
              name: input.name,
              phone: input.phone,
              address: input.address,
            },
            select: { id: true },
          });
          return { id: customer.id };
        },
      );
      const customer = await tx.customer.findFirst({
        where: { businessId, id: result.id },
      });
      if (!customer) throw new NotFoundException();
      return customer;
    });
  }

  @Patch(':customerId')
  update(
    @Param('businessId') businessId: string,
    @Param('customerId') rawCustomerId: string,
    @Req() req: SessionRequest,
    @Headers('idempotency-key') rawKey: string,
    @Body() body: unknown,
  ) {
    const customerId = parse(z.uuid(), rawCustomerId);
    const input = parse(
      z
        .strictObject({
          name: name.optional(),
          phone: phone.nullable().optional(),
          address: z.string().trim().max(500).nullable().optional(),
        })
        .refine((value) => Object.keys(value).length > 0),
      body,
    );
    const commandKey = parse(key, rawKey);
    return this.shop.run(req, businessId, 'manage', async (tx, member) => {
      const result = await withIdempotency(
        tx,
        member,
        'customer.update',
        commandKey,
        { customerId, ...input },
        async () => {
          const existing = await tx.customer.findFirst({
            where: { businessId, id: customerId },
            select: { id: true },
          });
          if (!existing) throw new NotFoundException();
          if (input.phone) {
            const duplicate = await tx.customer.findFirst({
              where: {
                businessId,
                phone: input.phone,
                id: { not: customerId },
              },
              select: { id: true },
            });
            if (duplicate)
              throw new ConflictException('Customer phone already exists');
          }
          await tx.customer.update({
            where: { businessId_id: { businessId, id: customerId } },
            data: input,
            select: { id: true },
          });
          return { id: customerId };
        },
      );
      const customer = await tx.customer.findFirst({
        where: { businessId, id: result.id },
      });
      if (!customer) throw new NotFoundException();
      return customer;
    });
  }

  @Delete(':customerId')
  remove(
    @Param('businessId') businessId: string,
    @Param('customerId') rawCustomerId: string,
    @Req() req: SessionRequest,
  ) {
    const customerId = parse(z.uuid(), rawCustomerId);
    return this.shop.run(req, businessId, 'manage', async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { businessId, id: customerId },
        select: { id: true, _count: { select: { orders: true } } },
      });
      if (!customer) throw new NotFoundException();
      if (customer._count.orders)
        throw new ConflictException('Customer has order history');
      await tx.customer.delete({
        where: { businessId_id: { businessId, id: customerId } },
      });
      return { id: customerId };
    });
  }
}
