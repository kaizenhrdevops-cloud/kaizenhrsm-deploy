-- =====================================================================
-- HRMS Draft Staging & Autosave Support (matches posts draft_* safety)
-- 100% additive migration: keeps all existing hrms_modules live data intact.
-- =====================================================================

ALTER TABLE "public"."hrms_modules"
  ADD COLUMN IF NOT EXISTS "draft_snapshot" "jsonb",
  ADD COLUMN IF NOT EXISTS "has_unpublished_changes" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "last_autosaved_at" timestamp with time zone;
