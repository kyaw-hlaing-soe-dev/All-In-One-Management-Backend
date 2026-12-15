import { writeFileSync } from 'node:fs';

const text = { type: 'string' };
const count = { type: 'integer', minimum: 0 };
const money = { ...text, nullable: true, pattern: '^(0|[1-9][0-9]*)$' };
const uuid = { ...text, format: 'uuid' };
const period = { ...text, enum: ['today', 'week', 'month'], default: 'today' };
function object(properties: Record<string, unknown>, optional: string[] = []) {
  return {
    type: 'object',
    required: Object.keys(properties).filter((key) => !optional.includes(key)),
    properties,
  };
}
const dashboard = object({
  period,
  timezone: { ...text, enum: ['Asia/Yangon'] },
  currency: { ...text, enum: ['MMK'] },
  generatedAt: { ...text, format: 'date-time' },
  summary: object({
    sales: money,
    orders: count,
    customers: { ...count, nullable: true },
  }),
  tasks: {
    type: 'array',
    items: object({
      key: { ...text, enum: ['confirm', 'ship', 'payment'] },
      count,
    }),
  },
  stock: {
    type: 'array',
    maxItems: 5,
    items: object({ product: text, variant: text, remaining: count }, [
      'variant',
    ]),
  },
  orders: {
    type: 'array',
    maxItems: 5,
    items: object({
      id: text,
      customer: { ...text, nullable: true },
      amount: money,
      status: { ...text, enum: ['new', 'confirmed', 'packed', 'delivered'] },
    }),
  },
});
function json(description: string, schema: object) {
  return { description, content: { 'application/json': { schema } } };
}
const error = object({
  error: object({ code: text, message: text, requestId: uuid }),
});
const contract = {
  openapi: '3.0.3',
  info: { title: 'Ordexa', version: '0.1.0' },
  components: {
    securitySchemes: {
      session: { type: 'apiKey', in: 'cookie', name: 'ordexa_access' },
      bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: { ShopDashboard: dashboard },
  },
  paths: {
    '/': {
      get: {
        responses: {
          '200': {
            description: 'Starter greeting',
            content: { 'text/html': { schema: text } },
          },
        },
      },
    },
    '/api/v1/businesses/{businessId}/dashboard': {
      get: {
        operationId: 'getShopDashboard',
        description:
          'The period limits summary only. Staff receive null for sales, customer count, order customers and amounts. Whole MMK amounts are decimal strings.',
        security: [{ session: [] }, { bearer: [] }],
        parameters: [
          { in: 'path', name: 'businessId', required: true, schema: uuid },
          { in: 'query', name: 'period', schema: period },
        ],
        responses: {
          '200': json(
            'Current shop snapshot',
            object({
              data: { $ref: '#/components/schemas/ShopDashboard' },
              requestId: uuid,
            }),
          ),
          '400': json('Invalid query or business ID', error),
          '401': json('Missing or invalid session', error),
          '403': json('Shop access denied', error),
          '503': json('Dashboard unavailable', error),
        },
      },
    },
  },
};
writeFileSync(
  new URL('../contracts/openapi.json', import.meta.url),
  JSON.stringify(contract, null, 2) + '\n',
);
