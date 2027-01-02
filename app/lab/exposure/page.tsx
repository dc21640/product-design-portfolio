import "@/app/exposure.css";
import type { Metadata } from "next";
import { ExposureApp } from "@/components/exposure-app";
import { AppGuide } from "@/components/app-guide";
export const metadata: Metadata = {
  title: "Exposure — Interactive app",
  description:
    "Browser-local photography culling, proofing, and delivery app with Web Worker thumbnails, EXIF reading, 4-up synced compare, and byte-identical ZIP export.",
};
export default function Page() {
  return <main id="main" tabIndex={-1} className="product-page"><h1 className="sr-only">Exposure photo selection</h1><AppGuide slug="exposure"/><div id="app-workspace" tabIndex={-1}><ExposureApp/></div></main>;
}
