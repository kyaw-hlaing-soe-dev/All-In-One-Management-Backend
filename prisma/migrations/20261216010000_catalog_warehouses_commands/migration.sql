BEGIN;

CREATE TABLE "product_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("business_id", "id")
);

CREATE UNIQUE INDEX "product_categories_business_id_name_key"
    ON "product_categories"("business_id", "name");

ALTER TABLE "product_categories"
    ADD CONSTRAINT "product_categories_business_id_fkey"
    FOREIGN KEY ("business_id") REFERENCES "businesses"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "warehouses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "warehouses_pkey" PRIMARY KEY ("business_id", "id")
);

CREATE UNIQUE INDEX "warehouses_business_id_code_key"
    ON "warehouses"("business_id", "code");
CREATE UNIQUE INDEX "warehouses_one_default_per_business_key"
    ON "warehouses"("business_id") WHERE "is_default";
CREATE INDEX "warehouses_business_id_is_default_idx"
    ON "warehouses"("business_id", "is_default");

ALTER TABLE "warehouses"
    ADD CONSTRAINT "warehouses_business_id_fkey"
    FOREIGN KEY ("business_id") REFERENCES "businesses"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "warehouses" ("business_id", "code", "name", "is_default")
SELECT "id", 'DEFAULT', 'Main warehouse', true FROM "businesses";

ALTER TABLE "products" ADD COLUMN "category_id" UUID;
CREATE INDEX "products_business_id_category_id_idx"
    ON "products"("business_id", "category_id");
ALTER TABLE "products"
    ADD CONSTRAINT "products_business_id_category_id_fkey"
    FOREIGN KEY ("business_id", "category_id")
    REFERENCES "product_categories"("business_id", "id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "inventory" ADD COLUMN "warehouse_id" UUID;
UPDATE "inventory" AS inventory
SET "warehouse_id" = warehouse."id"
FROM "warehouses" AS warehouse
WHERE warehouse."business_id" = inventory."business_id"
  AND warehouse."is_default";
ALTER TABLE "inventory" ALTER COLUMN "warehouse_id" SET NOT NULL;

ALTER TABLE "stock_movements" ADD COLUMN "warehouse_id" UUID;
UPDATE "stock_movements" AS movement
SET "warehouse_id" = inventory."warehouse_id"
FROM "inventory" AS inventory
WHERE inventory."business_id" = movement."business_id"
  AND inventory."variant_id" = movement."variant_id";
ALTER TABLE "stock_movements" ALTER COLUMN "warehouse_id" SET NOT NULL;

ALTER TABLE "stock_movements"
    DROP CONSTRAINT "stock_movements_business_id_variant_id_fkey";
ALTER TABLE "inventory" DROP CONSTRAINT "inventory_pkey";
ALTER TABLE "inventory"
    ADD CONSTRAINT "inventory_pkey"
    PRIMARY KEY ("business_id", "variant_id", "warehouse_id");
ALTER TABLE "stock_movements"
    ADD CONSTRAINT "stock_movements_business_id_variant_id_warehouse_id_fkey"
    FOREIGN KEY ("business_id", "variant_id", "warehouse_id")
    REFERENCES "inventory"("business_id", "variant_id", "warehouse_id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventory"
    ADD CONSTRAINT "inventory_business_id_warehouse_id_fkey"
    FOREIGN KEY ("business_id", "warehouse_id")
    REFERENCES "warehouses"("business_id", "id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "stock_movements" ADD COLUMN "reversal_of_id" UUID;
CREATE UNIQUE INDEX "stock_movements_business_id_reversal_of_id_key"
    ON "stock_movements"("business_id", "reversal_of_id");
ALTER TABLE "stock_movements"
    ADD CONSTRAINT "stock_movements_business_id_reversal_of_id_fkey"
    FOREIGN KEY ("business_id", "reversal_of_id")
    REFERENCES "stock_movements"("business_id", "id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "stock_movements"
    ADD CONSTRAINT "stock_movements_reversal_positive_check"
    CHECK ("reversal_of_id" IS NULL OR "delta" > 0);
DROP INDEX "stock_movements_business_id_variant_id_created_at_idx";
CREATE INDEX "stock_movements_business_id_variant_id_warehouse_id_created_at_idx"
    ON "stock_movements"("business_id", "variant_id", "warehouse_id", "created_at");

CREATE TABLE "idempotency_commands" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "operation" TEXT NOT NULL,
    "key_hash" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "result" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "idempotency_commands_pkey" PRIMARY KEY ("business_id", "id")
);

CREATE UNIQUE INDEX "idempotency_commands_business_id_member_id_operation_key_hash_key"
    ON "idempotency_commands"("business_id", "member_id", "operation", "key_hash");
CREATE INDEX "idempotency_commands_business_id_created_at_idx"
    ON "idempotency_commands"("business_id", "created_at");
ALTER TABLE "idempotency_commands"
    ADD CONSTRAINT "idempotency_commands_business_id_fkey"
    FOREIGN KEY ("business_id") REFERENCES "businesses"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "idempotency_commands"
    ADD CONSTRAINT "idempotency_commands_business_id_member_id_fkey"
    FOREIGN KEY ("business_id", "member_id")
    REFERENCES "business_members"("business_id", "id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "idempotency_commands"
    ADD CONSTRAINT "idempotency_commands_hash_format_check"
    CHECK (
      length("key_hash") = 64
      AND "key_hash" ~ '^[0-9a-f]{64}$'
      AND length("request_hash") = 64
      AND "request_hash" ~ '^[0-9a-f]{64}$'
    );

ALTER TABLE "product_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "warehouses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "idempotency_commands" ENABLE ROW LEVEL SECURITY;

COMMIT;
