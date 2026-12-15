-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('NEW', 'CONFIRMED', 'PACKED', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CollectionStatus" AS ENUM ('OUTSTANDING', 'COLLECTED', 'REFUNDED');

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("business_id","id")
);

-- CreateTable
CREATE TABLE "product_variants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "product_id" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "label" TEXT,
    "price" BIGINT NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("business_id","id")
);

-- CreateTable
CREATE TABLE "inventory" (
    "business_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "available" INTEGER NOT NULL DEFAULT 0,
    "reorder" INTEGER NOT NULL DEFAULT 5,

    CONSTRAINT "inventory_pkey" PRIMARY KEY ("business_id","variant_id")
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "variant_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "order_id" UUID,
    "delta" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("business_id","id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("business_id","id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "number" TEXT NOT NULL,
    "customer_id" UUID NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'NEW',
    "total" BIGINT NOT NULL,
    "payment_method" TEXT NOT NULL,
    "collection_status" "CollectionStatus" NOT NULL DEFAULT 'OUTSTANDING',
    "delivered_at" TIMESTAMPTZ(3),

    CONSTRAINT "orders_pkey" PRIMARY KEY ("business_id","id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "order_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "unit_price" BIGINT NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("business_id","id")
);

-- CreateTable
CREATE TABLE "order_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "order_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "status" "OrderStatus" NOT NULL,

    CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("business_id","id")
);

-- CreateIndex
CREATE INDEX "product_variants_business_id_product_id_idx" ON "product_variants"("business_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_business_id_sku_key" ON "product_variants"("business_id", "sku");

-- CreateIndex
CREATE INDEX "inventory_business_id_available_variant_id_idx" ON "inventory"("business_id", "available", "variant_id");

-- CreateIndex
CREATE INDEX "stock_movements_business_id_variant_id_created_at_idx" ON "stock_movements"("business_id", "variant_id", "created_at");

-- CreateIndex
CREATE INDEX "stock_movements_business_id_order_id_idx" ON "stock_movements"("business_id", "order_id");

-- CreateIndex
CREATE INDEX "customers_business_id_created_at_idx" ON "customers"("business_id", "created_at");

-- CreateIndex
CREATE INDEX "orders_business_id_customer_id_idx" ON "orders"("business_id", "customer_id");

-- CreateIndex
CREATE INDEX "orders_business_id_created_at_id_idx" ON "orders"("business_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "orders_business_id_status_delivered_at_idx" ON "orders"("business_id", "status", "delivered_at");

-- CreateIndex
CREATE UNIQUE INDEX "orders_business_id_number_key" ON "orders"("business_id", "number");

-- CreateIndex
CREATE INDEX "order_items_business_id_order_id_idx" ON "order_items"("business_id", "order_id");

-- CreateIndex
CREATE INDEX "order_items_business_id_variant_id_idx" ON "order_items"("business_id", "variant_id");

-- CreateIndex
CREATE INDEX "order_status_history_business_id_order_id_created_at_idx" ON "order_status_history"("business_id", "order_id", "created_at");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_business_id_product_id_fkey" FOREIGN KEY ("business_id", "product_id") REFERENCES "products"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_business_id_variant_id_fkey" FOREIGN KEY ("business_id", "variant_id") REFERENCES "product_variants"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_business_id_variant_id_fkey" FOREIGN KEY ("business_id", "variant_id") REFERENCES "inventory"("business_id", "variant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_business_id_member_id_fkey" FOREIGN KEY ("business_id", "member_id") REFERENCES "business_members"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_business_id_order_id_fkey" FOREIGN KEY ("business_id", "order_id") REFERENCES "orders"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_business_id_customer_id_fkey" FOREIGN KEY ("business_id", "customer_id") REFERENCES "customers"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_business_id_order_id_fkey" FOREIGN KEY ("business_id", "order_id") REFERENCES "orders"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_business_id_variant_id_fkey" FOREIGN KEY ("business_id", "variant_id") REFERENCES "product_variants"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_business_id_order_id_fkey" FOREIGN KEY ("business_id", "order_id") REFERENCES "orders"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_business_id_member_id_fkey" FOREIGN KEY ("business_id", "member_id") REFERENCES "business_members"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE product_variants ADD CHECK (price >= 0);
ALTER TABLE inventory ADD CHECK (available >= 0 AND reorder >= 0);
ALTER TABLE stock_movements ADD CHECK (delta <> 0 AND length(trim(reason)) > 0);
ALTER TABLE orders ADD CHECK (total >= 0),
  ADD CHECK ((status = 'DELIVERED') = (delivered_at IS NOT NULL)),
  ADD CHECK (delivered_at >= created_at);
ALTER TABLE order_items ADD CHECK (quantity > 0 AND unit_price >= 0);

CREATE FUNCTION block_shop_history_edits() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Shop history is append-only';
END;
$$;
CREATE TRIGGER preserve_order_item BEFORE UPDATE OR DELETE ON order_items FOR EACH ROW EXECUTE FUNCTION block_shop_history_edits();
CREATE TRIGGER preserve_stock_history BEFORE UPDATE OR DELETE ON stock_movements FOR EACH ROW EXECUTE FUNCTION block_shop_history_edits();
CREATE TRIGGER preserve_order_history BEFORE UPDATE OR DELETE ON order_status_history FOR EACH ROW EXECUTE FUNCTION block_shop_history_edits();

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
