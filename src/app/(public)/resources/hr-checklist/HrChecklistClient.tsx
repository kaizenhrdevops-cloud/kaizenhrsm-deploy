"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle,
  CheckSquare,
  Download,
  FileDown,
  FileText,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactForm, {
  type ContactSubmitResult,
  type SubmitStatus,
} from "@/components/forms/ContactForm";
import {
  HR_CHECKLIST_PDF_FILENAME,
  HR_CHECKLIST_PDF_PATH,
} from "@/lib/hr-checklist";
import {
  typeBody,
  typeDisplay,
  typeH2,
  typeH3,
  typeLead,
  typeSmall,
} from "@/components/ui/typography";

const CHECKLIST_HIGHLIGHTS = [
  {
    icon: CheckSquare,
    title: "Complete HR Module Coverage",
    description:
      "Evaluate core HR capabilities from Personnel Hub and Payroll to Leave, Claims, Time & Attendance, and Performance.",
  },
  {
    icon: FileText,
    title: "Instant PDF Download",
    description:
      "Your PDF checklist downloads automatically right after you submit the form, with a copy sent to your email.",
  },
  {
    icon: ShieldCheck,
    title: "Built for Growing Teams",
    description:
      "Structured to help HR leaders and decision-makers align compliance, reporting, and employee self-service.",
  },
];

function triggerPdfDownload(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function HrChecklistClient() {
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>({
    type: null,
    message: "",
  });
  const [downloadReady, setDownloadReady] = useState<{
    url: string;
    filename: string;
  } | null>(null);

  const handleChecklistSuccess = (result: ContactSubmitResult) => {
    const url = result.downloadUrl || HR_CHECKLIST_PDF_PATH;
    const filename = result.downloadFilename || HR_CHECKLIST_PDF_FILENAME;
    setDownloadReady({ url, filename });
    triggerPdfDownload(url, filename);
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main>
        <div className="border-b border-slate-200/70">
          <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-center px-4 pb-12 pt-[calc(80px+3.5rem)] text-center sm:px-6 md:pb-14 md:pt-[calc(80px+4.5rem)] lg:px-8">
            <h1 className={`${typeDisplay} mb-5 text-[#0F2544]`}>
              HR Modules Checklist
            </h1>
            <p className={`${typeLead} max-w-3xl text-slate-600`}>
              Download our comprehensive HR checklist to benchmark your current
              processes and plan the right HRMS modules for your organization.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 md:pb-24 md:pt-16 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-8 lg:sticky lg:top-28">
              <div>
                <h2 className={`${typeH2} mb-4 text-gray-900`}>
                  What You&apos;ll Get
                </h2>
                <p className={`${typeLead} max-w-md text-gray-600`}>
                  Complete the short form to unlock and automatically download
                  the HR Checklist PDF.
                </p>
              </div>

              <div className="space-y-4">
                {CHECKLIST_HIGHLIGHTS.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-5 rounded-2xl border border-[#F1F5FA] bg-white p-5 shadow-sm"
                  >
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-[#008080]/10 text-[#008080]">
                      <item.icon className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className={`${typeH3} mb-1 text-gray-900`}>
                        {item.title}
                      </h3>
                      <p className={`${typeSmall} text-gray-600`}>
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10 overflow-hidden rounded-3xl border border-[#F1F5FA] bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 md:p-10">
              <div className="mb-8 flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-[#008080]/10 text-[#008080]">
                  <FileDown className="h-5 w-5" />
                </div>
                <div>
                  <h2 className={`${typeH2} mb-1 text-gray-900`}>
                    Download HR Checklist
                  </h2>
                  <p className={`${typeBody} text-gray-600`}>
                    Fill out your details below and your PDF will download
                    automatically.
                  </p>
                </div>
              </div>

              {submitStatus.type && (
                <div
                  role={submitStatus.type === "success" ? "status" : "alert"}
                  className={`mb-6 rounded-xl border p-4 ${
                    submitStatus.type === "success"
                      ? "border-[#008080]/30 bg-[#008080]/10"
                      : "border-red-200 bg-red-50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {submitStatus.type === "success" ? (
                      <CheckCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-[#008080]" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-red-600" />
                    )}
                    <div className="flex-1">
                      <p
                        className={`${typeBody} font-medium ${
                          submitStatus.type === "success"
                            ? "text-[#006060]"
                            : "text-red-800"
                        }`}
                      >
                        {submitStatus.message}
                      </p>

                      {submitStatus.type === "success" && downloadReady && (
                        <a
                          href={downloadReady.url}
                          download={downloadReady.filename}
                          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#008080] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006666]"
                        >
                          <Download className="h-4 w-4" />
                          Download PDF Again
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <ContactForm
                submissionType="hr-checklist"
                hideMessage
                companySizeLabel="No. of Employees"
                submitLabel="Send & Download PDF"
                submittingLabel="Sending..."
                successMessage="Thank you! Your details have been sent and your HR Checklist PDF download has started."
                onStatus={(status) => {
                  if (status.type === "error" || status.type === null) {
                    setDownloadReady(null);
                  }
                  setSubmitStatus(status);
                }}
                onSuccess={handleChecklistSuccess}
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
