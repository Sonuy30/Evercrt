import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { AppPage, TopNav } from './components/layout/TopNav';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { RecommendPage } from './pages/RecommendPage';
import { SimilarPage } from './pages/SimilarPage';
import { AnimePage } from './pages/AnimePage';
import { DetailPage } from './pages/DetailPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicListPage } from './pages/PublicListPage';

function EverCtrlShell() {
  const { toastMessage } = useApp();
  const [page, setPage] = useState<AppPage>('home');
  const [previousPage, setPreviousPage] = useState<AppPage>('home');
  const [selectedMediaKey, setSelectedMediaKey] = useState<string | null>(null);
  const [similarAnchorKey, setSimilarAnchorKey] = useState<string | null>(null);
  const [publicListSlug, setPublicListSlug] = useState<string | null>(null);
  const [discoverPreset, setDiscoverPreset] = useState<
    { industry?: string; mediaType?: string; sortBy?: string } | undefined
  >(undefined);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mediaParam = params.get('media');
    const listParam = params.get('list');
    const pageParam = params.get('page') as AppPage | null;
    if (mediaParam) {
      setSelectedMediaKey(mediaParam);
      setPage('detail');
    } else if (listParam) {
      setPublicListSlug(listParam);
      setPage('public-list');
    } else if (
      pageParam &&
      ['home', 'discover', 'recommend', 'similar', 'anime', 'watchlist', 'profile'].includes(
        pageParam
      )
    ) {
      setPage(pageParam);
    }
  }, []);

  const navigate = (nextPage: AppPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMedia = (key: string) => {
    if (page !== 'detail') setPreviousPage(page);
    setSelectedMediaKey(key);
    setPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFindSimilar = (key: string) => {
    setSimilarAnchorKey(key);
    setPage('similar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateDiscover = (preset?: {
    industry?: string;
    mediaType?: string;
    sortBy?: string;
  }) => {
    setDiscoverPreset(preset);
    setPage('discover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const viewKey =
    page === 'detail'
      ? `detail-${selectedMediaKey}`
      : page === 'public-list'
        ? `public-${publicListSlug}`
        : page;

  return (
    <div className="min-h-screen flex flex-col bg-[#090A0D] text-[#F4F4F5]">
      <TopNav
        currentPage={page}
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
            {page === 'home' && (
              <HomePage
                onSelectMedia={handleSelectMedia}
                onNavigateDiscover={handleNavigateDiscover}
                onNavigateRecommend={() => navigate('recommend')}
                onFindSimilar={handleFindSimilar}
                onNavigateAnime={() => navigate('anime')}
              />
            )}

            {page === 'discover' && (
              <DiscoverPage initialPreset={discoverPreset} onSelectMedia={handleSelectMedia} />
            )}

            {page === 'recommend' && <RecommendPage onSelectMedia={handleSelectMedia} />}

            {page === 'similar' && (
              <SimilarPage initialAnchorKey={similarAnchorKey} onSelectMedia={handleSelectMedia} />
            )}

            {page === 'anime' && <AnimePage onSelectMedia={handleSelectMedia} />}

            {page === 'watchlist' && (
              <WatchlistPage
                onSelectMedia={handleSelectMedia}
                onOpenPublicList={(slug) => {
                  setPublicListSlug(slug);
                  navigate('public-list');
                }}
              />
            )}

            {page === 'profile' && <ProfilePage onSelectMedia={handleSelectMedia} />}

            {page === 'detail' && selectedMediaKey && (
              <DetailPage
                key={selectedMediaKey}
                mediaKey={selectedMediaKey}
                onBack={() => navigate(previousPage)}
                onSelectMedia={handleSelectMedia}
                onFindSimilar={handleFindSimilar}
              />
            )}

            {page === 'public-list' && publicListSlug && (
              <PublicListPage
                shareSlug={publicListSlug}
                onBack={() => navigate('home')}
                onSelectMedia={handleSelectMedia}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/[0.08] bg-[#090A0D] pb-20 md:pb-8">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-10 text-xs text-zinc-500">
          <div>
            <p className="font-display text-sm font-semibold text-zinc-200">
              Ever<span className="text-orange-500">Ctrl</span> — Discover something worth watching.
            </p>
            <p className="mt-1">
              Global entertainment discovery across movies, web series, anime, and regional cinema.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigate('discover')} className="hover:text-zinc-200">
              Discover
            </button>
            <button type="button" onClick={() => navigate('recommend')} className="hover:text-zinc-200">
              Recommendations
            </button>
            <button type="button" onClick={() => navigate('similar')} className="hover:text-zinc-200">
              Similar Titles
            </button>
            <button type="button" onClick={() => navigate('anime')} className="hover:text-zinc-200">
              Anime Hub
            </button>
            <button type="button" onClick={() => navigate('profile')} className="hover:text-zinc-200">
              Preferences
            </button>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key="everctrl-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-lg border border-orange-500/40 bg-[#111318] px-4 py-3 text-xs font-medium text-white shadow-2xl"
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
        <EverCtrlShell />
      </AppProvider>
    </MotionConfig>
  );
}
