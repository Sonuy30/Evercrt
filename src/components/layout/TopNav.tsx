import {
  Bookmark,
  Compass,
  Flame,
  Globe,
  Home,
  LogIn,
  Search,
  Sparkles,
  Tv,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { APP_BRAND_NAME } from '../../lib/brand';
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
  routeKey?: string;
  onNavigate: (page: AppPage) => void;
  onSelectMedia: (key: string) => void;
  onFindSimilar: (key: string) => void;
}

const REGIONS = [
  { code: 'IN', label: 'India' },
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'CA', label: 'Canada' },
  { code: 'AU', label: 'Australia' },
  { code: 'JP', label: 'Japan' },
  { code: 'KR', label: 'South Korea' },
];

const NAV_ITEMS: Array<{ id: AppPage; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'discover', label: 'Discover' },
  { id: 'recommend', label: 'For You' },
  { id: 'similar', label: 'Similar' },
  { id: 'anime', label: 'Anime' },
  { id: 'watchlist', label: 'Library' },
];

export function TopNav({
  currentPage,
  routeKey,
  onNavigate,
  onSelectMedia,
  onFindSimilar,
}: TopNavProps) {
  const { user, region, setRegion, signInWithGoogle, workspace } = useApp();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[rgba(232,238,228,0.10)] bg-[#171D19]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 xl:gap-4 px-4 sm:px-6 lg:px-6 xl:px-10">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 shrink-0 focus:outline-none group"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#A3B9A4]/35 bg-[#222A24] text-[#A3B9A4] transition-colors group-hover:border-[#A3B9A4]/60">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" />
                <path d="M10 9.2L15.2 12L10 14.8V9.2Z" fill="currentColor" />
              </svg>
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-[#F0F1E9] whitespace-nowrap">
              {APP_BRAND_NAME}
            </span>
          </button>

          {/* Primary Desktop Navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-0.5 xl:gap-1 shrink-0">
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative whitespace-nowrap rounded-lg px-2.5 xl:px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#2B352D] text-[#F0F1E9]'
                      : 'text-[#B8C1B6] hover:bg-[#222A24] hover:text-[#F0F1E9]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0.5 left-2.5 right-2.5 xl:left-3 xl:right-3 h-0.5 rounded-full bg-[#A3B9A4]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Search + Region + Profile */}
          <div className="flex items-center gap-2 xl:gap-2.5 flex-1 lg:flex-initial justify-end min-w-0">
            <div className="hidden md:block flex-1 lg:flex-none lg:w-44 xl:w-64">
              <GlobalSearchBar
                onSelectMedia={onSelectMedia}
                onFindSimilar={onFindSimilar}
                routeKey={routeKey}
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="flex md:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] text-[#B8C1B6]"
            >
              {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            <label className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-2.5 h-9 text-xs text-[#B8C1B6]">
              <Globe className="h-3.5 w-3.5 text-[#A3B9A4]" aria-hidden="true" />
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="Streaming region"
                className="bg-transparent text-xs font-medium text-[#F0F1E9] focus:outline-none cursor-pointer"
              >
                {REGIONS.map((r) => (
                  <option key={r.code} value={r.code} className="bg-[#222A24] text-[#F0F1E9]">
                    {r.code}
                  </option>
                ))}
              </select>
            </label>

            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-label="Profile and preferences"
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg border h-9 px-2.5 text-xs font-medium transition-colors ${
                  currentPage === 'profile'
                    ? 'border-[#A3B9A4]/60 bg-[#2B352D] text-[#F0F1E9]'
                    : 'border-[rgba(232,238,228,0.12)] bg-[#222A24] text-[#F0F1E9] hover:bg-[#333E35]'
                }`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    className="h-5 w-5 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="h-4 w-4 text-[#A3B9A4]" />
                )}
                <span className="hidden sm:inline max-w-[96px] truncate">
                  {workspace.displayName || 'Profile'}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  aria-label="Guest profile and preferences"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                    currentPage === 'profile'
                      ? 'border-[#A3B9A4]/60 bg-[#2B352D] text-[#F0F1E9]'
                      : 'border-[rgba(232,238,228,0.12)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#333E35] hover:text-[#F0F1E9]'
                  }`}
                >
                  <User className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="hidden sm:inline-flex whitespace-nowrap items-center gap-1.5 rounded-lg bg-[#A3B9A4] h-9 px-3 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile expandable search drawer */}
        {mobileSearchOpen && (
          <div className="md:hidden border-t border-[rgba(232,238,228,0.10)] bg-[#171D19] px-4 py-3">
            <GlobalSearchBar
              onSelectMedia={(k) => {
                setMobileSearchOpen(false);
                onSelectMedia(k);
              }}
              onFindSimilar={(k) => {
                setMobileSearchOpen(false);
                onFindSimilar(k);
              }}
              routeKey={routeKey}
            />
          </div>
        )}
      </header>

      {/* Mobile / Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex lg:hidden items-center justify-around border-t border-[rgba(232,238,228,0.10)] bg-[#171D19]/95 px-2 py-1.5 backdrop-blur-md"
      >
        {[
          { id: 'home' as AppPage, label: 'Home', icon: Home },
          { id: 'discover' as AppPage, label: 'Discover', icon: Compass },
          { id: 'recommend' as AppPage, label: 'For You', icon: Sparkles },
          { id: 'anime' as AppPage, label: 'Anime', icon: Tv },
          { id: 'watchlist' as AppPage, label: 'Library', icon: Bookmark },
        ].map(({ id, label, icon: Icon }) => {
          const active = currentPage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`flex min-h-[44px] min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                active ? 'text-[#A3B9A4]' : 'text-[#8B968D] hover:text-[#F0F1E9]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onNavigate('similar')}
          className={`hidden sm:flex min-h-[44px] min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
            currentPage === 'similar' ? 'text-[#A3B9A4]' : 'text-[#8B968D] hover:text-[#F0F1E9]'
          }`}
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          <span>Similar</span>
        </button>
      </nav>
    </>
  );
}
