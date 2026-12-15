# Ordexa backend

NestJS modular monolith for shop operations, a Telegram Sales Assistant, Marketing Analyst and Marketing Planner. The server exposes the starter GET / greeting and an authenticated [shop dashboard](context/API_SPEC.md). Configure the runtime database before starting Nest. See the [audit](context/AUDIT.md) for the verified baseline and [tasks](context/TASKS.md) for the 20-day plan.

## Run locally

```sh
npm ci
cp -n .env.example .env
npm run start:dev
```

The default port is 3000. Keep credentials in private runtime configuration.

## Contributor references

- [Development](context/DEVELOPMENT.md), [testing](context/TESTING.md) and [GitHub Flow](context/GIT_WORKFLOW.md)
- [Architecture](context/ARCHITECTURE.md), [module ownership](context/BOUNDARIES.md) and [transaction rules](context/BUSINESS_RULES.md)
- [Database inspection](context/DATABASE_DESIGN.md), [API adoption](context/API_SPEC.md) and [deployment](context/DEPLOYMENT.md)
- [Repository instructions](AGENTS.md)
