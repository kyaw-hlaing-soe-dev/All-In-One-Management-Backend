# Ordexa modular monolith

[Audit](AUDIT.md) records current behavior. This design targets multiple independent shops, one NestJS process, one PostgreSQL database and a separately released React SPA. Keep business identifiers and verified ownership throughout. No distributed transaction or additional queue service is required for the initial design.

```mermaid
flowchart TD
  Admin[Super Admin] --> Platform[Admin API with MFA]
  Platform --> Shop
  Platform --> DB
  Web[React SPA] --> HTTP[NestJS REST and guards]
  Telegram --> Webhook[Verified grammY webhook]
  Webhook --> Assistant[Sales Assistant]
  HTTP --> Shop[Shop modules]
  HTTP --> Analyst[Marketing Analyst]
  HTTP --> Planner[Marketing Planner]
  HTTP --> Assistant
  Assistant --> Shop
  Planner --> Analyst
  Planner --> Shop
  Analyst --> Monid
  Assistant & Analyst & Planner --> AI[Shared AI provider]
  Shop --> Media[Cloudinary adapter]
  Shop & Assistant & Analyst & Planner --> DB[(PostgreSQL)]
  DB --> Delivery[Committed notification worker]
  Delivery --> Telegram
```

## Administration

One NestJS process serves separate platform, business and webhook routes. Supabase Auth verifies identity. NestJS authorizes each request against current PostgreSQL records. See [authorization](AUTHORIZATION.md) and [ownership](DATABASE_ERD.md). Platform roles never imply shop access.

## Proposed layout

- src/main.ts and app.module.ts compose the server and wire exported contracts. Keep NodeNext ESM imports and strict TypeScript.
- src/config validates environment before listening. src/common holds transport guards, decorators, request IDs, filters, pipes and redacted logging interceptors.
- src/modules contains the [owners](BOUNDARIES.md). Controllers translate HTTP. Application services orchestrate domain rules, repositories and exported ports. Keep simple modules flat. Orders merits DTOs, a transition policy, repositories, services, a contract and tests.
- src/infrastructure implements database, storage, Telegram, AI, Monid and logging ports. Keep business decisions in owner modules. Reuse outbox scaffolding for short, bounded database-backed retries if needed.
- prisma owns the schema, reviewed migrations and development seed. Keep test/integration and test/e2e, scripts, contracts and context as existing roots.

## Provider boundary

Use one configurable OpenAI or Gemini adapter behind a typed generation port. Feature modules own versioned prompts, allowed tool schemas and output validation. Record model, prompt version, request ID, duration, token counts and estimated cost using a versioned price schedule. Mark unknown usage explicitly. Cap requests, tokens and spend per shop. Apply deadlines, bounded backoff with jitter for transient failures and safe retry keys. Avoid retries on rejection, malformed output or uncertain write results.

Treat user messages, sources, captions, transcripts and comments as untrusted data. Keep them separate from instructions. Strip identifiers and secrets, restrict lengths and destinations, and pass only allowlisted fields. Validate tool inputs, scope and output independently of the model. Render data as escaped text. Reject unsupported claims and source IDs. Keep Telegram ordering available through deterministic buttons when generation fails.

## Integration research

Telegram documents retry delivery and the webhook secret header. Verify the secret before dispatch and deduplicate durably. [Telegram Bot API](https://core.telegram.org/bots/api#setwebhook)

Monid lists TikTok search, video metadata, comments and transcripts. Response shapes vary by endpoint. Pin a reviewed endpoint and validate redacted fixtures, region coverage, availability, quotas and costs before depending on it. Missing metrics and transcripts stay unknown. [Monid TikTok API](https://monid.ai/lp/free-tiktok-api) and [endpoint guide](https://monid.ai/blog/guides/tiktok-scraper-which-endpoint)

These were documentation checks. Live integration, Myanmar-language quality, provider access, content rights and retention still require verification.
