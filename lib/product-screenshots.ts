import type {Project} from '@/lib/site';
export type ScreenshotAsset = {src:string; width:number; height:number; alt:string};
export const productScreenshots: Record<Project['slug'], {desktop:ScreenshotAsset; mobile:ScreenshotAsset}> = {
 'clarity-ai': {
  desktop:{src:'/product-previews/clarity-ai-dark-desktop.webp',width:2480,height:1716,alt:'Dark Clarity AI evidence-search response beside its matching source, highlighted passage, citation and save controls. The quoted notes are explicitly fictional demo content.'},
  mobile:{src:'/product-previews/clarity-ai-dark-mobile.webp',width:716,height:1776,alt:'Dark Clarity AI mobile source excerpt with the supporting passage highlighted and full source disclosure. Fictional demonstration notes.'}
 },
 transitflow:{
  desktop:{src:'/product-previews/transitflow-stops-desktop.webp',width:2880,height:1746,alt:'TransitFlow published-route map beside selected Blacksburg stops, their identifiers, and date and departure-time controls. Published schedules, not live tracking.'},
  mobile:{src:'/product-previews/transitflow-mobile.webp',width:750,height:1626,alt:'TransitFlow mobile map and scheduled route comparison with transfer details. Synthetic sample scenario, not valid for travel.'}
 },
 muse:{
  desktop:{src:'/product-previews/muse-desktop.webp',width:1414,height:1058,alt:'Muse canvas with four complete visual references and a written direction arranged on a dotted board.'},
  mobile:{src:'/product-previews/muse-mobile.webp',width:686,height:1328,alt:'Muse mobile image details showing the complete Afternoon light photograph, source credit, tags and Save to a board action. Third-party sample photography.'}
 },
 exposure:{
  desktop:{src:'/product-previews/exposure-desktop.webp',width:2880,height:2032,alt:'Exposure photo library showing six complete street photographs with selection and favorite controls. Third-party sample photography.'},
  mobile:{src:'/product-previews/exposure-mobile.webp',width:750,height:1280,alt:'Exposure mobile review with the complete street photograph, previous and next controls, favorite, fit, rating and delivery actions. Third-party sample photography.'}
 }
};
