# Backend development

Use Node 24 to match CI and the npm lockfile. Run from this repository.

```sh
npm ci
cp -n .env.example .env
npm run start:dev
```

Use local-only credentials. The starter listens on port 3000 by default. Verify GET / before testing new handlers. Local containers are described in [deployment](DEPLOYMENT.md). Inspect any existing data before migration work.

```sh
npm run lint
npx --no-install tsc --noEmit --incremental false
npm test
npm run test:e2e
npm run build
node scripts/generate-openapi.ts
git diff --exit-code -- contracts/openapi.json
```

The generator currently writes a fixed greeting document. Review [compatibility](API_SPEC.md) before replacing it. See [testing](TESTING.md) for pending coverage and [GitHub Flow](GIT_WORKFLOW.md) for review.
