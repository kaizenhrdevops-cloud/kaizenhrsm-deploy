// src/app/admin/hrms/[slug]/page.tsx
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicSettings } from "@/lib/public-settings";
import { getPublicNavItems } from "@/lib/nav-items";
import { DEFAULT_NAV_ITEMS } from "@/data/navbar-defaults";
import { buildTokenContext } from "@/data/about-us-defaults";
import { getHrmsModule, getHrmsModules } from "../actions";
import { getHrmsTemplates } from "../templates/actions";
import HrmsEditor from "./hrms-editor";

export const dynamic = "force-dynamic";

export default async function HrmsEditPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [modRes, tplsRes, allModsRes, publicSettings, publicNavItems] = await Promise.all([
    getHrmsModule(slug),
    getHrmsTemplates(),
    getHrmsModules(),
    getPublicSettings().catch(() => ({})),
    getPublicNavItems().catch(() => DEFAULT_NAV_ITEMS),
  ]);

  if (!modRes.module) {
    return (
      <div className="space-y-4">
        <Link href="/admin/hrms" className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline">
          <ArrowLeft size={16} /> Back to modules
        </Link>
        <div className="p-4 text-red-500">Error: {modRes.message}</div>
      </div>
    );
  }

  const previewRelated = allModsRes.modules
    .filter((m) => m.status === "published" && m.slug !== slug)
    .slice(0, 4)
    .map((m) => ({
      name: m.name,
      description: m.tagline,
      link: `/hrms/${m.slug}`,
      imageSrc: m.image_src || "",
    }));

  return (
    <div className="space-y-5">
      <Link href="/admin/hrms" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
        <ArrowLeft size={16} /> Back to HRMS Modules
      </Link>
      <HrmsEditor
        initialModule={modRes.module}
        initialFeatures={modRes.features}
        initialTemplates={tplsRes.templates}
        tokenCtx={buildTokenContext(publicSettings)}
        publicSettings={publicSettings}
        publicNavItems={publicNavItems}
        previewRelated={previewRelated}
      />
    </div>
  );
}
