-- AlterTable
ALTER TABLE "business_profiles" ADD COLUMN     "details" JSONB;

-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "clerk_org_id" TEXT;

-- AlterTable
ALTER TABLE "customers" ADD COLUMN     "address" TEXT,
ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "command_hash" TEXT,
ADD COLUMN     "command_key" TEXT,
ADD COLUMN     "delivery_address" TEXT,
ADD COLUMN     "delivery_fee" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN     "discount" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN     "notes" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "clerk_id" TEXT,
ADD COLUMN     "email" TEXT,
ALTER COLUMN "auth_id" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "businesses_clerk_org_id_key" ON "businesses"("clerk_org_id");

-- CreateIndex
CREATE UNIQUE INDEX "customers_business_id_phone_key" ON "customers"("business_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "orders_business_id_command_key_key" ON "orders"("business_id", "command_key");

-- CreateIndex
CREATE UNIQUE INDEX "users_clerk_id_key" ON "users"("clerk_id");

ALTER TABLE users ADD CONSTRAINT identity_required CHECK (clerk_id IS NOT NULL OR auth_id IS NOT NULL);
CREATE TRIGGER immutable_clerk_user BEFORE UPDATE OF clerk_id ON users FOR EACH ROW WHEN (OLD.clerk_id IS NOT NULL AND OLD.clerk_id IS DISTINCT FROM NEW.clerk_id) EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER immutable_clerk_shop BEFORE UPDATE OF clerk_org_id ON businesses FOR EACH ROW WHEN (OLD.clerk_org_id IS NOT NULL AND OLD.clerk_org_id IS DISTINCT FROM NEW.clerk_org_id) EXECUTE FUNCTION reject_history_change();
