import type { Metadata } from "next";
import { FiveActCaseStudy } from "@/components/five-act-case-study";

export const metadata: Metadata = {
  title: "ROLL — Product design case study",
  description:
    "Private, photo-first collaborative albums with an interactive browser-local demo, delayed Reveal experience, and editorial recaps.",
};

export default function RollProjectPage() {
  return <FiveActCaseStudy slug="roll" />;
}
