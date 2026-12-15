# Order, inventory and AI acceptance rules

These rules define the target. See [audit](AUDIT.md) for implemented behavior.

```mermaid
stateDiagram-v2
  [*] --> NEW
  NEW --> CONFIRMED: deduct once
  CONFIRMED --> PACKED
  PACKED --> DELIVERED
  NEW --> CANCELLED: no movement
  CONFIRMED --> CANCELLED: restore once
  PACKED --> CANCELLED: restore once
  CANCELLED --> [*]
  DELIVERED --> [*]
```

## Transaction boundary

1. Verify actor, shop, customer and variant scope. Validate positive integer quantities and aggregate repeated variants. Resolve approved prices through Products. Store immutable unit prices, quantities, currency and backend totals in whole MMK. Creation writes NEW and initial history without stock changes.
2. For each command, bind a unique key to shop, actor, operation and request hash. Resolve a completed replay to its saved result. Reject mismatched reuse. Inside a short transaction serialize the order transition by row lock or guarded state update. Recheck current status. A second confirmation with another key cannot repeat a deduction.
3. On confirmation, Inventory updates balances in deterministic variant order with shop, variant and sufficient-quantity predicates. A missing update aborts the entire transaction. Enforce nonnegative balances in PostgreSQL. Append signed movements with reason, actor, order and time.
4. Cancellation from CONFIRMED or PACKED reverses the original deduction exactly once. Link the reversal to its unique original movement. Reject transitions from terminal states. Manual adjustments require an authorized actor and reason, including initial stock.
5. Commit status, history, inventory, command result and any notification intent together. Roll back every write on failure. Retry transient database conflicts with a bound and the same key. Deliver messages after commit and isolate delivery retries. External HTTP, Telegram and AI calls stay outside all transactions.

```mermaid
sequenceDiagram
  participant Caller
  participant Orders
  participant Inventory
  participant DB as PostgreSQL
  Caller->>Orders: Confirm with key
  Orders->>DB: Begin and claim command, lock scoped order
  Orders->>Inventory: Deduct in shared transaction
  Inventory->>DB: Guard quantities and append movements
  alt Any shortage
    Orders->>DB: Roll back
    Orders-->>Caller: Conflict
  else All available
    Orders->>DB: Commit order, history, result and notification intent
    Orders-->>Caller: Confirmed order
  end
```

## AI capabilities

- Sales Assistant verifies webhook secret and bot ownership before processing. Persist unique bot/update identity with the resulting operation or durable pending work. Bind a checkout token to the current customer and cart so different updates for the same checkout return one NEW order. Answer in Myanmar or English using approved product, FAQ, price and stock reads. Authenticate personal tracking through the bound customer. Offer human handover. No price, stock or confirmation tool is available.
- Marketing Analyst stores source identifiers, URLs, observed dates, metrics, sample limits and relevant excerpts. Link each finding about competitors, interest, opportunities or risks to stored evidence. Distinguish observation from inference. Reject invented engagement and private sales claims.
- Marketing Planner reads approved summaries and saved analysis. Validate objectives, audience, whole-MMK allocations against the supplied budget, seven distinct local days and content entries with ideas, scripts, hooks, captions, hashtags and promotions. Require owner review. Optional scenarios disclose assumptions. Publishing, spending and guaranteed outcomes are outside scope.

Use UTC instants and Asia/Yangon day boundaries. Payment processing is outside this MVP. Dashboard sales use the full stored order total on delivery. Collection is tracked independently.

## Customer preorders

Proposed scope covers out-of-stock variants enabled for preorder. Orders owns this workflow. A preorder is a customer request with a separate lifecycle. A converted request links to exactly one ordinary order.

```mermaid
stateDiagram-v2
  [*] --> WAITING: customer accepts quote
  WAITING --> WAITING: restock or renewed quote
  WAITING --> CANCELLED: customer or owner cancels
  WAITING --> CONVERTED: owner creates NEW order
  CANCELLED --> [*]
  CONVERTED --> [*]
```

1. Sales Assistant resolves a verified customer and shop, presents the variant, whole-MMK quote, positive quantity and optional estimated restock date, then requests explicit consent. Validate the active variant and eligibility through Products and availability through Inventory. If stock has returned before submission, offer ordinary checkout.
2. Save the accepted quote and waiting request, audit entry, deduplication key and notification intent atomically. Repeated Telegram updates and repeated button presses for one checkout return the same reference. Record no reservation, movement, revenue or payment. Allow personal tracking through the verified customer binding only.
3. Use current availability to identify candidates for the owner queue, oldest first. Restocking alone never creates or confirms an order. No automatic allocation, partial fulfillment or guaranteed delivery date is assumed.
4. On owner conversion, lock the scoped request and verify WAITING, full availability, active variant and current approved quote. Require renewed customer consent if price changes. If stock is insufficient, return a conflict and retain WAITING. Invoke normal Orders creation within the same transaction. Persist NEW, snapshots, link, history, idempotency result and notification intent together. Return the linked order on replay. Confirm through the normal stock transaction, which must recheck availability.
5. Authorize cancellation by the bound customer or authorized owner while WAITING. Record actor, reason and time. Serialize cancellation against conversion. Only one terminal outcome may commit. After conversion use ordinary order cancellation rules. Never restore stock on a waiting cancellation. Retry failed messages after commit.

Open decisions include scheduled in-stock preorders, expiry, per-customer limits and whether a shop may promise a fixed price. Defer those extensions pending confirmation.

## Administration

Follow [route authorization](AUTHORIZATION.md). Keep grants independent of memberships. Reject removal of the final active Super Admin through either account or grant changes. Require immutable history and an audit event in the same transaction for every administrative status change.
