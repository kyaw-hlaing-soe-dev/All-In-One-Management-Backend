# HTTP contract and adoption

Only GET / returning the starter greeting is implemented. The current [snapshot](../contracts/openapi.json) is OpenAPI 3.0.3 written by a literal generator. The frontend has a separate 3.1.0 proposal with /api/v1 as its server URL. Keep GET / compatible. Review the proposed routes below before implementation.

| Base under /api/v1 | Planned operations                                                       | Access                                                                            |
| ------------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| /health            | GET liveness and /ready dependency status                                | Minimal public response                                                           |
| /auth              | POST /login, /register, /logout and GET /me                              | Public credential endpoints with abuse limits, verified session for me and logout |
| /businesses        | GET verified memberships for the existing frontend                       | Current user                                                                      |
| /business-profile  | GET and PATCH shop settings                                              | Member read, owner write                                                          |
| /products          | GET list/detail, POST create, PATCH edit, categories and variants        | Shop catalog permissions                                                          |
| /inventory         | GET balances and /movements, POST /adjustments                           | Inventory read or adjustment privilege                                            |
| /customers         | GET list/detail, POST create and PATCH edit                              | Shop customer permissions                                                         |
| /orders            | GET list/detail, POST create and /{id}/confirm, /pack, /deliver, /cancel | Authorized shop operations                                                        |
| /analytics         | GET sales summaries by Yangon date range                                 | Scoped read                                                                       |
| /sales-assistant   | POST /webhook, GET conversations and POST handover                       | Verified bot for webhook, authorized staff otherwise                              |
| /marketing-analyst | POST research, GET dated reports and evidence                            | Authorized shop user                                                              |
| /marketing-planner | POST generation, GET plans and POST review                               | Owner review required                                                             |

## Protocol proposal

Resolve scope from a verified session or bot mapping. Select one verified membership per shop request. Check every requested record within that scope. Use short-lived JWTs with issuer, audience, expiry and algorithm checks, revocable server-side sessions and secure HttpOnly cookies. Protect browser writes with CSRF and origin checks. Delegate credentials to Supabase Auth. Validate input and output DTOs, reject unknown fields and hide ORM records. Allowlist upload media types, enforce size limits, inspect decoded content and sign Cloudinary operations server-side.

Return data inside `data`, with collection `meta` containing page, pageSize and total. Use page >= 1, pageSize 1–100, allowlisted filters and stable sorting with ID as tie-breaker. Use integer-string MMK, UTC timestamps and string external identifiers. Create with 201, read or act with 200 and logout with 204. Preserve the frontend session shape with user, businesses and capabilities. Check exact DTOs and success codes against existing consumers before adoption.

Return `error` with code, safe message, optional details and requestId. Use 400 for malformed input, 401 for invalid identity, 403 for denied actions, 404 for inaccessible records, 409 for stock, state or idempotency conflicts, 422 for semantic validation, 429 for rate limits and sanitized 5xx for failures. Return a correlation ID on success and failure. Require Idempotency-Key on checkout, creation, inventory mutations and transitions. See [transaction rules](BUSINESS_RULES.md).

## Compatibility gate

Generate Swagger from implemented routes and validated DTOs. Cover the existing frontend health, auth and businesses expectations before replacing its snapshot. Compare paths, envelopes, required fields, status codes and security definitions. Test runtime responses with Supertest. Publish a versioned artifact tied to a commit. The frontend pins the artifact, regenerates types and tests real consumers. Keep aliases during migrations. Obtain approval before breaking changes, version them and document retirement after consumer migration.

## Proposed preorder operations

Under /api/v1/orders/preorders expose GET list with status, customer, variant and pagination filters, GET /{id}, POST /{id}/convert and POST /{id}/cancel to authorized shop users. Register static preorder routes before dynamic order IDs. Customer submission, consent renewal, own lookup and cancellation enter through the verified Sales Assistant contract. Never accept a client-supplied shop or Telegram identity as authorization.

Return a scoped reference, variant, quantity, accepted MMK price string, estimated arrival when known, timestamps, status and any linked order ID. Limit customer fields to authorized views. Require idempotency for mutations. Return 409 for insufficient stock, price change, conflicting terminal state or mismatched key reuse. Keep provider calls outside the transaction. The generated contract will follow implementation.

## Planned administration routes

Keep user, businesses and capabilities in the business session. Add /users, /memberships and /notifications under /api/v1. Platform permissions appear only under /api/v1/admin/me. All paths below are relative to /api/v1/admin and require [platform authorization](AUTHORIZATION.md).

| Method | Paths                                                                                                       |
| ------ | ----------------------------------------------------------------------------------------------------------- |
| GET    | /me, /dashboard, /users, /users/:id, /businesses, /businesses/:id                                           |
| GET    | /administrators, /ai-usage, /audit-logs, /settings                                                          |
| POST   | /users/:id/suspend, /users/:id/activate, /businesses/:id/suspend, /businesses/:id/activate, /administrators |
| PATCH  | /administrators/:id, /businesses/:id/ai-limits, /settings                                                   |

Publish implemented routes through the existing OpenAPI adoption gate. Registration DTOs must reject platform fields.
