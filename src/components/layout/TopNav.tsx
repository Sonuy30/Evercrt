import { Bookmark, Compass, Film, Home, Sparkles, Tv } from 'lucide-react';
import { useApp } from '../../context/AppContext';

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
  onNavigate: (page: AppPage) => void;
}

const NAV_LINKS: Array<{ page: AppPage; label: string }> = [
  { page: 'discover', label: 'Discover' },
  { page: 'recommend', label: 'Recommend' },
  { page: 'similar', label: 'Similar' },
  { page: 'anime', label: 'Anime' },
  { page: 'watchlist', label: 'Watchlist' },
];

export function TopNav({ currentPage, onNavigate }: TopNavProps) {
  const { user, workspace, signInWithGoogle } = useApp();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0C0F]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            Ever<span className="text-orange-500">Ctrl</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => {
              const active = currentPage === link.page;
              return (
                <button
                  key={link.page}
                  type="button"
                  onClick={() => onNavigate(link.page)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-orange-500" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#181B22] border border-white/10 text-zinc-100 hover:border-orange-500/50 transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate"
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
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-orange-500 text-zinc-950 hover:bg-orange-400 transition-colors whitespace-nowrap shrink-0"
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
        className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-white/[0.08] bg-[#0B0C0F]/95 backdrop-blur-md md:hidden"
      >
        {[
          { page: 'home' as AppPage, label: 'Home', Icon: Home },
          { page: 'discover' as AppPage, label: 'Discover', Icon: Compass },
          { page: 'recommend' as AppPage, label: 'For You', Icon: Sparkles },
          { page: 'anime' as AppPage, label: 'Anime', Icon: Tv },
          { page: 'watchlist' as AppPage, label: 'Watchlist', Icon: Bookmark },
        ].map(({ page, label, Icon }) => {
          const active = currentPage === page;
          return (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              className={`flex flex-1 min-w-0 min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-orange-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onNavigate('similar')}
          aria-label="Find similar titles"
          className={`flex flex-1 min-w-0 min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            currentPage === 'similar' ? 'text-orange-400' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Film className="h-4 w-4" aria-hidden="true" />
          <span className="truncate">Similar</span>
        </button>
      </nav>
    </>
  );
}
