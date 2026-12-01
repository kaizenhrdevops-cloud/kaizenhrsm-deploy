# Navbar Management

Super admins can manage the 6 canonical top-level public navbar items at `/admin/navigation`.

## Managed Items
1. `HRMS` (Dropdown — synced with Footer **HRMS** section)
2. `Resources` (Dropdown — synced with Footer **Resources** section)
3. `Blog & Articles` (Link: `/resources/blog-articles`)
4. `Developments` (Link: `/company/developments`)
5. `Careers` (Link: `/company/careers`)
6. `Company` (Dropdown — synced with Footer **Company** section)

The yellow **Contact Us** CTA button stays pinned on the right side of the navbar. Adding new menus is intentionally disabled across UI, server actions, RLS, SQL grants, and database `CHECK` constraints.

## Features
- **Reposition Left / Right (`←` / `→`):** Changes desktop navbar order, mobile menu order, and relative order of synced Footer columns (`Resources` / `Company`).
- **Inline Rename:** Rename any menu item (1–40 characters). Renamed headings also update in the synced Footer sections.
- **Hide / Show:** Immediately hides or restores a menu on the Desktop Navbar, Mobile Menu, and synced Footer section without deleting it.
- **Delete with 3-Step Verification → 30-Day Bin:**
  - Step 1: Impact review (Desktop Navbar, Mobile Menu, Footer, and no-recreate warning)
  - Step 2: Dual acknowledgement checkboxes
  - Step 3: Exact menu name confirmation (verified on both client and server)
  - Deleted items remain in the **Bin** tab for 30 days and can be **Restored** before expiration.
- **Automatic 30-Day Bin Cleanup:** Handled daily by the Vercel Cron job at `/api/cron/process-newsletter` (`0 1 * * *` in `vercel.json`) via `cleanupDeletedNavItems()`, plus opportunistic expiration checks in `/admin/navigation`.
- **Audit Logging:** Every reorder, rename, hide/show, soft delete, restore, permanent delete, and auto-purge event is recorded in `admin_audit_log`.

## Setup
1. Run `supabase/migrations/20261126000000_navbar_management.sql` in **Supabase Dashboard → SQL Editor**.
2. Push your code changes to Git so Vercel redeploys automatically.
3. Log in as a `super_admin` and open **System → Navigation** (`/admin/navigation`).
