# Foundation relationships

| Owner            | Parent               | Children and cardinality                                                                                         |
| ---------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Users            | users                | One account per Supabase subject, many account_status_history entries                                            |
| Admin            | users                | Zero or one platform_admins row per user, optional self-reference to grantor                                     |
| Settings         | platform_settings    | Independent versions unique by key and version                                                                   |
| Businesses       | businesses           | Many business_status_history entries                                                                             |
| Memberships      | businesses and users | One business_members row per pair, many business_invitations per inviting member                                 |
| Business Profile | businesses           | One business_profiles row at provisioning, many business_social_links and business_product_interests per profile |
| Audit Logs       | platform_admins      | Many admin_audit_logs and both types of status change                                                            |
| Audit Logs       | business_members     | Many business_audit_logs in the same shop                                                                        |

Business IDs tie invitations and audit actors to a member and profile children to their shop. Global administrative logs optionally reference the affected business. Application provisioning must create the owner and profile atomically. PostgreSQL enforces at most one profile per shop.

## Shop dashboard records

Products have variants identified by a shop-scoped SKU. Each variant has at most one inventory balance. Stock movements reference that balance, a shop member and optionally an order. Customers have orders. Orders have item snapshots and status history. A snapshot references its variant and stores a separate historical unit price. Composite foreign keys carry the business ID throughout. PostgreSQL rejects negative balances, invalid delivery dates and edits to items, movements or status history. All eight tables have RLS enabled with no client policies.
