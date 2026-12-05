export const APP_BRAND_NAME = 'Flickscape';
export const APP_TAGLINE = 'Find your next favourite story.';
export const APP_DESCRIPTION =
  'Flickscape — Find your next favourite story. Discover cinema, television, anime, and regional entertainment across the world.';

export function formatPageTitle(section?: string | null): string {
  if (!section || !section.trim()) {
    return `${APP_BRAND_NAME} — ${APP_TAGLINE}`;
  }
  return `${section.trim()} — ${APP_BRAND_NAME}`;
}
