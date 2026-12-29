'use client';

import {
  LayeredDeviceComposition,
  ProjectShowcase,
  ProjectShowcaseCopy,
} from '@/components/project-showcase';
import {
  clarityMobileScreens,
  exposureMobileScreens,
  museMobileScreens,
  transitMobileScreens,
} from '@/components/app-mobile-concepts';

const showcaseItems = [
  {
    slug: 'clarity-ai' as const,
    kicker: 'AI research · Web app & mobile concept',
    title: 'Clarity AI',
    tagline: 'Research that shows its work.',
    summary:
      'Ask questions across your notes, inspect supporting passages directly beside each answer, and keep every source citation one tap away.',
    status: 'Working web app · Proposed mobile exploration',
    dotColor: '#8fb4d6',
    note: 'Evidence search works without an AI model key; sample research notes are fictional.',
    backScreen: clarityMobileScreens[3], // Citation inspector
    frontScreen: clarityMobileScreens[2], // Evidence results
    caption: 'Clarity AI · Evidence results & Citation inspector',
    reversed: false,
  },
  {
    slug: 'transitflow' as const,
    kicker: 'Mobility · Web app & mobile concept',
    title: 'TransitFlow',
    tagline: 'A clearer way through the city.',
    summary:
      'Compare direct trips and one-transfer itineraries around Blacksburg using published GTFS routes, real stop coordinates, and explicit schedule labels.',
    status: 'Working web app · Proposed mobile exploration',
    dotColor: '#4ca68f',
    note: 'Uses published Blacksburg Transit schedules only — never invented live bus positions.',
    backScreen: transitMobileScreens[2], // Journey results
    frontScreen: transitMobileScreens[0], // Map-first home
    caption: 'TransitFlow · Map-first home & Scheduled itineraries',
    reversed: true,
  },
  {
    slug: 'muse' as const,
    kicker: 'Creative tools · Web app & mobile concept',
    title: 'Muse',
    tagline: 'Turn inspiration into something tangible.',
    summary:
      'Collect visual references, curate named moodboards, and arrange imagery alongside notes inside a calm, browser-local studio canvas.',
    status: 'Working web app · Proposed mobile exploration',
    dotColor: '#c99f7c',
    note: 'All boards and imported imagery persist locally in this browser with PNG & JSON export.',
    backScreen: museMobileScreens[4], // Touch Studio
    frontScreen: museMobileScreens[0], // Discover gallery
    caption: 'Muse · Discover gallery & Touch Studio canvas',
    reversed: false,
  },
  {
    slug: 'exposure' as const,
    kicker: 'Photography · Web app & mobile concept',
    title: 'Exposure',
    tagline: 'Every frame deserves a closer look.',
    summary:
      'Review full-frame photographs without distraction, rate and select favorites, simulate client proofing locally, and export original files as a ZIP.',
    status: 'Working web app · Proposed mobile exploration',
    dotColor: '#e0c18d',
    note: 'Original image blobs stay inside IndexedDB in your browser; proofing is a local simulation.',
    backScreen: exposureMobileScreens[0], // Photo library
    frontScreen: exposureMobileScreens[1], // Full-screen reviewer
    caption: 'Exposure · Photo library & Full-screen reviewer',
    reversed: true,
  },
];

export function SelectedWork() {
  return (
    <div id="work" tabIndex={-1} aria-label="Selected work">
      <div className="ps-section-collection-head">
        <div className="shell ps-collection-bar">
          <h2>Selected work</h2>
          <p>Five product explorations — working web apps &amp; mobile concepts.</p>
        </div>
      </div>

      {showcaseItems.map((item) => (
        <ProjectShowcase
          key={item.slug}
          id={`project-${item.slug}`}
          headingId={`title-${item.slug}`}
          reversed={item.reversed}
          copy={
            <ProjectShowcaseCopy
              id={`title-${item.slug}`}
              kicker={item.kicker}
              title={item.title}
              titleHref={`/projects/${item.slug}`}
              tagline={item.tagline}
              summary={item.summary}
              status={item.status}
              dotColor={item.dotColor}
              note={item.note}
              actions={[
                {
                  label: 'View Case Study',
                  href: `/projects/${item.slug}`,
                  variant: 'primary',
                  icon: 'right',
                  ariaLabel: `View case study: ${item.title}`,
                },
                {
                  label: 'Try App',
                  href: `/lab/${item.slug}`,
                  variant: 'secondary',
                  icon: 'up-right',
                  ariaLabel: `Try app: ${item.title}`,
                },
              ]}
              secondaryLink={{
                label: 'Explore mobile concept',
                href: `/mobile/${item.slug}`,
              }}
            />
          }
          media={
            <LayeredDeviceComposition
              backTheme={item.backScreen.theme}
              frontTheme={item.frontScreen.theme}
              backScreen={item.backScreen.render()}
              frontScreen={item.frontScreen.render()}
              caption={item.caption}
              href={`/mobile/${item.slug}`}
              ariaLabel={`Explore ${item.title} mobile concept screens`}
            />
          }
        />
      ))}
    </div>
  );
}
