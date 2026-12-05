export type MediaType =
  | 'movie'
  | 'tv'
  | 'anime'
  | 'anime_movie'
  | 'documentary';

export type MediaFormat =
  | 'film'
  | 'series'
  | 'tv_short'
  | 'ova'
  | 'ona'
  | 'special'
  | 'music_video'
  | 'unknown';

export type MediaMedium =
  | 'live_action'
  | 'anime'
  | 'other_animation'
  | 'documentary'
  | 'reality'
  | 'mixed'
  | 'unknown';

export type MediaRegion =
  | 'US_HOLLYWOOD'
  | 'IN_BOLLYWOOD'
  | 'IN_SOUTH'
  | 'IN_REGIONAL'
  | 'KR'
  | 'JP'
  | 'CN'
  | 'TH'
  | 'EUROPE'
  | 'INTERNATIONAL'
  | 'UNKNOWN';

export type ClassificationSource =
  | 'anilist'
  | 'tmdb'
  | 'tvmaze'
  | 'inferred'
  | 'catalog';

export type RatingSource = 'TMDB' | 'AniList' | 'TVmaze' | 'Flickscape';

export type WatchlistStatus =
  | 'plan_to_watch'
  | 'watching'
  | 'completed'
  | 'on_hold'
  | 'dropped';

export interface VoiceActorEntry {
  id: string;
  name: string;
  language: string;
  languageCode?: string;
  imageUrl?: string;
}

export interface AnimeCharacterEntry {
  id: string;
  name: string;
  nativeName?: string;
  role: string;
  imageUrl?: string;
  voiceActors: VoiceActorEntry[];
}

export interface CastMember {
  id: string;
  name: string;
  character: string;
  role?: string;
  imageUrl?: string;
}

export interface TrailerInfo {
  id: string;
  name: string;
  site: 'YouTube' | 'Dailymotion';
  key: string;
  official: boolean;
  embedUrl: string;
}

export interface WatchProviderEntry {
  id: string;
  name: string;
  logoUrl: string;
  availabilityType: 'stream' | 'rent' | 'buy' | 'free' | 'ads';
  link?: string;
}

export interface RegionWatchAvailability {
  region: string;
  link?: string;
  providers: WatchProviderEntry[];
}

export interface RelatedMediaRef {
  relationType: string;
  key: string;
  title: string;
  mediaType: MediaType;
  format?: MediaFormat;
  medium?: MediaMedium;
  posterUrl: string;
  releaseYear: number | null;
  rating: number | null;
  ratingSource: RatingSource;
}

export interface MediaItem {
  key: string;
  provider: 'tmdb' | 'anilist' | 'tvmaze' | 'catalog';
  externalIds: {
    tmdbId?: number;
    anilistId?: number;
    malId?: number;
    tvMazeId?: number;
    imdbId?: string;
  };
  title: string;
  originalTitle: string;
  overview: string;
  tagline?: string;
  // Canonical classification dimensions
  format: MediaFormat;
  medium: MediaMedium;
  region: MediaRegion;
  classificationSource: ClassificationSource;
  // Backward-compatible display adapters
  mediaType: MediaType;
  subCategory: string;
  industry: string;
  industries: string[];
  releaseDate: string | null;
  releaseYear: number | null;
  runtimeMinutes: number | null;
  episodeDuration: number | null;
  seasons: number | null;
  episodes: number | null;
  isEpisodeCountVerified?: boolean;
  animeSeason?: string | null;
  genres: string[];
  moods: string[];
  originalLanguage: string | null;
  spokenLanguages: string[];
  countries: string[];
  posterUrl: string;
  backdropUrl: string;
  rating: number | null;
  ratingCount: number | null;
  ratingSource: RatingSource;
  popularity: number | null;
  status: string | null;
  isUpcoming: boolean;
  dubbingAvailable: string[];
  keywords: string[];
  director: string | null;
  creators: string[];
  writers: string[];
  producers?: string[];
  productionCompanies: string[];
  cast: CastMember[];
  characters?: AnimeCharacterEntry[];
  trailers: TrailerInfo[];
  watchProviders: Record<string, RegionWatchAvailability>;
  relations: RelatedMediaRef[];
}

export interface TasteSnapshot {
  mediaKey: string;
  title?: string;
  format?: MediaFormat;
  medium?: MediaMedium;
  region?: MediaRegion;
  industry?: string;
  industries?: string[];
  genres?: string[];
  moods?: string[];
  originalLanguage?: string | null;
  creators?: string[];
  director?: string | null;
  releaseYear?: number | null;
}

export interface RecommendationFeedbackEntry {
  mediaKey: string;
  sentiment: 'more' | 'less';
  snapshot?: TasteSnapshot | null;
  updatedAt?: string;
}

export interface DiscoverFilters {
  query?: string;
  mediaType?: 'all' | 'movie' | 'tv' | 'anime' | 'documentary';
  format?: 'all' | MediaFormat;
  medium?: 'all' | MediaMedium;
  regions?: MediaRegion[];
  industries?: string[];
  genres?: string[];
  language?: string;
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  maxRuntime?: number;
  country?: string;
  provider?: string;
  dubbing?: string;
  sortBy?: 'popularity' | 'rating' | 'recent';
  page?: number;
  limit?: number;
}

export interface RatedHistorySignal {
  mediaKey: string;
  score: number;
  genres: string[];
  industry: string;
  format?: MediaFormat;
  medium?: MediaMedium;
  region?: MediaRegion;
  originalLanguage?: string | null;
  creators?: string[];
  director?: string | null;
  moods?: string[];
}

export interface RecommendationWizardInput {
  contentType: 'movie' | 'tv' | 'anime' | 'documentary' | 'any';
  format?: MediaFormat | 'any';
  medium?: MediaMedium | 'any';
  industries: string[];
  regions?: MediaRegion[];
  genres: string[];
  moods: string[];
  language?: string;
  dubbingPreference?: string;
  minRating?: number | null;
  releasePeriod?: 'any' | 'classic' | '2000s' | '2010s' | 'recent' | 'upcoming';
  yearFrom?: number | null;
  yearTo?: number | null;
  maxDuration?: number | null;
  preferredStreamingService?: string;
  region?: string;
  excludeWatched?: boolean;
  watchedKeys?: string[];
  userRatedItems?: RatedHistorySignal[];
  favouriteSnapshots?: TasteSnapshot[];
  watchedSnapshots?: TasteSnapshot[];
  watchlistSnapshots?: TasteSnapshot[];
  feedback?: RecommendationFeedbackEntry[];
}

export interface RecommendedMediaItem {
  item: MediaItem;
  matchScore: number | null;
  reasons: string[];
}

export interface RecommendationResponse {
  results: RecommendedMediaItem[];
  isPersonalized: boolean;
  coldStart: boolean;
  tasteSignalCount: number;
  appliedHardFilters: string[];
  appliedSoftPreferences: string[];
}

export interface SimilarityGroupResult {
  anchor: MediaItem;
  similarMovies: RecommendedMediaItem[];
  similarSeries: RecommendedMediaItem[];
  sameGenre: RecommendedMediaItem[];
  sameCreatorOrDirector: RecommendedMediaItem[];
  relatedFranchise: RecommendedMediaItem[];
  relatedAnime: RecommendedMediaItem[];
}

export interface UserProfileData {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  defaultRegion: string;
  isPublic: boolean;
  preferences: {
    preferredIndustries: string[];
    favoriteGenres: string[];
    preferredLanguages: string[];
    dubbingPreference: string;
    minRating: number;
    excludeWatched: boolean;
  };
}
