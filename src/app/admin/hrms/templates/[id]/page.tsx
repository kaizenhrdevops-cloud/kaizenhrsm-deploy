// src/app/admin/hrms/templates/[id]/page.tsx
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicSettings } from "@/lib/public-settings";
import { getPublicNavItems } from "@/lib/nav-items";
import { DEFAULT_NAV_ITEMS } from "@/data/navbar-defaults";
import { buildTokenContext } from "@/data/about-us-defaults";
import { getHrmsModules } from "../../actions";
import { getHrmsTemplateById } from "../actions";
import TemplateEditor from "./template-editor";

export const dynamic = "force-dynamic";

export default async function HrmsTemplateEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [tplRes, modRes, publicSettings, publicNavItems] = await Promise.all([
    getHrmsTemplateById(id),
    getHrmsModules(),
    getPublicSettings().catch(() => ({})),
    getPublicNavItems().catch(() => DEFAULT_NAV_ITEMS),
  ]);

  if (!tplRes.success || !tplRes.template) {
    return (
      <div className="space-y-4">
        <Link href="/admin/hrms/templates" className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline">
          <ArrowLeft size={16} /> Back to templates
        </Link>
        <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
          {tplRes.message || "Template not found."}
        </div>
      </div>
    );
  }

  const sampleRelated = modRes.modules
    .filter((m) => m.status === "published")
    .slice(0, 4)
    .map((m) => ({
      name: m.name,
      description: m.tagline,
      link: `/hrms/${m.slug}`,
      imageSrc: m.image_src || "",
    }));

  return (
    <div className="space-y-5">
      <Link href="/admin/hrms/templates" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
        <ArrowLeft size={16} /> Back to Page Templates
      </Link>

      <TemplateEditor
        initialTemplate={tplRes.template}
        usageCount={tplRes.usageCount}
        tokenCtx={buildTokenContext(publicSettings)}
        publicSettings={publicSettings}
        publicNavItems={publicNavItems}
        sampleRelated={sampleRelated}
      />
    </div>
  );
}
