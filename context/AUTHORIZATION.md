# Authorization contract

Verify Clerk session tokens with the backend secret and configured authorized parties. Confirm the active Clerk session belongs to the verified subject. Resolve the account by Clerk subject and reject inactive accounts. Registration cannot set roles or grants. Ignore client-supplied privileges. Recheck current database state for each private request.

Shop requests require the token's active organization, a current Clerk membership for that exact organization, and an active local membership for the requested business. The database query also binds the business to the same Clerk organization. `POST /api/v1/auth/sync` performs an idempotent server-side identity sync; `POST /api/v1/businesses` registers or returns the active shop for the verified organization owner. No Clerk webhook endpoint is enabled yet.

- Platform requires active, unrevoked SUPER_ADMIN and verified MFA (aal2). SUPPORT_ADMIN (support metadata) and VIEWER (aggregate and approved log reads) remain disabled.
- Business requires an active shop and active membership for the exact account and business. A platform grant adds no shop permission. One person can qualify independently for both routes.
- Webhooks require a verified bot secret and server-resolved shop. Bind customer operations to that shop and channel identity.

All three shop roles may view the dashboard and create orders. STAFF customer access is limited to approved checkout needs. OWNER and MANAGER may manage customers, products and stock, confirm or cancel orders, view analytics and use Marketing Analyst. Only OWNER manages profiles, employees and Telegram settings and reviews Marketing Planner output. Deny unlisted permissions.
