BEGIN;
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AccessStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "BusinessRole" AS ENUM ('OWNER', 'MANAGER', 'STAFF');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "auth_id" UUID NOT NULL,
    "display_name" TEXT NOT NULL,
    "status" "AccessStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_admins" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "role" "PlatformRole" NOT NULL,
    "status" "AccessStatus" NOT NULL DEFAULT 'ACTIVE',
    "granted_by" UUID,
    "granted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "value" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "businesses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "status" "AccessStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "BusinessRole" NOT NULL,
    "status" "AccessStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_invitations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "role" "BusinessRole" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "accepted_at" TIMESTAMPTZ(3),
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_profiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "description" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Yangon',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_social_links" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "platform" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_social_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_product_interests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_product_interests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admin_id" UUID NOT NULL,
    "business_id" UUID,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" UUID,
    "reason" TEXT,
    "previous_values" JSONB,
    "new_values" JSONB,
    "request_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "previous_status" "AccessStatus" NOT NULL,
    "new_status" "AccessStatus" NOT NULL,
    "reason" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "previous_status" "AccessStatus" NOT NULL,
    "new_status" "AccessStatus" NOT NULL,
    "reason" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" UUID,
    "reason" TEXT,
    "previous_values" JSONB,
    "new_values" JSONB,
    "request_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_auth_id_key" ON "users"("auth_id");

-- CreateIndex
CREATE UNIQUE INDEX "platform_admins_user_id_key" ON "platform_admins"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "platform_settings_key_version_key" ON "platform_settings"("key", "version");

-- CreateIndex
CREATE INDEX "business_members_user_id_status_idx" ON "business_members"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "business_members_business_id_user_id_key" ON "business_members"("business_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "business_members_business_id_id_key" ON "business_members"("business_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "business_invitations_token_hash_key" ON "business_invitations"("token_hash");

-- CreateIndex
CREATE INDEX "business_invitations_business_id_email_idx" ON "business_invitations"("business_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_business_id_key" ON "business_profiles"("business_id");

-- CreateIndex
CREATE UNIQUE INDEX "business_social_links_business_id_platform_url_key" ON "business_social_links"("business_id", "platform", "url");

-- CreateIndex
CREATE UNIQUE INDEX "business_product_interests_business_id_name_key" ON "business_product_interests"("business_id", "name");

-- CreateIndex
CREATE INDEX "admin_audit_logs_admin_id_created_at_idx" ON "admin_audit_logs"("admin_id", "created_at");

-- CreateIndex
CREATE INDEX "admin_audit_logs_business_id_created_at_idx" ON "admin_audit_logs"("business_id", "created_at");

-- CreateIndex
CREATE INDEX "account_status_history_user_id_created_at_idx" ON "account_status_history"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "business_status_history_business_id_created_at_idx" ON "business_status_history"("business_id", "created_at");

-- CreateIndex
CREATE INDEX "business_audit_logs_business_id_created_at_idx" ON "business_audit_logs"("business_id", "created_at");

-- AddForeignKey
ALTER TABLE "platform_admins" ADD CONSTRAINT "platform_admins_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_admins" ADD CONSTRAINT "platform_admins_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "platform_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_members" ADD CONSTRAINT "business_members_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_members" ADD CONSTRAINT "business_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_invitations" ADD CONSTRAINT "business_invitations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_invitations" ADD CONSTRAINT "business_invitations_business_id_actor_id_fkey" FOREIGN KEY ("business_id", "actor_id") REFERENCES "business_members"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_social_links" ADD CONSTRAINT "business_social_links_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business_profiles"("business_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_product_interests" ADD CONSTRAINT "business_product_interests_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business_profiles"("business_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_audit_logs" ADD CONSTRAINT "admin_audit_logs_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "platform_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_audit_logs" ADD CONSTRAINT "admin_audit_logs_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_status_history" ADD CONSTRAINT "account_status_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_status_history" ADD CONSTRAINT "account_status_history_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "platform_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_status_history" ADD CONSTRAINT "business_status_history_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_status_history" ADD CONSTRAINT "business_status_history_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "platform_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_audit_logs" ADD CONSTRAINT "business_audit_logs_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_audit_logs" ADD CONSTRAINT "business_audit_logs_business_id_actor_id_fkey" FOREIGN KEY ("business_id", "actor_id") REFERENCES "business_members"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Supabase client roles have no policies. The trusted server scopes its own queries.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_product_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_audit_logs ENABLE ROW LEVEL SECURITY;

ALTER TABLE platform_settings ADD CHECK (version > 0);
ALTER TABLE platform_admins ADD CHECK (revoked_at IS NULL OR status = 'SUSPENDED');
ALTER TABLE business_invitations ADD CHECK (role <> 'OWNER' AND expires_at > created_at
  AND (accepted_at IS NULL OR revoked_at IS NULL));

CREATE FUNCTION reject_history_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Append-only record';
END $$;
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON admin_audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON business_audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON business_status_history
  FOR EACH STATEMENT EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON account_status_history
  FOR EACH STATEMENT EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON platform_settings
  FOR EACH STATEMENT EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER retain_grants BEFORE DELETE OR TRUNCATE ON platform_admins
  FOR EACH STATEMENT EXECUTE FUNCTION reject_history_change();
CREATE TRIGGER stable_identity BEFORE UPDATE OF auth_id, id ON users
  FOR EACH ROW WHEN (OLD.auth_id <> NEW.auth_id OR OLD.id <> NEW.id)
  EXECUTE FUNCTION reject_history_change();

-- Only trusted server transactions set these local values, after checking MFA.
CREATE FUNCTION record_admin_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  actor uuid := nullif(current_setting('ordexa.admin_id', true), '')::uuid;
  request text := nullif(trim(current_setting('ordexa.request_id', true)), '');
  why text := nullif(trim(current_setting('ordexa.reason', true)), '');
  prior jsonb;
  after_state jsonb;
  shop uuid;
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'Use read committed for administrative changes';
  END IF;
  -- Serialize grant and account changes so a waiter sees the committed winner.
  PERFORM pg_advisory_xact_lock(7831041);
  IF request IS NULL THEN RAISE EXCEPTION 'Missing request ID'; END IF;

  IF TG_TABLE_NAME = 'platform_admins' AND TG_OP = 'INSERT'
     AND NOT EXISTS (SELECT FROM platform_admins WHERE id <> NEW.id) THEN
    IF actor IS NOT NULL OR NEW.granted_by IS NOT NULL OR NEW.status <> 'ACTIVE' THEN
      RAISE EXCEPTION 'Invalid bootstrap';
    END IF;
    actor := NEW.id;
  ELSIF NOT EXISTS (
    SELECT FROM platform_admins a JOIN users u ON u.id = a.user_id
    WHERE a.id = actor AND a.status = 'ACTIVE' AND a.revoked_at IS NULL
      AND a.role = 'SUPER_ADMIN' AND u.status = 'ACTIVE'
  ) THEN
    RAISE EXCEPTION 'Active Super Admin required';
  END IF;

  IF TG_TABLE_NAME = 'platform_admins' THEN
    IF TG_OP = 'UPDATE' AND (NEW.id <> OLD.id OR NEW.user_id <> OLD.user_id) THEN
      RAISE EXCEPTION 'Cannot transfer a grant';
    END IF;
    IF TG_OP = 'INSERT' AND actor <> NEW.id AND NEW.granted_by IS DISTINCT FROM actor THEN
      RAISE EXCEPTION 'Invalid grantor';
    END IF;
    IF NEW.status = 'ACTIVE' AND NOT EXISTS (SELECT FROM users WHERE id = NEW.user_id AND status = 'ACTIVE') THEN
      RAISE EXCEPTION 'Inactive target';
    END IF;
    IF TG_OP = 'UPDATE' THEN prior := jsonb_build_object('role', OLD.role, 'status', OLD.status); END IF;
    after_state := jsonb_build_object('role', NEW.role, 'status', NEW.status);
  ELSIF TG_TABLE_NAME = 'platform_settings' THEN
    after_state := jsonb_build_object('key', NEW.key, 'version', NEW.version);
  ELSE
    IF why IS NULL THEN RAISE EXCEPTION 'Reason required'; END IF;
    prior := jsonb_build_object('status', OLD.status);
    after_state := jsonb_build_object('status', NEW.status);
    IF TG_TABLE_NAME = 'users' THEN
      INSERT INTO account_status_history(user_id, admin_id, previous_status, new_status, reason, request_id)
        VALUES (NEW.id, actor, OLD.status, NEW.status, why, request);
    ELSE
      shop := NEW.id;
      INSERT INTO business_status_history(business_id, admin_id, previous_status, new_status, reason, request_id)
        VALUES (shop, actor, OLD.status, NEW.status, why, request);
    END IF;
  END IF;

  IF NOT EXISTS (SELECT FROM platform_admins a JOIN users u ON u.id = a.user_id
      WHERE a.status = 'ACTIVE' AND a.revoked_at IS NULL AND u.status = 'ACTIVE' AND a.role = 'SUPER_ADMIN') THEN
    RAISE EXCEPTION 'Last active Super Admin required';
  END IF;
  INSERT INTO admin_audit_logs(admin_id, action, resource_type, resource_id, business_id,
      reason, previous_values, new_values, request_id)
    VALUES (actor, TG_OP, TG_TABLE_NAME, NEW.id, shop, why, prior, after_state, request);
  RETURN NEW;
END $$;

CREATE TRIGGER audit_grant AFTER INSERT OR UPDATE ON platform_admins
  FOR EACH ROW EXECUTE FUNCTION record_admin_change();
CREATE TRIGGER audit_setting AFTER INSERT ON platform_settings
  FOR EACH ROW EXECUTE FUNCTION record_admin_change();
CREATE TRIGGER audit_account AFTER UPDATE OF status ON users
  FOR EACH ROW WHEN (OLD.status <> NEW.status) EXECUTE FUNCTION record_admin_change();
CREATE TRIGGER audit_business AFTER UPDATE OF status ON businesses
  FOR EACH ROW WHEN (OLD.status <> NEW.status) EXECUTE FUNCTION record_admin_change();
COMMIT;
