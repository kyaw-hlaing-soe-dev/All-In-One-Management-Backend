import { writeFileSync } from 'node:fs';

// The scaffold exposes only the Nest starter route.
const contract = {
  openapi: '3.0.3',
  info: { title: 'Shop Order Management', version: '0.0.1' },
  paths: {
    '/': {
      get: {
        responses: {
          '200': {
            description: 'Starter greeting',
            content: { 'text/html': { schema: { type: 'string' } } },
          },
        },
      },
    },
  },
};
writeFileSync(
  new URL('../contracts/openapi.json', import.meta.url),
  JSON.stringify(contract, null, 2) + '\n',
);
