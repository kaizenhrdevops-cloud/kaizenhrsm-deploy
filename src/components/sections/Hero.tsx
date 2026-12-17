// src/components/sections/Hero.tsx
import React from "react";
import Link from "next/link";
import Container from "../layout/Container";
import { Star } from "lucide-react";
import { getPublicSettings } from "@/lib/public-settings";
import { typeDisplay, typeLead } from "../ui/typography";
import HeroVideoFacade from "./HeroVideoFacade";

function isSettingTrue(value: unknown): boolean {
  return value === "true" || value === true || value === '"true"';
}

const Hero = async () => {
  // Fetch settings
  const settings = await getPublicSettings();

  const isVideoHidden = isSettingTrue(settings.home_hero_video_hidden);

  // Get the base video URL / ID
  const rawUrl =
    settings.home_hero_video_id || "https://www.youtube.com/embed/p4-USNtPYrY";

  return (
    <section className="pt-20 bg-gradient-to-br from-[#008080] to-[#006666] text-white overflow-hidden relative">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/10 pointer-events-none"
      />
      {isVideoHidden && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(65%_65%_at_50%_15%,rgba(255,255,255,0.11),transparent)] pointer-events-none"
        />
      )}
      <Container
        className={
          isVideoHidden
            ? "py-20 sm:py-24 lg:py-28 relative z-10"
            : "py-16 lg:py-20 relative z-10"
        }
      >
        <div
          className={
            isVideoHidden
              ? "max-w-3xl mx-auto text-center flex flex-col items-center"
              : "grid grid-cols-1 lg:grid-cols-2 gap-12 items-center"
          }
        >
          <div
            className={
              isVideoHidden
                ? "flex flex-col items-center text-center"
                : "space-y-6"
            }
          >
            <div
              className={
                isVideoHidden
                  ? "inline-flex items-center gap-2 bg-yellow-400 text-slate-950 px-4 py-1.5 rounded-full text-sm font-semibold shadow-sm"
                  : "inline-flex items-center gap-2 bg-yellow-400 text-black px-4 py-2 rounded-full text-sm font-medium"
              }
            >
              <Star className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Malaysia&apos;s Tier 1 Enterprise HR Solution</span>
            </div>

            <h1
              className={
                isVideoHidden
                  ? "mt-6 text-[clamp(2.5rem,1.75rem+2.5vw,3.75rem)] font-extrabold tracking-tight leading-[1.08] text-white text-balance"
                  : typeDisplay
              }
            >
              Kaizen HRMS
            </h1>

            <h2
              className={
                isVideoHidden
                  ? "mt-4 max-w-2xl text-[clamp(1.125rem,0.95rem+0.6vw,1.5rem)] font-semibold tracking-tight leading-snug text-teal-50 text-balance"
                  : `${typeLead} opacity-90`
              }
            >
              Elevate your HR. Backed by 28 Years of track record and best
              practices.
            </h2>

            {isVideoHidden && (
              <div
                aria-hidden="true"
                className="w-16 h-[3px] bg-yellow-400/90 rounded-full my-6"
              />
            )}

            <p
              className={
                isVideoHidden
                  ? "max-w-2xl text-base md:text-lg leading-relaxed text-white/90 text-pretty"
                  : `${typeLead} text-white/90`
              }
            >
              Backed by 28 years of proven best practice, our all-in-one HR
              solution delivers unmatched depth, coverage, and reliability.
              Explore our extensive solution offerings, you&apos;ll agree
              we&apos;re Malaysia&apos;s most complete and comprehensive HR
              system.
            </p>

            <div
              className={
                isVideoHidden
                  ? "mt-9 flex flex-col sm:flex-row justify-center gap-4"
                  : "flex flex-col sm:flex-row gap-4"
              }
            >
              <Link
                href="/company/contact-us"
                className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 px-7 py-2.5 rounded-full text-sm sm:text-base font-semibold text-center text-balance transition-all duration-200 transform hover:scale-[1.02] shadow-lg shadow-black/15 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yellow-300/60"
              >
                Get in Touch for a Free, No-Obligation Payroll Trial Run with
                Your Data
              </Link>
            </div>
          </div>

          {!isVideoHidden && (
            <div className="relative">
              <div className="relative z-10">
                <HeroVideoFacade rawUrlOrId={rawUrl} />
              </div>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
};

export default Hero;
