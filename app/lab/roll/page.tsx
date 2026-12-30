import "@/app/roll.css";
import type { Metadata } from "next";
import { RollApp } from "@/components/roll-app";
import { DemoLauncher } from "@/components/demo-launcher";

export const metadata: Metadata = {
  title: "ROLL — Interactive mobile demo",
  description:
    "Create private local albums, import JPEG/PNG/WebP photos, switch demo contributors, trigger a delayed Reveal, and export an editorial recap PNG.",
};

export default function Page() {
  return (
    <main id="main" tabIndex={-1} className="product-page roll-page">
      <h1 className="sr-only">ROLL shared-album interactive demo</h1>
      <DemoLauncher slug="roll" />
      <div id="app-workspace" tabIndex={-1}>
        <RollApp />
      </div>
    </main>
  );
}
