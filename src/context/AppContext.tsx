import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { APP_BRAND_NAME } from '../lib/brand';
import { normalizeWatchlistStatus } from '../lib/classification';
import { auth, googleAuthProvider } from '../lib/firebase';
import type {
  MediaItem,
  RecommendationFeedbackEntry,
  TasteSnapshot,
  WatchlistStatus,
} from '../types/media';

export interface WatchlistEntry {
  id?: number;
  mediaKey: string;
  title: string;
  mediaType: string;
  industry: string;
  posterUrl: string;
  releaseYear: number | null;
  rating: number | null;
  ratingSource: string;
  genres: string[];
  status: WatchlistStatus;
  tasteSnapshot?: TasteSnapshot | null;
  addedAt?: string;
}

export interface HistoryEntry {
  mediaKey: string;
  title: string;
  mediaType: string;
  industry: string;
  posterUrl: string;
  releaseYear: number | null;
  rating: number | null;
  ratingSource: string;
  genres: string[];
  tasteSnapshot?: TasteSnapshot | null;
  watchedAt?: string;
}

export interface RatingEntry {
  mediaKey: string;
  title: string;
  mediaType: string;
  posterUrl: string;
  score: number;
  tasteSnapshot?: TasteSnapshot | null;
}

export interface CustomListEntry {
  id: number;
  name: string;
  description: string;
  isPublic: boolean;
  shareSlug: string;
  items: Array<{
    mediaKey: string;
    title: string;
    mediaType: string;
    industry: string;
    posterUrl: string;
    releaseYear: number | null;
    rating: number | null;
    ratingSource: string;
    note?: string;
  }>;
}

export interface UserPreferencesState {
  preferredIndustries: string[];
  favoriteGenres: string[];
  preferredLanguages: string[];
  dubbingPreference: string;
  minRating: number;
  excludeWatched: boolean;
}

interface WorkspaceState {
  displayName: string;
  bio: string;
  defaultRegion: string;
  isPublic: boolean;
  preferences: UserPreferencesState;
  watchlist: WatchlistEntry[];
  watchHistory: HistoryEntry[];
  favourites: WatchlistEntry[];
  ratings: RatingEntry[];
  feedback: RecommendationFeedbackEntry[];
  customLists: CustomListEntry[];
  recentSearches: string[];
}

const DEFAULT_WORKSPACE: WorkspaceState = {
  displayName: 'Guest Explorer',
  bio: '',
  defaultRegion: 'IN',
  isPublic: true,
  preferences: {
    preferredIndustries: [],
    favoriteGenres: [],
    preferredLanguages: ['en', 'hi'],
    dubbingPreference: 'any',
    minRating: 0,
    excludeWatched: true,
  },
  watchlist: [],
  watchHistory: [],
  favourites: [],
  ratings: [],
  feedback: [],
  customLists: [],
  recentSearches: [],
};

const GUEST_STORAGE_KEY = 'flickscape_guest_workspace_v1';
const LEGACY_GUEST_STORAGE_KEY = 'everctrl_guest_workspace_v1';

function loadGuestWorkspace(): WorkspaceState {
  try {
    const raw =
      localStorage.getItem(GUEST_STORAGE_KEY) || localStorage.getItem(LEGACY_GUEST_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_WORKSPACE,
      ...parsed,
      preferences: { ...DEFAULT_WORKSPACE.preferences, ...(parsed.preferences || {}) },
      watchlist: Array.isArray(parsed.watchlist)
        ? parsed.watchlist.map((w: any) => ({
            ...w,
            status: normalizeWatchlistStatus(w.status),
          }))
        : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    };
  } catch {
    return DEFAULT_WORKSPACE;
  }
}

export function buildTasteSnapshotFromMedia(item: MediaItem): TasteSnapshot {
  return {
    mediaKey: item.key,
    title: item.title,
    format: item.format,
    medium: item.medium,
    region: item.region,
    industry: item.industry,
    industries: item.industries,
    genres: item.genres,
    moods: item.moods,
    originalLanguage: item.originalLanguage,
    creators: item.creators,
    director: item.director,
    releaseYear: item.releaseYear,
  };
}

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  workspace: WorkspaceState;
  region: string;
  setRegion: (region: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  getToken: () => Promise<string | null>;
  addToWatchlist: (item: MediaItem, status?: WatchlistStatus) => Promise<void>;
  updateWatchlistStatus: (mediaKey: string, status: WatchlistStatus) => Promise<void>;
  removeFromWatchlist: (mediaKey: string) => Promise<void>;
  markAsWatched: (item: MediaItem) => Promise<void>;
  removeFromHistory: (mediaKey: string) => Promise<void>;
  toggleFavourite: (item: MediaItem) => Promise<void>;
  rateMedia: (item: MediaItem, score: number) => Promise<void>;
  setRecommendationFeedback: (item: MediaItem, sentiment: 'more' | 'less' | null) => Promise<void>;
  createList: (name: string, description: string, isPublic: boolean) => Promise<CustomListEntry | null>;
  deleteList: (listId: number) => Promise<void>;
  addItemToList: (listId: number, item: MediaItem, note?: string) => Promise<void>;
  removeItemFromList: (listId: number, mediaKey: string) => Promise<void>;
  updatePreferences: (
    patch: Partial<UserPreferencesState> & {
      displayName?: string;
      bio?: string;
      defaultRegion?: string;
      isPublic?: boolean;
    }
  ) => Promise<void>;
  recordLocalSearch: (q: string) => void;
  clearLocalSearches: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => loadGuestWorkspace());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const fetchServerWorkspace = useCallback(async (u: User) => {
    try {
      const token = await u.getIdToken();
      const res = await fetch('/api/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.profile) return;
      setWorkspace({
        displayName: data.profile.displayName,
        bio: data.profile.bio || '',
        defaultRegion: data.profile.defaultRegion || 'IN',
        isPublic: data.profile.isPublic ?? true,
        preferences: data.preferences || DEFAULT_WORKSPACE.preferences,
        watchlist: (data.watchlist || []).map((w: any) => ({
          ...w,
          status: normalizeWatchlistStatus(w.status),
        })),
        watchHistory: data.watchHistory || [],
        favourites: data.favourites || [],
        ratings: data.ratings || [],
        feedback: (data.feedback || []).map((fb: any) => ({
          mediaKey: fb.mediaKey,
          sentiment: fb.sentiment === 'less' ? 'less' : 'more',
          snapshot: fb.tasteSnapshot || null,
          updatedAt: fb.updatedAt,
        })),
        customLists: data.customLists || [],
        recentSearches: (data.searchHistory || []).map((s: any) => s.query),
      });
    } catch (err) {
      console.error('Failed to sync user workspace:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        await fetchServerWorkspace(u);
      } else {
        setWorkspace(loadGuestWorkspace());
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, [fetchServerWorkspace]);

  const persistGuest = useCallback((next: WorkspaceState) => {
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota limits
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      showToast(`Signed in to ${APP_BRAND_NAME}`);
    } catch (err: any) {
      showToast(err?.message || 'Sign-in cancelled or blocked by popup blocker.');
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setWorkspace(loadGuestWorkspace());
    showToast('Signed out');
  }, [showToast]);

  const setRegion = useCallback(
    async (region: string) => {
      setWorkspace((prev) => {
        const next = { ...prev, defaultRegion: region };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch('/api/me/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ defaultRegion: region }),
          });
        }
      }
      showToast(`Streaming region set to ${region}`);
    },
    [user, getToken, persistGuest, showToast]
  );

  const toSnapshot = (item: MediaItem, status?: WatchlistStatus) => ({
    mediaKey: item.key,
    title: item.title,
    mediaType: item.mediaType,
    industry: item.industry,
    posterUrl: item.posterUrl,
    releaseYear: item.releaseYear,
    rating: item.rating,
    ratingSource: item.ratingSource,
    genres: item.genres,
    status,
    tasteSnapshot: buildTasteSnapshotFromMedia(item),
  });

  const addToWatchlist = useCallback(
    async (item: MediaItem, status: WatchlistStatus = 'plan_to_watch') => {
      const normalized = normalizeWatchlistStatus(status);
      const entry: WatchlistEntry = { ...toSnapshot(item, normalized), status: normalized };
      setWorkspace((prev) => {
        const filtered = prev.watchlist.filter((w) => w.mediaKey !== item.key);
        const next = { ...prev, watchlist: [entry, ...filtered] };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch('/api/me/watchlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(entry),
          });
        }
      }
      showToast(`Saved "${item.title}" to library`);
    },
    [user, getToken, persistGuest, showToast]
  );

  const updateWatchlistStatus = useCallback(
    async (mediaKey: string, status: WatchlistStatus) => {
      const normalized = normalizeWatchlistStatus(status);
      let updatedItem: WatchlistEntry | undefined;
      setWorkspace((prev) => {
        const nextList = prev.watchlist.map((w) => {
          if (w.mediaKey === mediaKey) {
            updatedItem = { ...w, status: normalized };
            return updatedItem;
          }
          return w;
        });
        const next = { ...prev, watchlist: nextList };
        if (!user) persistGuest(next);
        return next;
      });
      if (user && updatedItem) {
        const token = await getToken();
        if (token) {
          await fetch('/api/me/watchlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(updatedItem),
          });
        }
      }
      const label = normalized.replace(/_/g, ' ');
      showToast(`Status updated to ${label}`);
    },
    [user, getToken, persistGuest, showToast]
  );

  const removeFromWatchlist = useCallback(
    async (mediaKey: string) => {
      setWorkspace((prev) => {
        const next = { ...prev, watchlist: prev.watchlist.filter((w) => w.mediaKey !== mediaKey) };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch(`/api/me/watchlist/${encodeURIComponent(mediaKey)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
      showToast('Removed from watchlist');
    },
    [user, getToken, persistGuest, showToast]
  );

  const markAsWatched = useCallback(
    async (item: MediaItem) => {
      const entry: HistoryEntry = {
        ...toSnapshot(item),
        watchedAt: new Date().toISOString(),
      };
      setWorkspace((prev) => {
        const filtered = prev.watchHistory.filter((h) => h.mediaKey !== item.key);
        const next = { ...prev, watchHistory: [entry, ...filtered] };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch('/api/me/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(entry),
          });
        }
      }
      showToast(`Logged "${item.title}" as watched`);
    },
    [user, getToken, persistGuest, showToast]
  );

  const removeFromHistory = useCallback(
    async (mediaKey: string) => {
      setWorkspace((prev) => {
        const next = {
          ...prev,
          watchHistory: prev.watchHistory.filter((h) => h.mediaKey !== mediaKey),
        };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch(`/api/me/history/${encodeURIComponent(mediaKey)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
      showToast('Removed from viewing history');
    },
    [user, getToken, persistGuest, showToast]
  );

  const toggleFavourite = useCallback(
    async (item: MediaItem) => {
      let added = false;
      const snap: WatchlistEntry = { ...toSnapshot(item, 'completed'), status: 'completed' };
      setWorkspace((prev) => {
        const exists = prev.favourites.some((f) => f.mediaKey === item.key);
        added = !exists;
        const nextFavs = exists
          ? prev.favourites.filter((f) => f.mediaKey !== item.key)
          : [snap, ...prev.favourites];
        const next = { ...prev, favourites: nextFavs };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch('/api/me/favourites/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(snap),
          });
        }
      }
      showToast(added ? `Added "${item.title}" to favourites` : `Removed from favourites`);
    },
    [user, getToken, persistGuest, showToast]
  );

  const rateMedia = useCallback(
    async (item: MediaItem, score: number) => {
      const entry: RatingEntry = {
        mediaKey: item.key,
        title: item.title,
        mediaType: item.mediaType,
        posterUrl: item.posterUrl,
        score,
        tasteSnapshot: buildTasteSnapshotFromMedia(item),
      };
      setWorkspace((prev) => {
        const filtered = prev.ratings.filter((r) => r.mediaKey !== item.key);
        const next = { ...prev, ratings: [entry, ...filtered] };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch('/api/me/ratings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(entry),
          });
        }
      }
      showToast(`Rated "${item.title}" ${score}/10 — taste profile updated`);
    },
    [user, getToken, persistGuest, showToast]
  );

  const setRecommendationFeedback = useCallback(
    async (item: MediaItem, sentiment: 'more' | 'less' | null) => {
      const snapshot = buildTasteSnapshotFromMedia(item);
      setWorkspace((prev) => {
        const filtered = prev.feedback.filter((f) => f.mediaKey !== item.key);
        const nextFeedback = sentiment
          ? [
              {
                mediaKey: item.key,
                sentiment,
                snapshot,
                updatedAt: new Date().toISOString(),
              },
              ...filtered,
            ]
          : filtered;
        const next = { ...prev, feedback: nextFeedback };
        if (!user) persistGuest(next);
        return next;
      });

      if (user) {
        const token = await getToken();
        if (token) {
          if (sentiment) {
            await fetch('/api/me/feedback', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                mediaKey: item.key,
                sentiment,
                tasteSnapshot: snapshot,
              }),
            });
          } else {
            await fetch(`/api/me/feedback/${encodeURIComponent(item.key)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
          }
        }
      }

      if (sentiment === 'more') showToast(`We'll recommend more like "${item.title}"`);
      else if (sentiment === 'less') showToast(`We'll show fewer titles like "${item.title}"`);
      else showToast('Feedback cleared');
    },
    [user, getToken, persistGuest, showToast]
  );

  const createList = useCallback(
    async (
      name: string,
      description: string,
      isPublic: boolean
    ): Promise<CustomListEntry | null> => {
      if (user) {
        const token = await getToken();
        if (token) {
          const res = await fetch('/api/me/lists', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ name, description, isPublic }),
          });
          if (res.ok) {
            const data = await res.json();
            setWorkspace((prev) => ({ ...prev, customLists: [data.list, ...prev.customLists] }));
            showToast(`Created list "${name}"`);
            return data.list;
          }
        }
        return null;
      }

      const localList: CustomListEntry = {
        id: Date.now(),
        name,
        description,
        isPublic,
        shareSlug: `guest-${Date.now().toString(36)}`,
        items: [],
      };
      setWorkspace((prev) => {
        const next = { ...prev, customLists: [localList, ...prev.customLists] };
        persistGuest(next);
        return next;
      });
      showToast(`Created list "${name}"`);
      return localList;
    },
    [user, getToken, persistGuest, showToast]
  );

  const deleteList = useCallback(
    async (listId: number) => {
      setWorkspace((prev) => {
        const next = { ...prev, customLists: prev.customLists.filter((l) => l.id !== listId) };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch(`/api/me/lists/${listId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
      showToast('List deleted');
    },
    [user, getToken, persistGuest, showToast]
  );

  const addItemToList = useCallback(
    async (listId: number, item: MediaItem, note = '') => {
      const snap = { ...toSnapshot(item), note };
      setWorkspace((prev) => {
        const nextLists = prev.customLists.map((l) => {
          if (l.id !== listId) return l;
          const filtered = l.items.filter((i) => i.mediaKey !== item.key);
          return { ...l, items: [snap, ...filtered] };
        });
        const next = { ...prev, customLists: nextLists };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch(`/api/me/lists/${listId}/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(snap),
          });
        }
      }
      showToast(`Added "${item.title}" to list`);
    },
    [user, getToken, persistGuest, showToast]
  );

  const removeItemFromList = useCallback(
    async (listId: number, mediaKey: string) => {
      setWorkspace((prev) => {
        const nextLists = prev.customLists.map((l) =>
          l.id === listId ? { ...l, items: l.items.filter((i) => i.mediaKey !== mediaKey) } : l
        );
        const next = { ...prev, customLists: nextLists };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch(`/api/me/lists/${listId}/items/${encodeURIComponent(mediaKey)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
      showToast('Removed from list');
    },
    [user, getToken, persistGuest, showToast]
  );

  const updatePreferences = useCallback(
    async (
      patch: Partial<UserPreferencesState> & {
        displayName?: string;
        bio?: string;
        defaultRegion?: string;
        isPublic?: boolean;
      }
    ) => {
      setWorkspace((prev) => {
        const next: WorkspaceState = {
          ...prev,
          displayName: patch.displayName ?? prev.displayName,
          bio: patch.bio ?? prev.bio,
          defaultRegion: patch.defaultRegion ?? prev.defaultRegion,
          isPublic: patch.isPublic ?? prev.isPublic,
          preferences: {
            ...prev.preferences,
            ...(patch.preferredIndustries !== undefined
              ? { preferredIndustries: patch.preferredIndustries }
              : {}),
            ...(patch.favoriteGenres !== undefined ? { favoriteGenres: patch.favoriteGenres } : {}),
            ...(patch.preferredLanguages !== undefined
              ? { preferredLanguages: patch.preferredLanguages }
              : {}),
            ...(patch.dubbingPreference !== undefined
              ? { dubbingPreference: patch.dubbingPreference }
              : {}),
            ...(patch.minRating !== undefined ? { minRating: patch.minRating } : {}),
            ...(patch.excludeWatched !== undefined ? { excludeWatched: patch.excludeWatched } : {}),
          },
        };
        if (!user) persistGuest(next);
        return next;
      });
      if (user) {
        const token = await getToken();
        if (token) {
          await fetch('/api/me/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(patch),
          });
        }
      }
      showToast('Preferences saved');
    },
    [user, getToken, persistGuest, showToast]
  );

  const recordLocalSearch = useCallback(
    (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      setWorkspace((prev) => {
        const filtered = prev.recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
        const next = { ...prev, recentSearches: [trimmed, ...filtered].slice(0, 8) };
        if (!user) persistGuest(next);
        return next;
      });
    },
    [user, persistGuest]
  );

  const clearLocalSearches = useCallback(() => {
    setWorkspace((prev) => {
      const next = { ...prev, recentSearches: [] };
      if (!user) persistGuest(next);
      return next;
    });
  }, [user, persistGuest]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        workspace,
        region: workspace.defaultRegion || 'IN',
        setRegion,
        signInWithGoogle,
        signOutUser,
        getToken,
        addToWatchlist,
        updateWatchlistStatus,
        removeFromWatchlist,
        markAsWatched,
        removeFromHistory,
        toggleFavourite,
        rateMedia,
        setRecommendationFeedback,
        createList,
        deleteList,
        addItemToList,
        removeItemFromList,
        updatePreferences,
        recordLocalSearch,
        clearLocalSearches,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
