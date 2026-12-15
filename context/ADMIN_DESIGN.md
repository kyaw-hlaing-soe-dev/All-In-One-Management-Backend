# Platform administration

Admin owns platform grants. Its access repository may persist grants only. Controllers delegate dashboard aggregates to Analytics, accounts to Users, shops to Businesses, configuration to Settings, consumption and limits to AI Usage and activity to Audit Logs. No tenant repository copies. Add controllers, DTOs, services and guards alongside the phase 2–3 operations.

P0 includes dashboard, user and shop suspension/reactivation, grants and revocation, AI monitoring and limits, audit review and approved settings. Health is P1. Announcements, support tickets, subscriptions and billing remain future work.

Use an operator-only bootstrap for the first confirmed, MFA-enrolled Supabase identity. Later changes require a current Super Admin with a verified MFA session. Serialize changes affecting active administrators, including account suspension. Retain revoked rows. Every mutation must commit its redacted audit together with the change or roll back both. Store actor, action, resource, optional shop, request ID, UTC time, reason and allowlisted before/after fields. Never include tokens, passwords, keys or customer payloads.
