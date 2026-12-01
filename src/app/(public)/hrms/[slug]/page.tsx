// src/app/(public)/hrms/[slug]/page.tsx
import { notFound } from "next/navigation";
import HrmsTemplateRenderer from "@/components/layout/HrmsTemplateRenderer";
import {
  getAllPublishedHrmsSlugs,
  getPublishedHrmsModuleBundle,
} from "@/lib/hrms-public";
import { getPublicSettings } from "@/lib/public-settings";
import { buildTokenContext } from "@/data/about-us-defaults";

// ISR 1hr + instant invalidation via revalidateTag(PUBLIC_HRMS_TAG) on admin save.
export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await getAllPublishedHrmsSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = await getPublishedHrmsModuleBundle(slug);

  if (!bundle) return { title: "HRMS Module | KaizenHR" };

  return {
    title: `${bundle.module.name} | KaizenHR`,
    description: bundle.module.tagline || undefined,
    openGraph: {
      title: `${bundle.module.name} | KaizenHR`,
      description: bundle.module.tagline || undefined,
      images: bundle.module.image_src ? [bundle.module.image_src] : [],
    },
  };
}

export default async function HrmsModulePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [bundle, settings] = await Promise.all([
    getPublishedHrmsModuleBundle(slug),
    getPublicSettings().catch(() => ({})),
  ]);

  if (!bundle) notFound();

  const tokenCtx = buildTokenContext(settings);

  return (
    <HrmsTemplateRenderer
      module={bundle.module}
      theme={bundle.theme}
      sections={bundle.sections}
      relatedModules={bundle.relatedModules}
      tokenCtx={tokenCtx}
    />
  );
}
