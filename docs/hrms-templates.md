# HRMS Multi-Template System & Hybrid Page Builder

Staff (`admin` and `super_admin`) can create reusable HRMS page templates at
`/admin/hrms/templates` and assign or customize them on any `/hrms/*` page at
`/admin/hrms/[slug]`.

## Built-In Starter Templates

1. **Enterprise Blueprint (Default)** — Personnel Hub flagship design:
   - Subtle architectural dot-grid gradient backdrop (`max-w-[1140px]`)
   - Split intro + responsive **Hub-and-Spoke System Architecture Blueprint**
     (mobile compact flow `< 640px`, desktop vector SVG `>= 640px`)
   - 2×2 **Capability Pillar Cards** with hover-inverting Lucide icons & colored bullets
   - Dark navy `#0F2544` **Closing Enterprise Banner** with frosted trust pills
   - Always keeps **"One System. Infinite HR Possibilities"** (`RelatedModulesSection`) at the bottom
2. **Classic HRMS (Legacy)** — Matches the original centered hero + alternating bands layout.
3. **Kaizen Teal Brand Showcase** — Full-bleed Kaizen Teal (`#008080`) hero gradient + capability cards + CTA banner.

## Key Workflows

- **Live-Linked Themes:** Editing a shared template's theme colors, hero layout, backdrop pattern, or font family automatically updates every HRMS module linked to that template via `revalidateTag("public-hrms")`.
- **Per-Page Custom Look:** Toggle **"Customize theme for this page only"** on any module to override colors, fonts, or hero style without affecting other pages.
- **Hybrid Freeform Canvas (Option C):** Switch any HRMS page (or template) to **Freeform Canvas** mode for drag-and-drop x/y layout control (reusing the About Us Studio engine). Structured sections are preserved in separate DB columns so switching modes never loses content.
- **Save Design as Template:** Turn any custom HRMS page design into a reusable template in one click.
- **Atomic Saves:** `save_hrms_module_atomic` updates module fields and replaces ordered `hrms_features` in a single Postgres transaction so failed requests never wipe sections.

## Setup & Deployment

1. Run `supabase/migrations/20261201000000_hrms_templates.sql` once in **Supabase Dashboard → SQL Editor**.
2. Run `npm run build` locally to verify zero TypeScript and ESLint errors.
3. Commit and push to Git so Vercel redeploys automatically.
