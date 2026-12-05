export type MediaType =
  | 'movie'
  | 'tv'
  | 'anime'
  | 'anime_movie'
  | 'documentary';

export type RatingSource = 'TMDB' | 'AniList' | 'TVmaze' | 'EverCtrl';

export interface CastMember {
  id: string;
  name: string;
  character: string;
  role?: string;
  imageUrl?: string;
  voiceActor?: {
    name: string;
    language: string;
    imageUrl?: string;
  };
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
  genres: string[];
  moods: string[];
  originalLanguage: string;
  spokenLanguages: string[];
  countries: string[];
  posterUrl: string;
  backdropUrl: string;
  rating: number | null;
  ratingCount: number;
  ratingSource: RatingSource;
  popularity: number;
  status: string | null;
  isUpcoming: boolean;
  dubbingAvailable: string[];
  keywords: string[];
  director: string | null;
  creators: string[];
  writers: string[];
  productionCompanies: string[];
  cast: CastMember[];
  trailers: TrailerInfo[];
  watchProviders: Record<string, RegionWatchAvailability>;
  relations: RelatedMediaRef[];
}

export interface DiscoverFilters {
  query?: string;
  mediaType?: 'all' | 'movie' | 'tv' | 'anime' | 'documentary';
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

export interface RecommendationWizardInput {
  contentType: 'movie' | 'tv' | 'anime' | 'any';
  industries: string[];
  genres: string[];
  moods: string[];
  language?: string;
  dubbingPreference?: string;
  minRating?: number;
  releasePeriod?: 'any' | 'classic' | '2000s' | '2010s' | 'recent' | 'upcoming';
  maxDuration?: number;
  preferredStreamingService?: string;
  region?: string;
  excludeWatched?: boolean;
  watchedKeys?: string[];
  userRatedItems?: Array<{ mediaKey: string; genres: string[]; industry: string; score: number }>;
}

export interface RecommendedMediaItem {
  item: MediaItem;
  matchScore: number;
  reasons: string[];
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
