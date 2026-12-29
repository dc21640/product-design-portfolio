export type RollContributor = {
  id: 'daven' | 'maya' | 'jordan' | 'sam';
  name: string;
  initial: string;
  color: string;
  textColor: string;
  role: string;
};

export const DEMO_CONTRIBUTORS: RollContributor[] = [
  { id: 'daven', name: 'Daven', initial: 'D', color: '#e9a16b', textColor: '#171310', role: 'Organizer (demo)' },
  { id: 'maya', name: 'Maya', initial: 'M', color: '#f2c14e', textColor: '#1a1509', role: 'Demo friend' },
  { id: 'jordan', name: 'Jordan', initial: 'J', color: '#9fd3c7', textColor: '#0e1d19', role: 'Demo friend' },
  { id: 'sam', name: 'Sam', initial: 'S', color: '#d9a5b3', textColor: '#1f1014', role: 'Demo friend' },
];

export const REACTION_KEYS = ['heart', 'spark', 'film', 'smile'] as const;
export type RollReactionKey = (typeof REACTION_KEYS)[number];

export const REACTION_META: Record<RollReactionKey, { symbol: string; label: string }> = {
  heart: { symbol: '♥', label: 'Love' },
  spark: { symbol: '✦', label: 'Favorite frame' },
  film: { symbol: '◎', label: 'Great light' },
  smile: { symbol: '☺', label: 'Good memory' },
};

export type RollPhoto = {
  id: string;
  albumId: string;
  name: string;
  caption: string;
  source: 'sample' | 'upload';
  /** Static public path for bundled sample photos; omitted for uploaded IndexedDB blobs. */
  src?: string;
  /** Data URL thumbnail generated at import time for fast grid rendering. */
  thumb?: string;
  mimeType?: string;
  size?: number;
  width?: number;
  height?: number;
  contributorId: RollContributor['id'];
  createdAt: number;
  favoritedBy: RollContributor['id'][];
  reactions: Record<RollReactionKey, RollContributor['id'][]>;
  credit?: string;
};

export type RollRecapLayout = 'editorial' | 'grid' | 'stack';

export type RollRecap = {
  title: string;
  subtitle: string;
  layout: RollRecapLayout;
  photoIds: string[];
  updatedAt: number;
};

export type RollAlbum = {
  id: string;
  title: string;
  description: string;
  eventDate: string; // YYYY-MM-DD
  coverPhotoId?: string;
  coverSrc: string;
  isSample: boolean;
  revealEnabled: boolean;
  revealLocked: boolean;
  revealedAt?: number;
  createdBy: RollContributor['id'];
  memberIds: RollContributor['id'][];
  createdAt: number;
  updatedAt: number;
  recap?: RollRecap;
};

export type RollActivityItem = {
  id: string;
  type: 'album' | 'photo' | 'favorite' | 'reaction' | 'reveal' | 'recap';
  actorId: RollContributor['id'];
  albumId: string;
  photoId?: string;
  summary: string;
  createdAt: number;
};

export type RollState = {
  version: 1;
  activeContributorId: RollContributor['id'];
  albums: RollAlbum[];
  photos: RollPhoto[];
  activity: RollActivityItem[];
};

export const ROLL_COVER_PRESETS = [
  { label: 'Flower Shop Dusk', src: '/editorial/street-5.jpg' },
  { label: 'Asakusa Night', src: '/editorial/street-2.jpg' },
  { label: 'After Hours', src: '/editorial/street-4.jpg' },
  { label: 'Quiet Commute', src: '/editorial/street-6.jpg' },
  { label: 'Afternoon Light', src: '/editorial/street-1.jpg' },
  { label: 'City in Layers', src: '/editorial/street-3.jpg' },
];

export function emptyReactions(): Record<RollReactionKey, RollContributor['id'][]> {
  return { heart: [], spark: [], film: [], smile: [] };
}

export function getContributor(id: RollContributor['id']): RollContributor {
  return DEMO_CONTRIBUTORS.find((c) => c.id === id) ?? DEMO_CONTRIBUTORS[0];
}

export function createSeedState(): RollState {
  const day = 86_400_000;
  const now = Date.UTC(2026, 10, 14, 19, 30);

  const albums: RollAlbum[] = [
    {
      id: 'album-autumn',
      title: 'Blacksburg Autumn',
      description: 'Sample weekend roll demonstrating four friends combining frames from dinner, dusk walks, and Sunday coffee.',
      eventDate: '2026-10-24',
      coverPhotoId: 'sample-p1',
      coverSrc: '/editorial/street-5.jpg',
      isSample: true,
      revealEnabled: true,
      revealLocked: false,
      revealedAt: now - day,
      createdBy: 'daven',
      memberIds: ['daven', 'maya', 'jordan', 'sam'],
      createdAt: now - day * 3,
      updatedAt: now - day,
      recap: {
        title: 'Blacksburg Autumn',
        subtitle: 'Four perspectives from one quiet October weekend.',
        layout: 'editorial',
        photoIds: ['sample-p1', 'sample-p2', 'sample-p4'],
        updatedAt: now - day,
      },
    },
    {
      id: 'album-friday',
      title: 'Friday Night Reveal',
      description: 'Sample delayed-reveal album. Frames stay tucked away until you trigger the reveal right here in the browser.',
      eventDate: '2026-11-06',
      coverPhotoId: 'sample-p5',
      coverSrc: '/editorial/street-4.jpg',
      isSample: true,
      revealEnabled: true,
      revealLocked: true,
      createdBy: 'maya',
      memberIds: ['maya', 'daven', 'jordan'],
      createdAt: now - day * 2,
      updatedAt: now - day * 0.4,
    },
    {
      id: 'album-sunday',
      title: 'Sunday Walk',
      description: 'Quiet afternoon shadows and layered architecture — sample album ready for extra frames or a recap.',
      eventDate: '2026-11-08',
      coverPhotoId: 'sample-p6',
      coverSrc: '/editorial/street-6.jpg',
      isSample: true,
      revealEnabled: false,
      revealLocked: false,
      createdBy: 'jordan',
      memberIds: ['jordan', 'sam', 'daven'],
      createdAt: now - day * 5,
      updatedAt: now - day * 2,
    },
  ];

  const photos: RollPhoto[] = [
    {
      id: 'sample-p1',
      albumId: 'album-autumn',
      name: 'flower_shop_dusk.jpg',
      caption: 'Corner flower shop just after sunset.',
      source: 'sample',
      src: '/editorial/street-5.jpg',
      width: 1400,
      height: 933,
      contributorId: 'daven',
      createdAt: now - day * 2.5,
      favoritedBy: ['daven', 'maya'],
      reactions: { heart: ['maya'], spark: ['jordan'], film: ['daven'], smile: [] },
      credit: 'ayumi kubo / Unsplash · Pjt6N69Z8ds',
    },
    {
      id: 'sample-p2',
      albumId: 'album-autumn',
      name: 'asakusa_walk.jpg',
      caption: 'Lantern light along the arcade.',
      source: 'sample',
      src: '/editorial/street-2.jpg',
      width: 1400,
      height: 933,
      contributorId: 'maya',
      createdAt: now - day * 2.2,
      favoritedBy: ['maya', 'jordan'],
      reactions: { heart: ['daven', 'sam'], spark: ['maya'], film: [], smile: [] },
      credit: 'ayumi kubo / Unsplash · ZVth5NPP2MA',
    },
    {
      id: 'sample-p3',
      albumId: 'album-autumn',
      name: 'afternoon_light.jpg',
      caption: 'Shadows stretching across the crosswalk.',
      source: 'sample',
      src: '/editorial/street-1.jpg',
      width: 1400,
      height: 933,
      contributorId: 'jordan',
      createdAt: now - day * 1.9,
      favoritedBy: ['sam'],
      reactions: { heart: [], spark: ['daven'], film: ['jordan'], smile: [] },
      credit: 'Shimon Aoki / Unsplash · POTR4so7Nw4',
    },
    {
      id: 'sample-p4',
      albumId: 'album-autumn',
      name: 'quiet_commute.jpg',
      caption: 'Morning light through the canopy.',
      source: 'sample',
      src: '/editorial/street-6.jpg',
      width: 1400,
      height: 933,
      contributorId: 'sam',
      createdAt: now - day * 1.5,
      favoritedBy: ['daven', 'sam'],
      reactions: { heart: ['jordan'], spark: [], film: ['maya'], smile: ['daven'] },
      credit: 'ayumi kubo / Unsplash · LTrOEi8EBj8',
    },
    {
      id: 'sample-p5',
      albumId: 'album-friday',
      name: 'after_hours.jpg',
      caption: 'Last train crossing before midnight.',
      source: 'sample',
      src: '/editorial/street-4.jpg',
      width: 1400,
      height: 933,
      contributorId: 'maya',
      createdAt: now - day * 0.9,
      favoritedBy: ['maya'],
      reactions: { heart: ['daven'], spark: [], film: [], smile: [] },
      credit: 'ayumi kubo / Unsplash · z3ebXjV_my8',
    },
    {
      id: 'sample-p6',
      albumId: 'album-friday',
      name: 'city_in_layers.jpg',
      caption: 'Steel frame and dusk reflections.',
      source: 'sample',
      src: '/editorial/street-3.jpg',
      width: 1400,
      height: 933,
      contributorId: 'daven',
      createdAt: now - day * 0.6,
      favoritedBy: ['daven'],
      reactions: emptyReactions(),
      credit: 'ayumi kubo / Unsplash · o6j1rU7ZsJE',
    },
    {
      id: 'sample-p7',
      albumId: 'album-friday',
      name: 'arcade_glow.jpg',
      caption: 'Warm light spilling onto wet stone.',
      source: 'sample',
      src: '/editorial/street-2.jpg',
      width: 1400,
      height: 933,
      contributorId: 'jordan',
      createdAt: now - day * 0.45,
      favoritedBy: [],
      reactions: emptyReactions(),
      credit: 'ayumi kubo / Unsplash · ZVth5NPP2MA',
    },
    {
      id: 'sample-p8',
      albumId: 'album-sunday',
      name: 'sunday_canopy.jpg',
      caption: 'Slow walk beneath the glass grid.',
      source: 'sample',
      src: '/editorial/street-6.jpg',
      width: 1400,
      height: 933,
      contributorId: 'jordan',
      createdAt: now - day * 3.8,
      favoritedBy: ['jordan'],
      reactions: { heart: ['sam'], spark: [], film: [], smile: [] },
      credit: 'ayumi kubo / Unsplash · LTrOEi8EBj8',
    },
    {
      id: 'sample-p9',
      albumId: 'album-sunday',
      name: 'golden_facade.jpg',
      caption: 'Late sun catching brick and wire.',
      source: 'sample',
      src: '/editorial/street-3.jpg',
      width: 1400,
      height: 933,
      contributorId: 'sam',
      createdAt: now - day * 3.2,
      favoritedBy: ['daven'],
      reactions: emptyReactions(),
      credit: 'ayumi kubo / Unsplash · o6j1rU7ZsJE',
    },
  ];

  const activity: RollActivityItem[] = [
    {
      id: 'act-1',
      type: 'reveal',
      actorId: 'daven',
      albumId: 'album-autumn',
      summary: 'Revealed Blacksburg Autumn (4 sample frames unlocked locally).',
      createdAt: now - day,
    },
    {
      id: 'act-2',
      type: 'photo',
      actorId: 'jordan',
      albumId: 'album-friday',
      photoId: 'sample-p7',
      summary: 'Added 1 frame to Friday Night Reveal (hidden until revealed).',
      createdAt: now - day * 0.45,
    },
    {
      id: 'act-3',
      type: 'favorite',
      actorId: 'maya',
      albumId: 'album-autumn',
      photoId: 'sample-p1',
      summary: 'Favorited flower_shop_dusk.jpg in Blacksburg Autumn.',
      createdAt: now - day * 1.1,
    },
    {
      id: 'act-4',
      type: 'recap',
      actorId: 'daven',
      albumId: 'album-autumn',
      summary: 'Saved an editorial recap for Blacksburg Autumn.',
      createdAt: now - day,
    },
  ];

  return {
    version: 1,
    activeContributorId: 'daven',
    albums,
    photos,
    activity,
  };
}
