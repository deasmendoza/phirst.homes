// WHICH HERO THE HOMEPAGE SHOWS
//
//   'pixel'    the Team M BigTime hero: gold pixels, Sign In / View houses, moving links (components/ui/pixel-perfect-hero.tsx)
//   'scroll'   the Scroll Expansion hero ( Scroll Expansion hero (components/hero-scroll.tsx)
//   'original' the previous hero, exactly as it was (components/hero.tsx, untouched)
//
// To go back to another hero: change 'pixel' to 'original' below and push. Nothing else.
// To compare without changing anything, add ?hero=original ?hero=scroll or ?hero=pixel to the page address,
// e.g. https://deploy-preview-8--phirst.netlify.app/?hero=original
export type HeroVariant = 'pixel' | 'scroll' | 'original';

export const HERO_VARIANT: HeroVariant = 'pixel';

export function pickHero(): HeroVariant {
  const asked = new URLSearchParams(location.search).get('hero');
  return asked === 'original' || asked === 'scroll' || asked === 'pixel' ? asked : HERO_VARIANT;
}
