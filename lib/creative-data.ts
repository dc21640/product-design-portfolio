export type Visual = {
  id: string;
  title: string;
  src: string;
  category: 'Photography' | 'Typography' | 'Textures' | 'Form';
  tags: string[];
  origin: 'sample' | 'upload';
  credit: string;
  width?:number; height?:number;
};

// Bundled authored graphics and licensed editorial references. See docs/IMAGE-CREDITS.md.
const legacyVisuals: Visual[] = [
  { id:'poster-01', title:'Studies in motion', src:'/demo-media/poster-01.jpg',width:800,height:1000, category:'Typography', tags:['shape','green','editorial'], origin:'sample', credit:'Original composition for this prototype' },
  { id:'photo-coffee', title:'The morning ritual', src:'/demo-media/photo-coffee.jpg',width:600,height:400, category:'Photography', tags:['warm','ritual','still life'], origin:'sample', credit:'scikit-image sample photograph' },
  { id:'poster-02', title:'After light', src:'/demo-media/poster-02.jpg',width:800,height:1000, category:'Typography', tags:['coral','rhythm','type'], origin:'sample', credit:'Original composition for this prototype' },
  { id:'photo-astronaut', title:'Portrait in color', src:'/demo-media/photo-astronaut.jpg',width:512,height:512, category:'Photography', tags:['portrait','space','color'], origin:'sample', credit:'NASA / scikit-image sample photograph' },
  { id:'poster-03', title:'Still / here', src:'/demo-media/poster-03.jpg',width:800,height:1000, category:'Form', tags:['blue','lines','geometry'], origin:'sample', credit:'Original composition for this prototype' },
  { id:'photo-brick', title:'The surface of things', src:'/demo-media/photo-brick.jpg',width:740,height:850, category:'Textures', tags:['material','pattern','neutral'], origin:'sample', credit:'scikit-image sample texture' },
  { id:'poster-04', title:'Imperfect systems', src:'/demo-media/poster-04.jpg',width:800,height:1000, category:'Form', tags:['lavender','geometry','pattern'], origin:'sample', credit:'Original composition for this prototype' },
  { id:'photo-cat', title:'Soft company', src:'/demo-media/photo-cat.jpg',width:451,height:300, category:'Photography', tags:['portrait','warm','animal'], origin:'sample', credit:'scikit-image sample photograph' },
  { id:'poster-05', title:'Matter & meaning', src:'/demo-media/poster-05.jpg',width:800,height:1000, category:'Typography', tags:['olive','type','composition'], origin:'sample', credit:'Original composition for this prototype' },
  { id:'photo-rocket', title:'Above the atmosphere', src:'/demo-media/photo-rocket.jpg',width:640,height:427, category:'Photography', tags:['space','blue','technology'], origin:'sample', credit:'NASA / scikit-image sample photograph' },
  { id:'poster-06', title:'Perspective', src:'/demo-media/poster-06.jpg',width:800,height:1000, category:'Form', tags:['coral','circles','study'], origin:'sample', credit:'Original composition for this prototype' },
  { id:'photo-grass', title:'Field texture', src:'/demo-media/photo-grass.jpg',width:740,height:850, category:'Textures', tags:['green','organic','texture'], origin:'sample', credit:'scikit-image sample texture' },
  { id:'photo-hubble', title:'A field of stars', src:'/demo-media/photo-hubble.jpg',width:730,height:830, category:'Photography', tags:['cosmos','dark','scale'], origin:'sample', credit:'NASA / scikit-image sample photograph' },
  { id:'photo-camera', title:'Seeing in monochrome', src:'/demo-media/photo-camera.jpg',width:740,height:850, category:'Photography', tags:['black and white','photography','analog'], origin:'sample', credit:'scikit-image sample photograph' },
  { id:'photo-color', title:'Color theory', src:'/demo-media/photo-color.jpg',width:371,height:370, category:'Form', tags:['color','spectrum','reference'], origin:'sample', credit:'scikit-image sample illustration' },
];

export const editorialVisuals: Visual[] = [
  {id:'street-1',title:'Afternoon light',src:'/editorial/street-1.jpg',width:1400,height:933,category:'Photography',tags:['street','light','shadow'],origin:'sample',credit:'Shimon Aoki / Unsplash · POTR4so7Nw4'},
  {id:'street-2',title:'Asakusa at dusk',src:'/editorial/street-2.jpg',width:1400,height:933,category:'Photography',tags:['street','dusk','people'],origin:'sample',credit:'ayumi kubo / Unsplash · ZVth5NPP2MA'},
  {id:'street-3',title:'City in layers',src:'/editorial/street-3.jpg',width:1400,height:933,category:'Photography',tags:['architecture','street','lines'],origin:'sample',credit:'ayumi kubo / Unsplash · o6j1rU7ZsJE'},
  {id:'street-4',title:'After hours',src:'/editorial/street-4.jpg',width:1400,height:933,category:'Photography',tags:['night','street','light'],origin:'sample',credit:'ayumi kubo / Unsplash · z3ebXjV_my8'},
  {id:'street-5',title:'The flower shop',src:'/editorial/street-5.jpg',width:1400,height:933,category:'Photography',tags:['street','lifestyle','dusk'],origin:'sample',credit:'ayumi kubo / Unsplash · Pjt6N69Z8ds'},
  {id:'street-6',title:'A quiet commute',src:'/editorial/street-6.jpg',width:1400,height:933,category:'Photography',tags:['walking','street','spring'],origin:'sample',credit:'ayumi kubo / Unsplash · LTrOEi8EBj8'},
];
export const seedVisuals: Visual[] = [...editorialVisuals.slice(0,2), ...legacyVisuals.filter(v=>!['photo-astronaut','photo-rocket','photo-cat','photo-hubble'].includes(v.id)), ...editorialVisuals.slice(2)];
export const archivedVisuals = legacyVisuals;

export type BoardItem =
  | {id:string; kind:'visual'; visualId:string; x:number; y:number; width?:number; rotation?:number}
  | {id:string; kind:'note'; text:string; color:'yellow'|'pink'|'blue'; x:number; y:number; width?:number; height?:number; rotation?:number};
export type MuseBoard = {id:string; name:string; description:string; items:BoardItem[]; createdAt:number; updatedAt?:number};
export const seedBoards: MuseBoard[] = [
  {id:'board-textures', name:'Quiet structures', description:'Material, negative space and considered form.', createdAt:Date.UTC(2026,9,14), updatedAt:Date.UTC(2026,9,14), items:[
    {id:'i-01',kind:'visual',visualId:'photo-brick',x:50,y:75},
    {id:'i-02',kind:'visual',visualId:'poster-05',x:325,y:70},
    {id:'i-03',kind:'visual',visualId:'photo-grass',x:620,y:96},
    {id:'i-04',kind:'note',text:'What if the interface felt more like a well-loved book than a dashboard?',color:'yellow',x:365,y:396},
    {id:'i-05',kind:'visual',visualId:'poster-03',x:98,y:396},
  ]},
  {id:'board-light', name:'Light & perspective', description:'Color, imagery and moments worth keeping.', createdAt:Date.UTC(2026,9,27), updatedAt:Date.UTC(2026,9,27), items:[
    {id:'i-06',kind:'visual',visualId:'photo-coffee',x:58,y:68},
    {id:'i-07',kind:'visual',visualId:'poster-02',x:333,y:106},
    {id:'i-08',kind:'visual',visualId:'street-5',x:622,y:50},
    {id:'i-09',kind:'note',text:'Warmth without clutter. Make the image the hero.',color:'pink',x:319,y:418},
  ]}
];

export type ReviewState = 'pending'|'approved'|'revisions';
export type PhotoExif = {
  captureTime?: string;
  captureMs?: number;
  lens?: string;
  shutter?: string;
  aperture?: string;
  iso?: number;
  focalLength?: string;
  camera?: string;
};

export type Photo = {
  id:string; name:string; src:string; thumbSrc?:string; source:'demo'|'upload';
  rating:number; picked:boolean; review:ReviewState;
  caption:string; comment:string; credit?:string; width?:number; height?:number;
  rejected?:boolean; inProofing?:boolean; size?:number;
  exif?:PhotoExif; dhash?:string; sharpness?:number; hasThumb?:boolean;
};
export const seedPhotos:Photo[] = editorialVisuals.map((v,i)=>({
  id:`editorial-${i+1}`,name:`street_${String(i+1).padStart(3,'0')}.jpg`,src:v.src,source:'demo',rating:0,picked:false,review:'pending',caption:v.title,width:v.width,height:v.height,comment:'',credit:v.credit,
}));
