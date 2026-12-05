import { useEffect, useState } from 'react';
import { Bookmark, Compass, Film, Home, Sparkles, Tv } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { GlobalSearchBar } from '../navigation/GlobalSearchBar';

export type AppPage =
  | 'home'
  | 'discover'
  | 'recommend'
  | 'similar'
  | 'anime'
  | 'watchlist'
  | 'profile'
  | 'detail'
  | 'public-list';

interface TopNavProps {
  currentPage: AppPage;
  routeKey: string;
  onNavigate: (page: AppPage) => void;
  onSelectMedia: (key: string) => void;
  onFindSimilar: (key: string) => void;
}

const NAV_LINKS: Array<{ page: AppPage; label: string }> = [
  { page: 'home', label: 'Home' },
  { page: 'discover', label: 'Discover' },
  { page: 'recommend', label: 'Recommend' },
  { page: 'similar', label: 'Similar' },
  { page: 'anime', label: 'Anime' },
  { page: 'watchlist', label: 'Watchlist' },
];

export function TopNav({
  currentPage,
  routeKey,
  onNavigate,
  onSelectMedia,
  onFindSimilar,
}: TopNavProps) {
  const { user, workspace, signInWithGoogle } = useApp();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isHomeOverlay = currentPage === 'home' && !scrolled;

  return (
    <>
      <header
        className={`z-40 transition-colors duration-200 ${
          currentPage === 'home' ? 'fixed top-0 inset-x-0' : 'sticky top-0'
        } ${
          isHomeOverlay
            ? 'border-b border-transparent bg-gradient-to-b from-[#090A0D]/85 via-[#090A0D]/45 to-transparent'
            : 'border-b border-white/[0.08] bg-[#090A0D]/95 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Wordmark + Primary Nav */}
          <div className="flex items-center gap-5 lg:gap-8 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-xl font-bold tracking-[-0.03em] text-zinc-100 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
            >
              Ever<span className="text-orange-500">Ctrl</span>
            </button>

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-4 lg:gap-6">
              {NAV_LINKS.map((link) => {
                const active = currentPage === link.page;
                return (
                  <button
                    key={link.page}
                    type="button"
                    onClick={() => onNavigate(link.page)}
                    className={`relative py-1.5 text-[13px] lg:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-white' : 'text-zinc-300/80 hover:text-white'
                    }`}
                  >
                    {link.label}
                    {active && (
                      <motion.span
                        layoutId="everctrl-nav-underline"
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-x-0 -bottom-[14px] h-[2px] bg-orange-500"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 2: Integrated Global Search + Profile / Sign-In */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <GlobalSearchBar
              routeKey={routeKey}
              onSelectMedia={onSelectMedia}
              onFindSimilar={onFindSimilar}
            />

            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="h-9 px-3.5 text-xs font-medium rounded-md border border-white/12 bg-[#14171E]/90 text-zinc-100 hover:border-orange-500/50 transition-colors whitespace-nowrap shrink-0 max-w-[140px] truncate"
              >
                {workspace.displayName || 'Profile'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (currentPage === 'profile') {
                    signInWithGoogle();
                  } else {
                    onNavigate('profile');
                  }
                }}
                className="h-9 px-3.5 sm:px-4 text-xs font-semibold rounded-md bg-orange-500 text-zinc-950 hover:bg-orange-400 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation (56px <= 7% of 844px mobile viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-white/[0.08] bg-[#090A0D]/95 backdrop-blur-md md:hidden"
      >
        {[
          { page: 'home' as AppPage, label: 'Home', Icon: Home },
          { page: 'discover' as AppPage, label: 'Discover', Icon: Compass },
          { page: 'recommend' as AppPage, label: 'For You', Icon: Sparkles },
          { page: 'anime' as AppPage, label: 'Anime', Icon: Tv },
          { page: 'watchlist' as AppPage, label: 'Library', Icon: Bookmark },
          { page: 'similar' as AppPage, label: 'Similar', Icon: Film },
        ].map(({ page, label, Icon }) => {
          const active = currentPage === page;
          return (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              className={`relative flex flex-1 min-w-0 min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-orange-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
