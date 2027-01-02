import "leaflet/dist/leaflet.css";
import "@/app/transitflow.css";
import type { Metadata } from "next";
import { TransitMap } from "@/components/transit-map";
import { AppGuide } from "@/components/app-guide";
export const metadata: Metadata = {
  title: "TransitFlow — Interactive app",
  description: "Scheduled Blacksburg Transit trip planner built on published GTFS feeds with OpenStreetMap and a clearly labeled sample fallback.",
};
export default function Page() {
  return <main id="main" tabIndex={-1} className="product-page"><h1 className="sr-only">TransitFlow trip planner</h1><AppGuide slug="transitflow"/><div id="app-workspace" tabIndex={-1}><TransitMap/></div></main>;
}
