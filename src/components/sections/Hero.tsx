// src/components/sections/Hero.tsx
import React from "react";
import Image from "next/image";
import Container from "../layout/Container";

const Hero = () => {
  return (
    <section className="pt-20 bg-[#006666] overflow-hidden relative">
      <Image
        src="/KaiZenHR_Bg_HeroPage.png"
        alt=""
        aria-hidden="true"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center pointer-events-none select-none"
      />
      <Container className="py-14 sm:py-16 lg:py-20 relative z-10">
        <div className="max-w-6xl mx-auto">
          <Image
            src="/KaiZenHR_img_HeroPage.png"
            alt="KaiZenHR Enterprise Modules — Core HR, Compensation & Benefits, and Strategic HR"
            width={3012}
            height={1271}
            priority
            sizes="(max-width: 1024px) 100vw, 1152px"
            className="w-full h-auto select-none"
          />
        </div>
      </Container>
    </section>
  );
};

export default Hero;
