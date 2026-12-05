import type { TrailerInfo } from '../../types/media.ts';

const SAFE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{5,32}$/;

export function buildSafeTrailer(input: {
  id?: string;
  name?: string;
  site?: string;
  key?: string;
  official?: boolean;
}): TrailerInfo | null {
  if (!input.key || !SAFE_VIDEO_ID_REGEX.test(input.key)) {
    return null;
  }

  const normalizedSite = (input.site || '').toLowerCase();
  if (normalizedSite === 'youtube') {
    return {
      id: input.id || `yt-${input.key}`,
      name: input.name || 'Official Trailer',
      site: 'YouTube',
      key: input.key,
      official: input.official ?? true,
      embedUrl: `https://www.youtube-nocookie.com/embed/${input.key}?rel=0`,
    };
  }

  if (normalizedSite === 'dailymotion') {
    return {
      id: input.id || `dm-${input.key}`,
      name: input.name || 'Official Trailer',
      site: 'Dailymotion',
      key: input.key,
      official: input.official ?? true,
      embedUrl: `https://www.dailymotion.com/embed/video/${input.key}`,
    };
  }

  return null;
}
