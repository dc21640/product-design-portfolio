import Image from 'next/image';
import Link from 'next/link';
import type {ScreenshotAsset} from '@/lib/product-screenshots';

/** Natural image dimensions reserve space; mobile captures retain legible interface detail. */
export function ProductScreenshot({desktop,mobile,sizes='(max-width: 800px) 90vw, 1100px',inspectable=true,caseStudyHref}:{desktop:ScreenshotAsset;mobile?:ScreenshotAsset;sizes?:string;inspectable?:boolean;caseStudyHref?:string}) {
 return <div className="product-screenshot">{[desktop,...(mobile?[mobile]:[])].map((asset,index)=><div key={asset.src} className={mobile?(index?'screenshot-mobile':'screenshot-desktop'):'screenshot-single'}>
  {caseStudyHref?<Link href={caseStudyHref} className="screenshot-case-link"><Image src={asset.src} width={asset.width} height={asset.height} sizes={index?'(max-width: 620px) 90vw, 390px':sizes} alt={asset.alt}/></Link>:<Image src={asset.src} width={asset.width} height={asset.height} sizes={index?'(max-width: 620px) 90vw, 390px':sizes} alt={asset.alt}/>}
  {inspectable&&<a className="screenshot-inspect" href={asset.src} target="_blank" rel="noopener noreferrer" aria-label={`View full-size screenshot in a new tab: ${asset.alt}`}>View full-size screenshot <span aria-hidden="true">↗</span></a>}
 </div>)}</div>;
}
