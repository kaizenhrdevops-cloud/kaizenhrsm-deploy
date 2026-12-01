-- =====================================================================
-- HRMS Multi-Template System + Structured & Freeform Hybrid CMS
-- 100% additive migration: preserves all existing hrms_modules & hrms_features.
-- Matches site_pages security standards (initplan-safe RLS, minimal grants).
-- =====================================================================

-- 1. Create reusable HRMS templates table
CREATE TABLE IF NOT EXISTS "public"."hrms_templates" (
  "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
  "slug" "text" NOT NULL,
  "name" "text" NOT NULL,
  "description" "text" NOT NULL DEFAULT '',
  "mode" "text" NOT NULL DEFAULT 'structured',
  "is_system" boolean NOT NULL DEFAULT false,
  "is_default" boolean NOT NULL DEFAULT false,
  "theme" "jsonb" NOT NULL DEFAULT '{}'::"jsonb",
  "hero_defaults" "jsonb" NOT NULL DEFAULT '{}'::"jsonb",
  "starter_sections" "jsonb" NOT NULL DEFAULT '[]'::"jsonb",
  "freeform_doc" "jsonb",
  "created_by" "uuid" REFERENCES "public"."profiles"("id") ON DELETE SET NULL,
  "updated_by" "uuid" REFERENCES "public"."profiles"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT "now"(),
  "updated_at" timestamp with time zone DEFAULT "now"(),
  CONSTRAINT "hrms_templates_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "hrms_templates_slug_key" UNIQUE ("slug"),
  CONSTRAINT "hrms_templates_mode_check" CHECK (
    "mode" = ANY (ARRAY['structured'::"text", 'freeform'::"text"])
  )
);

CREATE INDEX IF NOT EXISTS "idx_hrms_templates_mode"
  ON "public"."hrms_templates" USING "btree" ("mode");

DROP TRIGGER IF EXISTS "hrms_templates_updated_at" ON "public"."hrms_templates";
CREATE TRIGGER "hrms_templates_updated_at"
  BEFORE UPDATE ON "public"."hrms_templates"
  FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();

ALTER TABLE "public"."hrms_templates" OWNER TO "postgres";
ALTER TABLE "public"."hrms_templates" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view hrms templates" ON "public"."hrms_templates";
CREATE POLICY "Public can view hrms templates"
  ON "public"."hrms_templates"
  FOR SELECT
  TO "anon"
  USING (true);

DROP POLICY IF EXISTS "Staff can manage hrms templates" ON "public"."hrms_templates";
CREATE POLICY "Staff can manage hrms templates"
  ON "public"."hrms_templates"
  TO "authenticated"
  USING (
    EXISTS (
      SELECT 1 FROM "public"."profiles"
      WHERE "profiles"."id" = (select "auth"."uid"())
        AND "profiles"."status" = 'active'::"text"
        AND "profiles"."role" = ANY (ARRAY['admin'::"text", 'super_admin'::"text"])
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "public"."profiles"
      WHERE "profiles"."id" = (select "auth"."uid"())
        AND "profiles"."status" = 'active'::"text"
        AND "profiles"."role" = ANY (ARRAY['admin'::"text", 'super_admin'::"text"])
    )
  );

REVOKE ALL ON TABLE "public"."hrms_templates" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."hrms_templates" TO "anon";
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."hrms_templates" TO "authenticated";
GRANT ALL ON TABLE "public"."hrms_templates" TO "service_role";

-- 2. Additive columns on hrms_modules (existing data stays 100% intact)
ALTER TABLE "public"."hrms_modules"
  ADD COLUMN IF NOT EXISTS "card_image_src" "text" NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "editor_mode" "text" NOT NULL DEFAULT 'structured',
  ADD COLUMN IF NOT EXISTS "template_id" "uuid" REFERENCES "public"."hrms_templates"("id") ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS "use_custom_theme" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "custom_theme" "jsonb",
  ADD COLUMN IF NOT EXISTS "hero_config" "jsonb",
  ADD COLUMN IF NOT EXISTS "freeform_doc" "jsonb";

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "pg_constraint" WHERE "conname" = 'hrms_modules_editor_mode_check'
  ) THEN
    ALTER TABLE "public"."hrms_modules"
      ADD CONSTRAINT "hrms_modules_editor_mode_check"
      CHECK ("editor_mode" = ANY (ARRAY['structured'::"text", 'freeform'::"text"]));
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS "idx_hrms_modules_template_id"
  ON "public"."hrms_modules" USING "btree" ("template_id");

-- 3. Additive columns on hrms_features (existing rows default to 'feature')
ALTER TABLE "public"."hrms_features"
  ADD COLUMN IF NOT EXISTS "section_type" "text" NOT NULL DEFAULT 'feature',
  ADD COLUMN IF NOT EXISTS "subtitle" "text" NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "config" "jsonb" NOT NULL DEFAULT '{}'::"jsonb";

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "pg_constraint" WHERE "conname" = 'hrms_features_section_type_check'
  ) THEN
    ALTER TABLE "public"."hrms_features"
      ADD CONSTRAINT "hrms_features_section_type_check"
      CHECK (
        "section_type" = ANY (ARRAY[
          'feature'::"text",
          'capability_grid'::"text",
          'architecture_diagram'::"text",
          'stats_strip'::"text",
          'closing_banner'::"text",
          'faq'::"text",
          'rich_text'::"text"
        ])
      );
  END IF;
END
$$;

-- Tighten anon grants on hrms_modules & hrms_features to match site_pages
REVOKE ALL ON TABLE "public"."hrms_modules" FROM "anon";
GRANT SELECT ON TABLE "public"."hrms_modules" TO "anon";
REVOKE ALL ON TABLE "public"."hrms_features" FROM "anon";
GRANT SELECT ON TABLE "public"."hrms_features" TO "anon";

-- 4. Atomic module + sections save RPC (prevents half-saved wiped sections)
CREATE OR REPLACE FUNCTION "public"."save_hrms_module_atomic"(
  "p_original_slug" "text",
  "p_slug" "text",
  "p_name" "text",
  "p_tagline" "text",
  "p_image_src" "text",
  "p_card_image_src" "text",
  "p_image_ratio" "text",
  "p_hero_bg" "text",
  "p_nav_description" "text",
  "p_icon_name" "text",
  "p_outro_text" "text",
  "p_status" "text",
  "p_editor_mode" "text",
  "p_template_id" "uuid",
  "p_use_custom_theme" boolean,
  "p_custom_theme" "jsonb",
  "p_hero_config" "jsonb",
  "p_freeform_doc" "jsonb",
  "p_features" "jsonb"
) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET search_path = ''
    AS $$
DECLARE
  feat "jsonb";
  idx INT := 0;
  v_layout "text";
  v_media_type "text";
  v_section_type "text";
BEGIN
  -- 1. Update module metadata (slug rename cascades via FK ON UPDATE CASCADE)
  UPDATE "public"."hrms_modules" SET
    "slug" = "p_slug",
    "name" = "p_name",
    "tagline" = COALESCE("p_tagline", ''),
    "image_src" = COALESCE("p_image_src", ''),
    "card_image_src" = COALESCE("p_card_image_src", ''),
    "image_ratio" = COALESCE(NULLIF("p_image_ratio", ''), '4:1'),
    "hero_bg" = COALESCE(NULLIF("p_hero_bg", ''), 'bg-white'),
    "nav_description" = COALESCE("p_nav_description", ''),
    "icon_name" = COALESCE("p_icon_name", ''),
    "outro_text" = NULLIF("p_outro_text", ''),
    "status" = COALESCE(NULLIF("p_status", ''), 'draft'),
    "editor_mode" = CASE WHEN "p_editor_mode" = 'freeform' THEN 'freeform' ELSE 'structured' END,
    "template_id" = "p_template_id",
    "use_custom_theme" = COALESCE("p_use_custom_theme", false),
    "custom_theme" = "p_custom_theme",
    "hero_config" = "p_hero_config",
    "freeform_doc" = "p_freeform_doc",
    "updated_at" = NOW()
  WHERE "slug" = "p_original_slug";

  IF NOT FOUND THEN
    RAISE EXCEPTION 'HRMS module % not found', "p_original_slug";
  END IF;

  -- 2. Replace structured features atomically inside this same transaction.
  IF "p_features" IS NOT NULL AND jsonb_typeof("p_features") = 'array' THEN
    DELETE FROM "public"."hrms_features" WHERE "module_slug" = "p_slug";

    FOR feat IN SELECT * FROM jsonb_array_elements("p_features")
    LOOP
      v_layout := COALESCE(feat->>'layout', 'center');
      IF v_layout NOT IN ('center', 'left-media', 'right-media', 'full-width') THEN
        v_layout := 'center';
      END IF;

      v_media_type := COALESCE(feat->>'media_type', 'none');
      IF v_media_type NOT IN ('none', 'image', 'video') THEN
        v_media_type := 'none';
      END IF;

      v_section_type := COALESCE(feat->>'section_type', 'feature');
      IF v_section_type NOT IN ('feature', 'capability_grid', 'architecture_diagram', 'stats_strip', 'closing_banner', 'faq', 'rich_text') THEN
        v_section_type := 'feature';
      END IF;

      INSERT INTO "public"."hrms_features" (
        "module_slug", "title", "subtitle", "description", "layout",
        "media_type", "media_src", "media_alt", "bg_color",
        "section_type", "config", "order_index"
      ) VALUES (
        "p_slug",
        COALESCE(feat->>'title', ''),
        COALESCE(feat->>'subtitle', ''),
        COALESCE(feat->>'description', ''),
        v_layout,
        v_media_type,
        COALESCE(feat->>'media_src', ''),
        COALESCE(feat->>'media_alt', ''),
        COALESCE(NULLIF(feat->>'bg_color', ''), 'bg-white'),
        v_section_type,
        COALESCE(feat->'config', '{}'::"jsonb"),
        idx
      );
      idx := idx + 1;
    END LOOP;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION "public"."save_hrms_module_atomic"(
  "text", "text", "text", "text", "text", "text", "text", "text", "text", "text", "text", "text",
  "text", "uuid", boolean, "jsonb", "jsonb", "jsonb", "jsonb"
) FROM "anon", "authenticated", "public";

-- 5. Seed the 3 built-in templates (idempotent; Enterprise Blueprint is the default)
INSERT INTO "public"."hrms_templates" (
  "slug", "name", "description", "mode", "is_system", "is_default",
  "theme", "hero_defaults", "starter_sections"
) VALUES
(
  'enterprise-blueprint',
  'Enterprise Blueprint (Default)',
  'Personnel Hub flagship design: subtle architectural dot-grid backdrop, split narrative + Hub-and-Spoke System Architecture Blueprint, 2x2 capability pillar cards with colored bullets, and dark navy closing banner.',
  'structured',
  true,
  true,
  '{
    "paletteId": "enterprise-navy",
    "heroStyle": "blueprint-split",
    "fontFamily": "inter",
    "backdropPattern": "dots",
    "bgFrom": "#FFFFFF",
    "bgVia": "#F8FAFC",
    "bgTo": "#F1F5F9",
    "headingColor": "#0F2544",
    "accentColor": "#1D4ED8",
    "bodyTextColor": "#475569",
    "eyebrowBg": "#FFFBEB",
    "eyebrowText": "#92400E",
    "eyebrowBorder": "#FCD34D",
    "eyebrowDot": "#F59E0B",
    "closingBannerBg": "#0F2544",
    "closingBannerEyebrow": "#FCD34D",
    "closingBannerText": "#F1F5F9",
    "cardRadius": 16,
    "spacing": "normal",
    "showRelatedModules": true,
    "defaultTrustPills": [
      "Single Source of Truth",
      "Real-Time Cross-Module Sync",
      "Audit-Ready Governance"
    ]
  }'::"jsonb",
  '{
    "eyebrow": "Core HR Foundation",
    "subtitle": "The Core of Your HR System",
    "introHtml": "<p>Centralize and safeguard all employee information in one secure, accessible place—turning fragmented HR records into a structured, reliable operational asset for your entire organization.</p>",
    "secondaryText": "Built for single-office and multi-branch Malaysian enterprises to power downstream HR workflows without manual re-entry.",
    "visualType": "diagram",
    "visualCardTitle": "System Architecture Blueprint",
    "visualCardStatus": "Single Source of Truth"
  }'::"jsonb",
  '[
    {
      "section_type": "capability_grid",
      "title": "", "subtitle": "", "description": "",
      "layout": "center", "media_type": "none", "media_src": "", "media_alt": "",
      "bg_color": "bg-white",
      "config": {
        "columns": 2,
        "cards": [
          {
            "id": "card-1",
            "kicker": "UNIFIED PROFILE",
            "icon": "Contact",
            "accent": "blue",
            "title": "Centralized Employee Records",
            "description": "Personnel Hub ensures that every employee detail—from personal information and statutory identifiers (EPF, SOCSO, EIS, LHDN/PCB) to employment history, job assignments, dependents, and benefits—is captured, organized, and always up to date in one unified profile.",
            "bullets": [
              "Complete lifecycle record from onboarding to offboarding",
              "Statutory identifiers (EPF, SOCSO, EIS, LHDN/PCB) & dependent registry"
            ]
          },
          {
            "id": "card-2",
            "kicker": "DATA GOVERNANCE",
            "icon": "Shield",
            "accent": "amber",
            "title": "Smarter Data Management",
            "description": "With intuitive search, instant workforce reporting, comprehensive audit trails, and role-based access security, HR teams retrieve verified records in seconds and stay continuously ready for statutory compliance.",
            "bullets": [
              "Granular role-based access control (RBAC) & field-level audit trails",
              "Instant search, custom workforce queries & statutory reporting"
            ]
          },
          {
            "id": "card-3",
            "kicker": "ENTERPRISE SCALE",
            "icon": "Building2",
            "accent": "blue",
            "title": "Supporting Growth and Scalability",
            "description": "As your organization evolves, Personnel Hub scales effortlessly alongside your expansion across new branches, subsidiaries, cost centers, departments, and job assignments.",
            "bullets": [
              "Multi-company, multi-branch & multi-cost-center architecture",
              "Preserves full historical continuity across promotions & transfers"
            ]
          },
          {
            "id": "card-4",
            "kicker": "CONNECTED BACKBONE",
            "icon": "Layers",
            "accent": "blue",
            "title": "Foundation for Integration",
            "description": "Because it underpins every other module—Payroll, Leave, Time & Attendance, Training, and Performance Management—Personnel Hub acts as the living backbone of your entire HR ecosystem.",
            "bullets": [
              "Real-time sync to Payroll, Leave, Time, Training & Performance",
              "Trusted workforce intelligence for faster executive decisions"
            ]
          }
        ]
      }
    },
    {
      "section_type": "closing_banner",
      "title": "Built for Enterprise Confidence", "subtitle": "",
      "description": "Gain a trusted, centralized, and future-ready HR foundation designed to manage your most valuable asset—your people.",
      "layout": "center", "media_type": "none", "media_src": "", "media_alt": "",
      "bg_color": "bg-white",
      "config": {
        "eyebrow": "Built for Enterprise Confidence",
        "pills": [
          "Single Source of Truth",
          "Real-Time Cross-Module Sync",
          "Audit-Ready Governance"
        ]
      }
    }
  ]'::"jsonb"
),
(
  'classic-hrms',
  'Classic HRMS (Legacy)',
  'Traditional centered title, full-width hero banner, alternating stacked bands, and closing shaded block.',
  'structured',
  true,
  false,
  '{
    "paletteId": "classic", "heroStyle": "classic-centered", "fontFamily": "geist",
    "backdropPattern": "none", "bgFrom": "#FFFFFF", "bgVia": "#FFFFFF", "bgTo": "#F8FAFC",
    "headingColor": "#111827", "accentColor": "#2563EB", "bodyTextColor": "#4B5563",
    "eyebrowBg": "#EFF6FF", "eyebrowText": "#1D4ED8", "eyebrowBorder": "#BFDBFE", "eyebrowDot": "#2563EB",
    "closingBannerBg": "#0F172A", "closingBannerEyebrow": "#93C5FD", "closingBannerText": "#F8FAFC",
    "cardRadius": 12, "spacing": "normal", "showRelatedModules": true, "defaultTrustPills": []
  }'::"jsonb",
  '{"visualType": "image"}'::"jsonb",
  '[
    {
      "section_type": "feature", "title": "Overview", "subtitle": "",
      "description": "Introduce how this module streamlines daily HR operations.",
      "layout": "center", "media_type": "none", "media_src": "", "media_alt": "",
      "bg_color": "bg-white", "config": {}
    }
  ]'::"jsonb"
),
(
  'kaizen-teal-showcase',
  'Kaizen Teal Brand Showcase',
  'Full-bleed Kaizen Teal brand gradient hero paired with modern capability cards and a conversion CTA banner.',
  'structured',
  true,
  false,
  '{
    "paletteId": "kaizen-teal", "heroStyle": "brand-gradient", "fontFamily": "plus-jakarta",
    "backdropPattern": "grid", "bgFrom": "#FFFFFF", "bgVia": "#F8FAFB", "bgTo": "#F0FDFA",
    "headingColor": "#0F292E", "accentColor": "#008080", "bodyTextColor": "#334155",
    "eyebrowBg": "rgba(255,255,255,0.14)", "eyebrowText": "#CCFBF1",
    "eyebrowBorder": "rgba(255,255,255,0.28)", "eyebrowDot": "#5EEAD4",
    "closingBannerBg": "#0F292E", "closingBannerEyebrow": "#5EEAD4", "closingBannerText": "#F8FAFC",
    "cardRadius": 18, "spacing": "normal", "showRelatedModules": true,
    "defaultTrustPills": ["Malaysian Statutory Ready", "Modular Pick-and-Choose", "28+ Years Proven"]
  }'::"jsonb",
  '{
    "eyebrow": "Kaizen HRMS Module",
    "subtitle": "Built for Modern Malaysian Enterprises",
    "introHtml": "<p>Streamline HR workflows with enterprise-grade reliability, full statutory compliance, and real-time integration across your entire Kaizen HRMS suite.</p>",
    "visualType": "image", "visualCardTitle": "Module Preview", "visualCardStatus": "Enterprise Ready",
    "primaryCtaLabel": "Request a Demo", "primaryCtaHref": "/company/contact-us"
  }'::"jsonb",
  '[
    {
      "section_type": "capability_grid",
      "title": "Key Capabilities", "subtitle": "Everything your HR team needs in one unified workflow.", "description": "",
      "layout": "center", "media_type": "none", "media_src": "", "media_alt": "", "bg_color": "bg-white",
      "config": {
        "columns": 2,
        "cards": [
          {
            "id": "teal-c1", "icon": "ShieldCheck", "accent": "teal",
            "title": "Policy & Statutory Compliance",
            "description": "Built-in compliance rules keep your organization aligned with Malaysian labour regulations.",
            "bullets": ["Automated statutory updates", "Audit-ready approval logs"]
          },
          {
            "id": "teal-c2", "icon": "Zap", "accent": "blue",
            "title": "Seamless Cross-Module Sync",
            "description": "Updates flow instantly across Personnel Hub, Payroll, Leave, and BI Analytics.",
            "bullets": ["Zero manual re-entry", "Real-time reporting visibility"]
          }
        ]
      }
    },
    {
      "section_type": "closing_banner",
      "title": "Ready to modernize your HR operations?", "subtitle": "",
      "description": "Talk with our specialists for a tailored walkthrough of how this module fits into your organization.",
      "layout": "center", "media_type": "none", "media_src": "", "media_alt": "", "bg_color": "bg-white",
      "config": {
        "eyebrow": "Tailored Enterprise Walkthrough",
        "pills": ["No Commitment Demo", "Local Malaysian Support"],
        "ctaLabel": "Contact Us", "ctaHref": "/company/contact-us"
      }
    }
  ]'::"jsonb"
)
ON CONFLICT ("slug") DO NOTHING;
