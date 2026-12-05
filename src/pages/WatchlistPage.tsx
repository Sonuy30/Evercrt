import React, { useState } from 'react';
import { Copy, Plus, Star, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp, type WatchlistEntry } from '../context/AppContext';
import { PosterImage } from '../components/media/PosterImage';
import { APP_BRAND_NAME } from '../lib/brand';
import type { WatchlistStatus } from '../types/media';

interface WatchlistPageProps {
  onSelectMedia: (key: string) => void;
  onOpenPublicList: (slug: string) => void;
}

const STATUS_OPTIONS: Array<{ value: WatchlistStatus; label: string }> = [
  { value: 'plan_to_watch', label: 'Plan to Watch' },
  { value: 'watching', label: 'Watching' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'dropped', label: 'Dropped' },
];

const STATUS_LABELS: Record<WatchlistStatus, string> = {
  plan_to_watch: 'Plan to Watch',
  watching: 'Watching',
  completed: 'Completed',
  on_hold: 'On Hold',
  dropped: 'Dropped',
};

export function WatchlistPage({ onSelectMedia, onOpenPublicList }: WatchlistPageProps) {
  const {
    user,
    workspace,
    updateWatchlistStatus,
    removeFromWatchlist,
    removeFromHistory,
    deleteList,
    createList,
    removeItemFromList,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'watchlist' | 'history' | 'favourites' | 'ratings' | 'lists'>(
    'watchlist'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | WatchlistStatus>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'recent' | 'rating' | 'title'>('recent');

  const [newListName, setNewListName] = useState('');
  const [newListDesc, setNewListDesc] = useState('');
  const [newListPublic, setNewListPublic] = useState(true);

  const filterAndSort = <T extends { mediaType: string; title: string; rating: number | null }>(
    arr: T[]
  ) => {
    const filtered = arr.filter((item) => {
      if (typeFilter === 'all') return true;
      if (typeFilter === 'anime')
        return item.mediaType === 'anime' || item.mediaType === 'anime_movie';
      return item.mediaType === typeFilter;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'rating') return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    await createList(newListName.trim(), newListDesc.trim(), newListPublic);
    setNewListName('');
    setNewListDesc('');
  };

  const statusCounts = workspace.watchlist.reduce<Record<WatchlistStatus, number>>(
    (acc, item) => {
      const s = item.status || 'plan_to_watch';
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    },
    {
      plan_to_watch: 0,
      watching: 0,
      completed: 0,
      on_hold: 0,
      dropped: 0,
    }
  );

  const watchlistByStatus =
    statusFilter === 'all'
      ? workspace.watchlist
      : workspace.watchlist.filter((w) => (w.status || 'plan_to_watch') === statusFilter);

  const watchlistItems = filterAndSort(watchlistByStatus);
  const historyItems = filterAndSort(workspace.watchHistory);
  const favouriteItems = filterAndSort(workspace.favourites);

  const filteredRatings = [...workspace.ratings]
    .filter((r) => {
      if (typeFilter === 'all') return true;
      if (typeFilter === 'anime') return r.mediaType === 'anime' || r.mediaType === 'anime_movie';
      return r.mediaType === typeFilter;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') return b.score - a.score;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });

  const tabs = [
    { id: 'watchlist' as const, label: 'Watchlist', count: workspace.watchlist.length },
    { id: 'history' as const, label: 'Watched Diary', count: workspace.watchHistory.length },
    { id: 'favourites' as const, label: 'Favourites', count: workspace.favourites.length },
    { id: 'ratings' as const, label: 'Rated', count: workspace.ratings.length },
    { id: 'lists' as const, label: 'Custom Lists', count: workspace.customLists.length },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 pb-24 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(232,238,228,0.10)] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A3B9A4]">
            Personal Library
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F0F1E9]">
            Watchlist &amp; Viewing Log
          </h1>
          <p className="mt-1.5 text-sm text-[#B8C1B6]">
            {user
              ? `Synced across devices with your ${APP_BRAND_NAME} account.`
              : 'Saved locally in guest mode — sign in on Profile anytime to sync across devices.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="lib-type-filter" className="sr-only">
            Filter by format
          </label>
          <select
            id="lib-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
          >
            <option value="all">All Formats</option>
            <option value="movie">Films</option>
            <option value="tv">TV Series</option>
            <option value="anime">Anime</option>
            <option value="documentary">Documentaries</option>
          </select>

          <label htmlFor="lib-sort" className="sr-only">
            Sort library
          </label>
          <select
            id="lib-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'rating' | 'title')}
            className="h-10 rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3 text-xs text-[#F0F1E9] focus:border-[#A3B9A4] focus:outline-none"
          >
            <option value="recent">Recently Added</option>
            <option value="rating">Highest Rated</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      {/* Primary Section Tabs */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-[rgba(232,238,228,0.10)] no-scrollbar">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative shrink-0 py-3.5 text-sm font-medium transition-colors tabular-nums min-h-[44px] ${
                active ? 'text-[#F0F1E9]' : 'text-[#8B968D] hover:text-[#B8C1B6]'
              }`}
            >
              <span>{t.label}</span>
              <span className="ml-2 font-mono text-xs text-[#8B968D]">{t.count}</span>
              {active && (
                <motion.span
                  layoutId="watchlist-tab"
                  transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[#A3B9A4]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Watchlist Status Sub-filter Bar */}
      {tab === 'watchlist' && (
        <div
          className="mt-5 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter watchlist by status"
        >
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
              statusFilter === 'all'
                ? 'bg-[#A3B9A4] text-[#171D19] font-semibold'
                : 'border border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#2B352D]'
            }`}
          >
            All ({workspace.watchlist.length})
          </button>
          {STATUS_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                  active
                    ? 'bg-[#A3B9A4] text-[#171D19] font-semibold'
                    : 'border border-[rgba(232,238,228,0.10)] bg-[#222A24] text-[#B8C1B6] hover:bg-[#2B352D]'
                }`}
              >
                {opt.label} ({statusCounts[opt.value] || 0})
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-7">
        {tab === 'watchlist' && (
          <WatchlistStatusGrid
            items={watchlistItems}
            emptyText={
              statusFilter === 'all'
                ? 'Your watchlist is empty. Open any title and add it to your library to track your progress.'
                : `No titles marked as "${STATUS_LABELS[statusFilter]}".`
            }
            onSelect={onSelectMedia}
            onChangeStatus={updateWatchlistStatus}
            onRemove={removeFromWatchlist}
          />
        )}

        {tab === 'history' && (
          <LibraryGrid
            items={historyItems}
            emptyText="No watched titles logged yet. Mark films, series, or anime as watched on their detail pages to build your taste profile."
            onSelect={onSelectMedia}
            onRemove={removeFromHistory}
          />
        )}

        {tab === 'favourites' && (
          <LibraryGrid
            items={favouriteItems}
            emptyText="No favourites marked yet. Favourite standout titles from any detail page to strengthen your recommendations."
            onSelect={onSelectMedia}
          />
        )}

        {tab === 'ratings' && (
          <>
            {filteredRatings.length === 0 ? (
              <div className="border-y border-[rgba(232,238,228,0.10)] py-16 text-center text-sm text-[#8B968D]">
                No personal ratings yet. Rate titles out of 10 on their detail pages to tune your
                recommendation profile.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4 sm:gap-5">
                {filteredRatings.map((item) => (
                  <article key={item.mediaKey} className="group">
                    <button
                      type="button"
                      onClick={() => onSelectMedia(item.mediaKey)}
                      aria-label={`Open ${item.title}`}
                      className="relative block aspect-[2/3] w-full overflow-hidden rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] group-hover:border-[#A3B9A4]/50 transition-colors"
                    >
                      <PosterImage
                        src={item.posterUrl}
                        alt={item.title}
                        titleFallback={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-[#171D19]/90 px-2 py-0.5 font-mono text-xs font-semibold text-[#C6AD7C] tabular-nums border border-[rgba(232,238,228,0.10)]">
                        <Star className="h-3 w-3 fill-[#C6AD7C] text-[#C6AD7C]" aria-hidden="true" />
                        {item.score}/10
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectMedia(item.mediaKey)}
                      className="mt-2.5 block text-left text-sm font-medium text-[#F0F1E9] hover:text-[#A3B9A4] line-clamp-1"
                    >
                      {item.title}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'lists' && (
          <div className="space-y-8">
            <form
              onSubmit={handleCreateList}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-3 border-b border-[rgba(232,238,228,0.10)] pb-8 items-center"
            >
              <input
                type="text"
                required
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="New custom list name..."
                className="h-11 rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3.5 text-sm text-[#F0F1E9] placeholder:text-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
              />
              <input
                type="text"
                value={newListDesc}
                onChange={(e) => setNewListDesc(e.target.value)}
                placeholder="Short description (optional)"
                className="h-11 rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3.5 text-sm text-[#F0F1E9] placeholder:text-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
              />
              <label className="flex min-h-[44px] items-center gap-2 px-1 text-xs text-[#B8C1B6] whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={newListPublic}
                  onChange={(e) => setNewListPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#A3B9A4]"
                />
                Public
              </label>
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#A3B9A4] px-5 text-xs font-semibold text-[#171D19] hover:bg-[#B6CDB6] transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create List
              </button>
            </form>

            {workspace.customLists.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#8B968D]">
                No custom lists created yet. Create a list above to curate double features,
                seasonal watchlists, or regional picks.
              </p>
            ) : (
              <div className="divide-y divide-[rgba(232,238,228,0.10)]">
                {workspace.customLists.map((list) => (
                  <div key={list.id} className="py-6 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-[#F0F1E9]">
                          {list.name}
                        </h2>
                        <p className="mt-1 text-xs text-[#8B968D] tabular-nums">
                          {list.items.length} {list.items.length === 1 ? 'title' : 'titles'} ·{' '}
                          {list.isPublic ? 'Public' : 'Private'}
                          {list.description ? ` · ${list.description}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {list.isPublic && user && (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenPublicList(list.shareSlug)}
                              className="min-h-[38px] rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3 py-1.5 text-xs text-[#F0F1E9] hover:border-[#A3B9A4]/50 transition-colors"
                            >
                              Preview Shared Page
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  `${window.location.origin}/list/${encodeURIComponent(list.shareSlug)}`
                                );
                                showToast('Share link copied');
                              }}
                              aria-label={`Copy share link for ${list.name}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] px-3 py-1.5 text-xs text-[#F0F1E9] hover:border-[#A3B9A4]/50 transition-colors"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Copy Link
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteList(list.id)}
                          aria-label={`Delete list ${list.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[rgba(232,238,228,0.12)] bg-[#222A24] text-[#8B968D] hover:text-[#D98B8B] hover:border-[#D98B8B]/40 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {list.items.length === 0 ? (
                      <p className="pt-4 text-xs text-[#8B968D]">
                        Add titles to this list from any film, series, or anime detail page.
                      </p>
                    ) : (
                      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4 sm:gap-5">
                        {list.items.map((item) => (
                          <div key={item.mediaKey} className="group">
                            <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] group-hover:border-[#A3B9A4]/50 transition-colors">
                              <button
                                type="button"
                                onClick={() => onSelectMedia(item.mediaKey)}
                                className="h-full w-full block"
                              >
                                <PosterImage
                                  src={item.posterUrl}
                                  alt={item.title}
                                  titleFallback={item.title}
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItemFromList(list.id, item.mediaKey)}
                                aria-label={`Remove ${item.title} from ${list.name}`}
                                className="absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#171D19]/85 text-[#B8C1B6] hover:text-[#D98B8B]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="mt-2 text-xs font-medium text-[#F0F1E9] line-clamp-1">
                              {item.title}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function WatchlistStatusGrid({
  items,
  emptyText,
  onSelect,
  onChangeStatus,
  onRemove,
}: {
  items: WatchlistEntry[];
  emptyText: string;
  onSelect: (key: string) => void;
  onChangeStatus: (mediaKey: string, status: WatchlistStatus) => void;
  onRemove: (key: string) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="border-y border-[rgba(232,238,228,0.10)] py-16 text-center text-sm text-[#8B968D]">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4 sm:gap-5">
      {items.map((item) => (
        <article key={item.mediaKey} className="group flex flex-col">
          <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] group-hover:border-[#A3B9A4]/50 transition-colors">
            <button
              type="button"
              onClick={() => onSelect(item.mediaKey)}
              aria-label={`Open ${item.title}`}
              className="h-full w-full block"
            >
              <PosterImage
                src={item.posterUrl}
                alt={item.title}
                titleFallback={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.mediaKey)}
              aria-label={`Remove ${item.title}`}
              className="hidden sm:flex absolute top-2 right-2 h-8 w-8 items-center justify-center rounded-lg bg-[#171D19]/85 text-[#B8C1B6] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#D98B8B] transition-opacity"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2.5 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelect(item.mediaKey)}
                className="block text-left text-sm font-medium text-[#F0F1E9] hover:text-[#A3B9A4] line-clamp-1"
              >
                {item.title}
              </button>
              <p className="mt-0.5 text-xs text-[#8B968D] tabular-nums">
                {item.releaseYear || 'TBA'} · {item.industry}
                {item.rating !== null ? ` · ${item.rating.toFixed(1)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemove(item.mediaKey)}
              aria-label={`Remove ${item.title}`}
              className="flex sm:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#8B968D] hover:text-[#D98B8B]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <label className="sr-only" htmlFor={`status-${item.mediaKey}`}>
            Watch status for {item.title}
          </label>
          <select
            id={`status-${item.mediaKey}`}
            value={item.status || 'plan_to_watch'}
            onChange={(e) => onChangeStatus(item.mediaKey, e.target.value as WatchlistStatus)}
            className="mt-2 h-8 w-full rounded-md border border-[rgba(232,238,228,0.10)] bg-[#222A24] px-2 text-[11px] font-medium text-[#B8C1B6] focus:border-[#A3B9A4] focus:outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </article>
      ))}
    </div>
  );
}

function LibraryGrid({
  items,
  emptyText,
  onSelect,
  onRemove,
}: {
  items: Array<{
    mediaKey: string;
    title: string;
    mediaType: string;
    industry: string;
    posterUrl: string;
    releaseYear: number | null;
    rating: number | null;
    ratingSource: string;
  }>;
  emptyText: string;
  onSelect: (key: string) => void;
  onRemove?: (key: string) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="border-y border-[rgba(232,238,228,0.10)] py-16 text-center text-sm text-[#8B968D]">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4 sm:gap-5">
      {items.map((item) => (
        <article key={item.mediaKey} className="group">
          <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-[rgba(232,238,228,0.10)] bg-[#222A24] group-hover:border-[#A3B9A4]/50 transition-colors">
            <button
              type="button"
              onClick={() => onSelect(item.mediaKey)}
              aria-label={`Open ${item.title}`}
              className="h-full w-full block"
            >
              <PosterImage
                src={item.posterUrl}
                alt={item.title}
                titleFallback={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.mediaKey)}
                aria-label={`Remove ${item.title}`}
                className="hidden sm:flex absolute top-2 right-2 h-8 w-8 items-center justify-center rounded-lg bg-[#171D19]/85 text-[#B8C1B6] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#D98B8B] transition-opacity"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="mt-2.5 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelect(item.mediaKey)}
                className="block text-left text-sm font-medium text-[#F0F1E9] hover:text-[#A3B9A4] line-clamp-1"
              >
                {item.title}
              </button>
              <p className="mt-0.5 text-xs text-[#8B968D] tabular-nums">
                {item.releaseYear || 'TBA'} · {item.industry}
                {item.rating !== null ? ` · ${item.rating.toFixed(1)}` : ''}
              </p>
            </div>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.mediaKey)}
                aria-label={`Remove ${item.title}`}
                className="flex sm:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#8B968D] hover:text-[#D98B8B]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
