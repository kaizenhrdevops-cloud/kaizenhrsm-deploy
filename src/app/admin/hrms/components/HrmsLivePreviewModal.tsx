// src/app/admin/hrms/components/HrmsLivePreviewModal.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Monitor, Smartphone, Tablet, X } from "lucide-react";
import {
  HrmsTemplateContent,
  type HrmsPageContentProps,
} from "@/components/layout/HrmsTemplateRenderer";
import Footer from "@/components/layout/Footer";
import { SettingsProvider } from "@/components/layout/SettingsProvider";
import { NavProvider, useNavItems } from "@/components/layout/NavProvider";
import type { PublicSettings } from "@/lib/public-settings";
import type { PublicNavItem } from "@/data/navbar-defaults";

function SimulatedNavbar({ compact }: { compact: boolean }) {
  const navItems = useNavItems();
  return (
    <div className="h-20 px-6 bg-white border-b border-slate-100 flex items-center justify-between select-none pointer-events-none">
      <span className="text-3xl font-bold text-[#008080] tracking-tight">kaizen</span>
      {!compact && (
        <div className="flex items-center gap-5 text-xs font-semibold text-slate-600">
          {navItems.map((item) => (
            <span key={item.key}>{item.label}</span>
          ))}
        </div>
      )}
      <span className="px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-yellow-400 to-yellow-500 text-slate-900">
        Contact Us
      </span>
    </div>
  );
}

export default function HrmsLivePreviewModal({
  isOpen,
  onClose,
  title = "Live HRMS Page Preview",
  publicSettings,
  publicNavItems,
  previewProps,
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  publicSettings: PublicSettings;
  publicNavItems: PublicNavItem[];
  previewProps: Omit<HrmsPageContentProps, "forcedBreakpoint" | "isPreview">;
}) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widthClass =
    device === "desktop"
      ? "w-full max-w-[1440px]"
      : device === "tablet"
        ? "w-[820px] max-w-full"
        : "w-[390px] max-w-full";

  return (
    <SettingsProvider value={publicSettings}>
      <NavProvider value={publicNavItems}>
        <div className="fixed inset-0 z-[9990] bg-slate-950/85 backdrop-blur-sm flex flex-col">
          <div className="h-14 px-5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white shrink-0">
            <span className="text-sm font-semibold truncate">{title}</span>
            <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
              {([
                { id: "desktop", icon: Monitor, label: "Desktop" },
                { id: "tablet", icon: Tablet, label: "Tablet" },
                { id: "mobile", icon: Smartphone, label: "Mobile" },
              ] as const).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDevice(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    device === id ? "bg-blue-600 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Icon size={14} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
            >
              <X size={15} /> Close
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center">
            <div className={`${widthClass} bg-white rounded-xl shadow-2xl overflow-y-auto overflow-x-hidden border border-slate-700`}>
              <SimulatedNavbar compact={device === "mobile"} />
              <div className="pointer-events-auto">
                <HrmsTemplateContent
                  {...previewProps}
                  forcedBreakpoint={device === "mobile" ? "mobile" : "desktop"}
                  isPreview
                />
              </div>
              <div className="pointer-events-none select-none">
                <Footer />
              </div>
            </div>
          </div>
        </div>
      </NavProvider>
    </SettingsProvider>
  );
}
