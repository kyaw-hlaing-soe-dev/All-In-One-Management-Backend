CREATE TYPE "AiFeature" AS ENUM ('MARKETING_ANALYST', 'MARKETING_PLANNER');
CREATE TYPE "AiJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'BLOCKED');
CREATE TYPE "MarketingEvidenceSource" AS ENUM ('USER_SUBMITTED', 'PROVIDER_IMPORTED');
CREATE TYPE "SavedMarketingPlanStatus" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');
CREATE TYPE "PerformancePeriod" AS ENUM ('TODAY', 'WEEK', 'DAYS30', 'MONTH');
CREATE TYPE "PerformanceSource" AS ENUM ('USER_IMPORTED', 'PROVIDER_IMPORTED');

CREATE TABLE "ai_usage_limits" (
    "business_id" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "monthly_request_limit" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_usage_limits_pkey" PRIMARY KEY ("business_id"),
    CONSTRAINT "ai_usage_limits_monthly_request_limit_check" CHECK ("monthly_request_limit" >= 0)
);

CREATE TABLE "ai_usage_periods" (
    "business_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "requests_used" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_usage_periods_pkey" PRIMARY KEY ("business_id", "month"),
    CONSTRAINT "ai_usage_periods_requests_used_check" CHECK ("requests_used" >= 0)
);

CREATE TABLE "ai_jobs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "requested_by" UUID NOT NULL,
    "feature" "AiFeature" NOT NULL,
    "status" "AiJobStatus" NOT NULL DEFAULT 'QUEUED',
    "request" JSONB NOT NULL,
    "result" JSONB,
    "error_code" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(3),
    "finished_at" TIMESTAMPTZ(3),
    CONSTRAINT "ai_jobs_pkey" PRIMARY KEY ("business_id", "id")
);
CREATE INDEX "ai_jobs_business_id_status_created_at_idx" ON "ai_jobs"("business_id", "status", "created_at");

CREATE TABLE "marketing_evidence" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "source" "MarketingEvidenceSource" NOT NULL,
    "source_id" TEXT,
    "source_url" TEXT,
    "title" TEXT,
    "observed_at" TIMESTAMPTZ(3),
    "confidence" DOUBLE PRECISION,
    "metrics" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "marketing_evidence_pkey" PRIMARY KEY ("business_id", "id"),
    CONSTRAINT "marketing_evidence_confidence_check" CHECK ("confidence" IS NULL OR ("confidence" >= 0 AND "confidence" <= 1))
);
CREATE INDEX "marketing_evidence_business_id_job_id_observed_at_idx" ON "marketing_evidence"("business_id", "job_id", "observed_at");

CREATE TABLE "saved_marketing_plans" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "created_by" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "status" "SavedMarketingPlanStatus" NOT NULL DEFAULT 'DRAFT',
    "payload" JSONB NOT NULL,
    "evidence" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_marketing_plans_pkey" PRIMARY KEY ("business_id", "id")
);
CREATE INDEX "saved_marketing_plans_business_id_status_updated_at_idx" ON "saved_marketing_plans"("business_id", "status", "updated_at");

CREATE TABLE "telegram_configurations" (
    "business_id" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "bot_username" TEXT,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "telegram_configurations_pkey" PRIMARY KEY ("business_id")
);

CREATE TABLE "telegram_webhook_receipts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "update_id" BIGINT NOT NULL,
    "update_type" TEXT NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "telegram_webhook_receipts_pkey" PRIMARY KEY ("business_id", "id"),
    CONSTRAINT "telegram_webhook_receipts_update_id_check" CHECK ("update_id" >= 0)
);
CREATE UNIQUE INDEX "telegram_webhook_receipts_business_id_update_id_key" ON "telegram_webhook_receipts"("business_id", "update_id");
CREATE INDEX "telegram_webhook_receipts_business_id_received_at_idx" ON "telegram_webhook_receipts"("business_id", "received_at");

CREATE TABLE "performance_snapshots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "business_id" UUID NOT NULL,
    "period" "PerformancePeriod" NOT NULL,
    "range_start" DATE NOT NULL,
    "range_end" DATE NOT NULL,
    "account_name" TEXT,
    "totals" JSONB NOT NULL,
    "previous" JSONB,
    "daily" JSONB NOT NULL,
    "videos" JSONB NOT NULL,
    "evidence" JSONB,
    "source" "PerformanceSource" NOT NULL DEFAULT 'USER_IMPORTED',
    "observed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "performance_snapshots_pkey" PRIMARY KEY ("business_id", "id"),
    CONSTRAINT "performance_snapshots_date_range_check" CHECK ("range_end" >= "range_start")
);
CREATE INDEX "performance_snapshots_business_id_period_observed_at_idx" ON "performance_snapshots"("business_id", "period", "observed_at");

ALTER TABLE "ai_usage_limits"
  ADD CONSTRAINT "ai_usage_limits_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ai_usage_periods"
  ADD CONSTRAINT "ai_usage_periods_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ai_jobs"
  ADD CONSTRAINT "ai_jobs_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "ai_jobs_business_id_requested_by_fkey"
  FOREIGN KEY ("business_id", "requested_by") REFERENCES "business_members"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "marketing_evidence"
  ADD CONSTRAINT "marketing_evidence_business_id_job_id_fkey"
  FOREIGN KEY ("business_id", "job_id") REFERENCES "ai_jobs"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "saved_marketing_plans"
  ADD CONSTRAINT "saved_marketing_plans_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "saved_marketing_plans_business_id_created_by_fkey"
  FOREIGN KEY ("business_id", "created_by") REFERENCES "business_members"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "telegram_configurations"
  ADD CONSTRAINT "telegram_configurations_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "telegram_webhook_receipts"
  ADD CONSTRAINT "telegram_webhook_receipts_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "performance_snapshots"
  ADD CONSTRAINT "performance_snapshots_business_id_fkey"
  FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ai_usage_limits" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ai_usage_periods" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ai_jobs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "marketing_evidence" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "saved_marketing_plans" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "telegram_configurations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "telegram_webhook_receipts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "performance_snapshots" ENABLE ROW LEVEL SECURITY;
