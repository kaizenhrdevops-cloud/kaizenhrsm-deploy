// src/components/layout/PublicDotBackdrop.tsx
"use client";

import React from "react";
import { usePathname } from "next/navigation";

/**
 * Applies the architectural dot-grid backdrop across all public client-site
 * routes except the landing page ("/"). Mounted once in (public)/layout.tsx.
 */
export default function PublicDotBackdrop({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLandingPage = pathname === "/";

  if (isLandingPage) {
    return <>{children}</>;
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-white via-slate-50/70 to-slate-100/80 text-slate-900">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-dot-grid opacity-45"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
