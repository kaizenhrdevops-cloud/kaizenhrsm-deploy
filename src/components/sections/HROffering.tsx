// src/components/sections/HROffering.tsx
import React from "react";
import Image from "next/image";
import Container from "../layout/Container";
import { typeH2, typeLead } from "../ui/typography";
import DetailedFeatures from "./DetailedFeatures";

const HROffering = () => {
  return (
    <section className="relative py-24 lg:py-32 bg-[#f8fafb] text-[#144d4d] overflow-hidden">
      {/* Decorative bright office & network background image */}
      <Image
        src="/Background Image 02.jpeg"
        alt=""
        aria-hidden="true"
        fill
        sizes="100vw"
        loading="lazy"
        className="object-cover object-center pointer-events-none select-none"
      />

      {/* Subtle edge wash to keep heading & cards crisp across viewports */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-white/35 via-white/10 to-white/35 pointer-events-none"
      />

      <Container className="relative z-10">
        {/* Header block */}
        <div className="text-center mb-14 lg:mb-20">
          <h2 className={`${typeH2} text-[#006666] mb-3`}>
            Our Comprehensive HR Offering
          </h2>
          <div className="w-16 h-[3px] bg-[#007373] mx-auto mb-5 rounded-full" />
          <p className={`${typeLead} text-[#144d4d] max-w-xl mx-auto text-balance`}>
            Complete HR modules designed to streamline your workforce management
          </p>
        </div>

        {/* Module grid */}
        <DetailedFeatures />
      </Container>
    </section>
  );
};

export default HROffering;
