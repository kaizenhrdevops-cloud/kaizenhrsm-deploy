-- Refresh the seeded Enterprise Blueprint (Default) starter cards with the
-- numbered kicker labels, richer copy, and icons used by the flagship design.
-- Safe to re-run: only touches the starter_sections of one system template.

UPDATE "public"."hrms_templates"
SET "starter_sections" = jsonb_set(
  "starter_sections",
  '{0,config,cards}',
  '[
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
  ]'::"jsonb"
)
WHERE "slug" = 'enterprise-blueprint';
