import type { Metadata } from "next";
import HrChecklistClient from "./HrChecklistClient";

export const metadata: Metadata = {
  title: "HR Modules Checklist | KaizenHR",
  description:
    "Download the KaizenHR comprehensive HR modules checklist PDF for your organization.",
};

export default function HrChecklistPage() {
  return <HrChecklistClient />;
}
