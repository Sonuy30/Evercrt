import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { APP_BRAND_NAME, APP_TAGLINE, formatPageTitle } from './lib/brand';
import { AppProvider, useApp } from './context/AppContext';
import { AppPage, TopNav } from './components/layout/TopNav';
import { HomePage } from './pages/HomePage';
import { DiscoverPage, type DiscoverPreset } from './pages/DiscoverPage';
import { RecommendPage } from './pages/RecommendPage';
import { SimilarPage } from './pages/SimilarPage';
import { AnimePage } from './pages/AnimePage';
import { DetailPage } from './pages/DetailPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicListPage } from './pages/PublicListPage';

interface RouteState {
  page: AppPage;
  mediaKey: string | null;
  similarAnchorKey: string | null;
  publicListSlug: string | null;
  discoverPreset?: DiscoverPreset;
}

function parseLocationToRoute(): RouteState {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  // Backward-compatible query params (?media=, ?list=, ?page=)
  const legacyMedia = params.get('media');
  if (legacyMedia) {
    return { page: 'detail', mediaKey: legacyMedia, similarAnchorKey: null, publicListSlug: null };
  }
  const legacyList = params.get('list');
  if (legacyList) {
    return { page: 'public-list', mediaKey: null, similarAnchorKey: null, publicListSlug: legacyList };
  }

  if (pathname.startsWith('/title/')) {
    const encoded = pathname.slice('/title/'.length);
    const key = decodeURIComponent(encoded);
    if (key) {
      return { page: 'detail', mediaKey: key, similarAnchorKey: null, publicListSlug: null };
    }
  }

  if (pathname.startsWith('/list/')) {
    const slug = decodeURIComponent(pathname.slice('/list/'.length));
    if (slug) {
      return { page: 'public-list', mediaKey: null, similarAnchorKey: null, publicListSlug: slug };
    }
  }

  const pageFromPath = pathname === '/' ? params.get('page') || 'home' : pathname.slice(1);
  if (pageFromPath === 'discover') {
    const preset: DiscoverPreset = {
      industry: params.get('industry') || undefined,
      region: params.get('region') || params.get('regions') || undefined,
      mediaType: params.get('mediaType') || undefined,
      format: params.get('format') || undefined,
      medium: params.get('medium') || undefined,
      language: params.get('language') || undefined,
      genre: params.get('genre') || params.get('genres') || undefined,
      sortBy: params.get('sortBy') || undefined,
      query: params.get('q') || undefined,
    };
    const hasAny = Object.values(preset).some(Boolean);
    return {
      page: 'discover',
      mediaKey: null,
      similarAnchorKey: null,
      publicListSlug: null,
      discoverPreset: hasAny ? preset : undefined,
    };
  }

  if (pageFromPath === 'similar') {
    return {
      page: 'similar',
      mediaKey: null,
      similarAnchorKey: params.get('anchor') || null,
      publicListSlug: null,
    };
  }

  if (['recommend', 'anime', 'watchlist', 'profile'].includes(pageFromPath)) {
    return {
      page: pageFromPath as AppPage,
      mediaKey: null,
      similarAnchorKey: null,
      publicListSlug: null,
    };
  }

  return { page: 'home', mediaKey: null, similarAnchorKey: null, publicListSlug: null };
}

function buildUrlForRoute(route: RouteState): string {
  if (route.page === 'detail' && route.mediaKey) {
    return `/title/${encodeURIComponent(route.mediaKey)}`;
  }
  if (route.page === 'public-list' && route.publicListSlug) {
    return `/list/${encodeURIComponent(route.publicListSlug)}`;
  }
  if (route.page === 'similar') {
    return route.similarAnchorKey
      ? `/similar?anchor=${encodeURIComponent(route.similarAnchorKey)}`
      : '/similar';
  }
  if (route.page === 'discover') {
    const qs = new URLSearchParams();
    if (route.discoverPreset) {
      if (route.discoverPreset.industry) qs.set('industry', route.discoverPreset.industry);
      if (route.discoverPreset.region) qs.set('region', route.discoverPreset.region);
      if (route.discoverPreset.mediaType) qs.set('mediaType', route.discoverPreset.mediaType);
      if (route.discoverPreset.format) qs.set('format', route.discoverPreset.format);
      if (route.discoverPreset.medium) qs.set('medium', route.discoverPreset.medium);
      if (route.discoverPreset.language) qs.set('language', route.discoverPreset.language);
      if (route.discoverPreset.genre) qs.set('genre', route.discoverPreset.genre);
      if (route.discoverPreset.sortBy) qs.set('sortBy', route.discoverPreset.sortBy);
      if (route.discoverPreset.query) qs.set('q', route.discoverPreset.query);
    }
    const str = qs.toString();
    return str ? `/discover?${str}` : '/discover';
  }
  if (route.page === 'home') return '/';
  return `/${route.page}`;
}

function FlickscapeShell() {
  const { toastMessage } = useApp();
  const [route, setRoute] = useState<RouteState>(() => parseLocationToRoute());

  const pushRoute = useCallback((next: RouteState, replace = false) => {
    const url = buildUrlForRoute(next);
    const current = window.location.pathname + window.location.search;
    if (current !== url) {
      if (replace) window.history.replaceState(next, '', url);
      else window.history.pushState(next, '', url);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocationToRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const titleMap: Record<AppPage, string | null> = {
      home: null,
      discover: 'Discover',
      recommend: 'For You',
      similar: 'Similar Titles',
      anime: 'Anime',
      watchlist: 'My Library',
      profile: 'Profile & Taste',
      detail: 'Title Details',
      'public-list': 'Curated List',
    };
    document.title = formatPageTitle(titleMap[route.page]);
  }, [route.page]);

  const navigate = (nextPage: AppPage) => {
    pushRoute({
      page: nextPage,
      mediaKey: null,
      similarAnchorKey: nextPage === 'similar' ? route.similarAnchorKey : null,
      publicListSlug: null,
    });
  };

  const handleSelectMedia = (key: string) => {
    pushRoute({
      page: 'detail',
      mediaKey: key,
      similarAnchorKey: null,
      publicListSlug: null,
    });
  };

  const handleFindSimilar = (key: string) => {
    pushRoute({
      page: 'similar',
      mediaKey: null,
      similarAnchorKey: key,
      publicListSlug: null,
    });
  };

  const handleNavigateDiscover = (preset?: DiscoverPreset) => {
    pushRoute({
      page: 'discover',
      mediaKey: null,
      similarAnchorKey: null,
      publicListSlug: null,
      discoverPreset: preset,
    });
  };

  const handleBackFromDetail = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigate('home');
    }
  };

  const viewKey =
    route.page === 'detail'
      ? `detail-${route.mediaKey}`
      : route.page === 'public-list'
        ? `public-${route.publicListSlug}`
        : route.page === 'similar'
          ? `similar-${route.similarAnchorKey || 'none'}`
          : route.page;

  return (
    <div className="min-h-screen flex flex-col bg-[#171D19] text-[#F0F1E9]">
      <TopNav
        currentPage={route.page}
        routeKey={viewKey}
        onNavigate={navigate}
        onSelectMedia={handleSelectMedia}
        onFindSimilar={handleFindSimilar}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={viewKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
          >
            {route.page === 'home' && (
              <HomePage
                onSelectMedia={handleSelectMedia}
                onNavigateDiscover={handleNavigateDiscover}
                onNavigateRecommend={() => navigate('recommend')}
                onFindSimilar={handleFindSimilar}
                onNavigateAnime={() => navigate('anime')}
              />
            )}

            {route.page === 'discover' && (
              <DiscoverPage
                initialPreset={route.discoverPreset}
                onSelectMedia={handleSelectMedia}
              />
            )}

            {route.page === 'recommend' && <RecommendPage onSelectMedia={handleSelectMedia} />}

            {route.page === 'similar' && (
              <SimilarPage
                initialAnchorKey={route.similarAnchorKey}
                onSelectMedia={handleSelectMedia}
                onAnchorChange={(anchorKey) => {
                  const url = anchorKey
                    ? `/similar?anchor=${encodeURIComponent(anchorKey)}`
                    : '/similar';
                  window.history.replaceState({ ...route, similarAnchorKey: anchorKey }, '', url);
                }}
              />
            )}

            {route.page === 'anime' && <AnimePage onSelectMedia={handleSelectMedia} />}

            {route.page === 'watchlist' && (
              <WatchlistPage
                onSelectMedia={handleSelectMedia}
                onOpenPublicList={(slug) => {
                  pushRoute({
                    page: 'public-list',
                    mediaKey: null,
                    similarAnchorKey: null,
                    publicListSlug: slug,
                  });
                }}
              />
            )}

            {route.page === 'profile' && <ProfilePage onSelectMedia={handleSelectMedia} />}

            {route.page === 'detail' && route.mediaKey && (
              <DetailPage
                key={route.mediaKey}
                mediaKey={route.mediaKey}
                onBack={handleBackFromDetail}
                onSelectMedia={handleSelectMedia}
                onFindSimilar={handleFindSimilar}
              />
            )}

            {route.page === 'public-list' && route.publicListSlug && (
              <PublicListPage
                shareSlug={route.publicListSlug}
                onBack={() => navigate('home')}
                onSelectMedia={handleSelectMedia}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-[rgba(232,238,228,0.10)] bg-[#171D19] pb-24 md:pb-10">
        <div className="mx-auto flex max-w-[1380px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-10 text-xs text-[#8B968D]">
          <div>
            <p className="font-display text-sm font-semibold text-[#F0F1E9] tracking-tight">
              {APP_BRAND_NAME} <span className="text-[#8B968D] font-normal">— {APP_TAGLINE}</span>
            </p>
            <p className="mt-1 text-[#8B968D]">
              Editorial discovery across global cinema, episodic television, anime, and regional storytelling.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[#B8C1B6]">
            <button type="button" onClick={() => navigate('discover')} className="hover:text-[#F0F1E9] transition-colors">
              Discover
            </button>
            <button type="button" onClick={() => navigate('recommend')} className="hover:text-[#F0F1E9] transition-colors">
              For You
            </button>
            <button type="button" onClick={() => navigate('similar')} className="hover:text-[#F0F1E9] transition-colors">
              Similar Titles
            </button>
            <button type="button" onClick={() => navigate('anime')} className="hover:text-[#F0F1E9] transition-colors">
              Anime
            </button>
            <button type="button" onClick={() => navigate('watchlist')} className="hover:text-[#F0F1E9] transition-colors">
              Library
            </button>
            <button type="button" onClick={() => navigate('profile')} className="hover:text-[#F0F1E9] transition-colors">
              Profile
            </button>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key="flickscape-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-xl border border-[#A3B9A4]/40 bg-[#2B352D] px-4 py-3 text-xs font-medium text-[#F0F1E9] shadow-2xl"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <FlickscapeShell />
      </AppProvider>
    </MotionConfig>
  );
}
