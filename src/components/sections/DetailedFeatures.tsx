// src/components/sections/DetailedFeatures.tsx
"use client";

import React from "react";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { typeSmall } from "../ui/typography";
import { useHrmsSubmenus } from "../layout/navbar/useHrmsSubmenus";

const DetailedFeatures = () => {
  const modules = useHrmsSubmenus();

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-3.5">
      {modules.map((module, index) => {
        const IconComponent = module.icon || LayoutGrid;
        return (
          <Link
            href={module.path}
            key={module.path || index}
            aria-label={`Explore ${module.name}`}
            className="group flex items-center gap-3 px-4 py-3.5 rounded-lg bg-gradient-to-br from-[#007b7b] to-[#006969] border border-[#005c5c]/40 shadow-md shadow-teal-950/15 hover:from-[#006f6f] hover:to-[#005b5b] hover:shadow-lg hover:shadow-teal-950/20 hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-yellow-400 focus-visible:ring-offset-2"
          >
            <div className="w-9 h-9 rounded-md bg-white/15 group-hover:bg-white/20 flex items-center justify-center shrink-0 text-white/95 group-hover:text-yellow-300 transition-colors duration-200">
              <IconComponent size={18} strokeWidth={1.7} aria-hidden="true" />
            </div>
            <span className={`${typeSmall} font-medium text-white transition-colors duration-200`}>
              {module.name}
            </span>
          </Link>
        );
      })}
    </div>
  );
};

export default DetailedFeatures;
