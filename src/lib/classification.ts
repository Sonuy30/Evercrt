import type {
  ClassificationSource,
  MediaFormat,
  MediaMedium,
  MediaRegion,
  MediaType,
  WatchlistStatus,
} from '../types/media';

export interface RawClassificationInput {
  source: 'anilist' | 'tmdb' | 'tvmaze' | 'catalog';
  rawFormat?: string | null;
  originalLanguage?: string | null;
  countries?: string[] | null;
  genres?: string[] | null;
  genreIds?: number[] | null;
  /**
   * Only set when an upstream API query explicitly constrained origin country
   * (e.g. TMDB discover with `with_origin_country=IN`) and the list payload omits country codes.
   */
  originHintCountries?: string[] | null;
}

export interface CanonicalClassification {
  format: MediaFormat;
  medium: MediaMedium;
  region: MediaRegion;
  classificationSource: ClassificationSource;
  // Backward-compatible display fields derived deterministically from canonical dimensions
  mediaType: MediaType;
  subCategory: string;
  industry: string;
  industries: string[];
}

export const SOUTH_INDIAN_LANGUAGES = new Set(['ta', 'te', 'ml', 'kn']);

export const OTHER_INDIAN_LANGUAGES = new Set([
  'mr',
  'bn',
  'pa',
  'gu',
  'or',
  'as',
  'ur',
  'kok',
  'ks',
  'mai',
  'mni',
  'ne',
  'sa',
  'sd',
]);

export const EUROPEAN_COUNTRIES = new Set([
  'GB',
  'UK',
  'FR',
  'DE',
  'ES',
  'IT',
  'SE',
  'DK',
  'NO',
  'FI',
  'NL',
  'BE',
  'IE',
  'PL',
  'CZ',
  'AT',
  'CH',
  'PT',
  'GR',
  'HU',
  'RO',
  'IS',
  'UA',
  'HR',
  'RS',
  'SK',
  'SI',
  'BG',
  'EE',
  'LV',
  'LT',
  'LU',
]);

export const LANGUAGE_DISPLAY_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  kn: 'Kannada',
  mr: 'Marathi',
  bn: 'Bengali',
  pa: 'Punjabi',
  gu: 'Gujarati',
  or: 'Odia',
  as: 'Assamese',
  ur: 'Urdu',
  ko: 'Korean',
  ja: 'Japanese',
  zh: 'Mandarin',
  cn: 'Cantonese',
  th: 'Thai',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  it: 'Italian',
  pt: 'Portuguese',
  sv: 'Swedish',
  da: 'Danish',
  no: 'Norwegian',
  ru: 'Russian',
  tr: 'Turkish',
  ar: 'Arabic',
  fa: 'Persian',
  id: 'Indonesian',
  vi: 'Vietnamese',
  tl: 'Tagalog',
  pl: 'Polish',
  nl: 'Dutch',
};

const LANGUAGE_NAME_TO_CODE: Record<string, string> = Object.entries(LANGUAGE_DISPLAY_NAMES).reduce(
  (acc, [code, name]) => {
    acc[name.toLowerCase()] = code;
    return acc;
  },
  {
    chinese: 'zh',
    mandarin: 'zh',
    cantonese: 'cn',
    japanese: 'ja',
    korean: 'ko',
    hindi: 'hi',
    tamil: 'ta',
    telugu: 'te',
    malayalam: 'ml',
    kannada: 'kn',
    marathi: 'mr',
    bengali: 'bn',
    punjabi: 'pa',
    gujarati: 'gu',
    english: 'en',
    thai: 'th',
    spanish: 'es',
    french: 'fr',
    german: 'de',
    italian: 'it',
    portuguese: 'pt',
    swedish: 'sv',
    danish: 'da',
    norwegian: 'no',
    turkish: 'tr',
    arabic: 'ar',
    urdu: 'ur',
  } as Record<string, string>
);

export const REGION_LABELS: Record<MediaRegion, string> = {
  US_HOLLYWOOD: 'Hollywood',
  IN_BOLLYWOOD: 'Bollywood',
  IN_SOUTH: 'South Indian',
  IN_REGIONAL: 'Indian Regional',
  KR: 'Korean',
  JP: 'Japanese',
  CN: 'Chinese',
  TH: 'Thai',
  EUROPE: 'European',
  INTERNATIONAL: 'International',
  UNKNOWN: 'Unknown Region',
};

export const FORMAT_LABELS: Record<MediaFormat, string> = {
  film: 'Feature Film',
  series: 'TV Series',
  tv_short: 'Short TV Series',
  ova: 'OVA',
  ona: 'ONA',
  special: 'Special',
  music_video: 'Music Video',
  unknown: 'Unknown Format',
};

export const ANIME_FORMAT_LABELS: Record<MediaFormat, string> = {
  film: 'Anime Film',
  series: 'Anime Series',
  tv_short: 'Anime Short TV',
  ova: 'Anime OVA',
  ona: 'Anime ONA',
  special: 'Anime Special',
  music_video: 'Anime Music Video',
  unknown: 'Anime',
};

export const MEDIUM_LABELS: Record<MediaMedium, string> = {
  live_action: 'Live Action',
  anime: 'Anime',
  other_animation: 'Animation',
  documentary: 'Documentary',
  reality: 'Reality',
  mixed: 'Mixed Media',
  unknown: 'Unknown',
};

export function normalizeLanguageCode(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned === 'xx' || cleaned === 'und' || cleaned === 'unknown') return null;
  if (LANGUAGE_DISPLAY_NAMES[cleaned]) return cleaned;
  if (LANGUAGE_NAME_TO_CODE[cleaned]) return LANGUAGE_NAME_TO_CODE[cleaned];
  if (/^[a-z]{2,3}$/.test(cleaned)) return cleaned;
  return null;
}

export function getLanguageDisplayName(codeOrName?: string | null): string | null {
  const code = normalizeLanguageCode(codeOrName);
  if (code && LANGUAGE_DISPLAY_NAMES[code]) return LANGUAGE_DISPLAY_NAMES[code];
  if (codeOrName && codeOrName.trim()) return codeOrName.trim();
  return null;
}

export function normalizeCountryCodes(countries?: string[] | null): string[] {
  if (!Array.isArray(countries)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of countries) {
    if (!c || typeof c !== 'string') continue;
    const upper = c.trim().toUpperCase();
    if (!upper || upper === 'XX' || upper === 'UNKNOWN') continue;
    const normalized = upper === 'UK' ? 'GB' : upper;
    if (!seen.has(normalized)) {
      seen.add(normalized);
      out.push(normalized);
    }
  }
  return out;
}

export function mapAniListFormat(rawFormat?: string | null): MediaFormat {
  const f = (rawFormat || '').trim().toUpperCase();
  switch (f) {
    case 'TV':
      return 'series';
    case 'TV_SHORT':
      return 'tv_short';
    case 'MOVIE':
      return 'film';
    case 'SPECIAL':
      return 'special';
    case 'OVA':
      return 'ova';
    case 'ONA':
      return 'ona';
    case 'MUSIC':
      return 'music_video';
    default:
      return 'unknown';
  }
}

export function normalizeWatchlistStatus(status?: string | null): WatchlistStatus {
  const s = (status || '').trim().toLowerCase();
  if (s === 'plan_to_watch' || s === 'want_to_watch') return 'plan_to_watch';
  if (s === 'watching') return 'watching';
  if (s === 'completed' || s === 'watched') return 'completed';
  if (s === 'on_hold') return 'on_hold';
  if (s === 'dropped') return 'dropped';
  return 'plan_to_watch';
}

export function mapIndustryFilterToRegion(industry: string): MediaRegion | null {
  const key = industry.trim().toLowerCase();
  switch (key) {
    case 'hollywood':
    case 'us_hollywood':
      return 'US_HOLLYWOOD';
    case 'bollywood':
    case 'in_bollywood':
      return 'IN_BOLLYWOOD';
    case 'south indian':
    case 'in_south':
    case 'tamil':
    case 'telugu':
    case 'malayalam':
    case 'kannada':
      return 'IN_SOUTH';
    case 'indian regional':
    case 'in_regional':
    case 'marathi':
    case 'bengali':
    case 'punjabi':
    case 'gujarati':
      return 'IN_REGIONAL';
    case 'korean':
    case 'k-drama':
    case 'kr':
      return 'KR';
    case 'japanese':
    case 'japanese anime':
    case 'anime':
    case 'jp':
      return 'JP';
    case 'chinese':
    case 'c-drama':
    case 'cn':
      return 'CN';
    case 'thai':
    case 'th':
      return 'TH';
    case 'european':
    case 'europe':
      return 'EUROPE';
    case 'international':
      return 'INTERNATIONAL';
    default:
      return null;
  }
}

export function getSouthIndianLanguageFromLegacyIndustry(industry: string): string | null {
  const key = industry.trim().toLowerCase();
  if (key === 'tamil') return 'ta';
  if (key === 'telugu') return 'te';
  if (key === 'malayalam') return 'ml';
  if (key === 'kannada') return 'kn';
  return null;
}

export function classifyTitle(input: RawClassificationInput): CanonicalClassification {
  const lang = normalizeLanguageCode(input.originalLanguage);
  const explicitCountries = normalizeCountryCodes(input.countries);
  const hintCountries =
    explicitCountries.length === 0 ? normalizeCountryCodes(input.originHintCountries) : [];
  const countries = explicitCountries.length > 0 ? explicitCountries : hintCountries;
  const cSet = new Set(countries);

  const genres = Array.isArray(input.genres) ? input.genres.filter(Boolean) : [];
  const genreIds = Array.isArray(input.genreIds) ? input.genreIds : [];

  // 1. FORMAT
  let format: MediaFormat = 'unknown';
  if (input.source === 'anilist') {
    format = mapAniListFormat(input.rawFormat);
  } else if (input.source === 'tvmaze') {
    format = 'series';
  } else {
    const rf = (input.rawFormat || '').trim().toLowerCase();
    if (rf === 'movie' || rf === 'film' || rf === 'anime_movie') format = 'film';
    else if (rf === 'tv' || rf === 'series' || rf === 'anime') format = 'series';
    else if (rf === 'tv_short') format = 'tv_short';
    else if (rf === 'ova') format = 'ova';
    else if (rf === 'ona') format = 'ona';
    else if (rf === 'special') format = 'special';
    else if (rf === 'music' || rf === 'music_video') format = 'music_video';
    else format = 'unknown';
  }

  // 2. MEDIUM
  let medium: MediaMedium = 'unknown';
  let classificationSource: ClassificationSource = input.source;

  const hasAnimationGenre =
    genres.some((g) => /\banimation\b|\banime\b/i.test(g)) || genreIds.includes(16);
  const hasDocumentaryGenre =
    genres.some((g) => /\bdocumentary\b/i.test(g)) ||
    genreIds.includes(99) ||
    (input.rawFormat || '').trim().toLowerCase() === 'documentary';
  const hasRealityGenre =
    genres.some((g) => /\breality\b/i.test(g)) || genreIds.includes(10764);

  if (input.source === 'anilist') {
    medium = 'anime';
    classificationSource = 'anilist';
  } else if (hasAnimationGenre) {
    // Only infer anime from non-AniList sources when Japanese origin is confirmed
    // (or language is Japanese AND no contradicting non-JP country is present).
    const isJapaneseOrigin =
      cSet.has('JP') || (cSet.size === 0 && lang === 'ja');
    if (isJapaneseOrigin) {
      medium = 'anime';
      classificationSource = 'inferred';
    } else {
      medium = 'other_animation';
      classificationSource = input.source;
    }
  } else if (hasDocumentaryGenre) {
    medium = 'documentary';
    classificationSource = input.source;
  } else if (hasRealityGenre) {
    medium = 'reality';
    classificationSource = input.source;
  } else if (genres.length > 0 || input.source === 'tmdb' || input.source === 'catalog') {
    medium = 'live_action';
    classificationSource = input.source;
  } else {
    medium = 'unknown';
    classificationSource = input.source;
  }

  // 3. REGION (Strictly evidence-based — never infer Bollywood or Hollywood from language alone)
  let region: MediaRegion = 'UNKNOWN';

  if (cSet.size > 0) {
    if (cSet.has('IN')) {
      if (lang === 'hi') {
        region = 'IN_BOLLYWOOD';
      } else if (lang && SOUTH_INDIAN_LANGUAGES.has(lang)) {
        region = 'IN_SOUTH';
      } else {
        // Marathi, Bengali, Punjabi, Gujarati, English-language Indian cinema, or unspecified Indian
        region = 'IN_REGIONAL';
      }
    } else if (cSet.has('KR')) {
      region = 'KR';
    } else if (cSet.has('JP')) {
      region = 'JP';
    } else if (cSet.has('CN') || cSet.has('HK') || cSet.has('TW')) {
      region = 'CN';
    } else if (cSet.has('TH')) {
      region = 'TH';
    } else if (cSet.has('US')) {
      region = 'US_HOLLYWOOD';
    } else if (countries.some((c) => EUROPEAN_COUNTRIES.has(c))) {
      region = 'EUROPE';
    } else {
      region = 'INTERNATIONAL';
    }
  } else {
    // No reliable production country metadata -> remain UNKNOWN rather than fabricating US or IN
    region = 'UNKNOWN';
  }

  // 4. Backward-compatible display fields
  let mediaType: MediaType = 'movie';
  if (medium === 'anime') {
    mediaType = format === 'film' ? 'anime_movie' : 'anime';
  } else if (medium === 'documentary') {
    mediaType = 'documentary';
  } else if (format === 'series' || format === 'tv_short' || format === 'special') {
    mediaType = 'tv';
  } else {
    mediaType = 'movie';
  }

  let subCategory: string;
  if (medium === 'anime') {
    subCategory = ANIME_FORMAT_LABELS[format] || 'Anime';
  } else if (medium === 'documentary') {
    subCategory = format === 'series' ? 'Documentary Series' : 'Documentary Film';
  } else if (medium === 'reality') {
    subCategory = format === 'series' ? 'Reality Series' : 'Reality';
  } else if (medium === 'other_animation') {
    subCategory = format === 'series' ? 'Animated Series' : 'Animated Film';
  } else {
    subCategory = FORMAT_LABELS[format] || 'Title';
  }

  const regionLabel = REGION_LABELS[region];
  const industry =
    medium === 'anime' && region === 'JP'
      ? 'Japanese Anime'
      : medium === 'anime'
        ? 'Anime'
        : regionLabel;

  const industries: string[] = [];
  if (medium === 'anime') {
    if (region === 'JP') {
      industries.push('Japanese Anime');
    } else {
      industries.push('Anime');
      if (region !== 'UNKNOWN') industries.push(regionLabel);
    }
  } else if (region !== 'UNKNOWN') {
    industries.push(regionLabel);
  }

  return {
    format,
    medium,
    region,
    classificationSource,
    mediaType,
    subCategory,
    industry,
    industries,
  };
}
