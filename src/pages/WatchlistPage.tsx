import React, { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { PosterImage } from '../components/media/PosterImage';

interface WatchlistPageProps {
  onSelectMedia: (key: string) => void;
  onOpenPublicList: (slug: string) => void;
}

export function WatchlistPage({ onSelectMedia, onOpenPublicList }: WatchlistPageProps) {
  const {
    user,
    workspace,
    removeFromWatchlist,
    removeFromHistory,
    deleteList,
    createList,
    removeItemFromList,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'watchlist' | 'history' | 'favourites' | 'lists'>('watchlist');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'recent' | 'rating' | 'title'>('recent');

  const [newListName, setNewListName] = useState('');
  const [newListDesc, setNewListDesc] = useState('');
  const [newListPublic, setNewListPublic] = useState(true);

  const filterAndSort = <
    T extends { mediaType: string; title: string; rating: number | null }
  >(
    arr: T[]
  ) => {
    const filtered = arr.filter((item) => {
      if (typeFilter === 'all') return true;
      if (typeFilter === 'anime') return item.mediaType === 'anime' || item.mediaType === 'anime_movie';
      return item.mediaType === typeFilter;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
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

  const watchlistItems = filterAndSort(workspace.watchlist);
  const historyItems = filterAndSort(workspace.watchHistory);
  const favouriteItems = filterAndSort(workspace.favourites);

  const tabs = [
    { id: 'watchlist' as const, label: 'Watchlist', count: workspace.watchlist.length },
    { id: 'history' as const, label: 'Watched', count: workspace.watchHistory.length },
    { id: 'favourites' as const, label: 'Favourites', count: workspace.favourites.length },
    { id: 'lists' as const, label: 'Custom Lists', count: workspace.customLists.length },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 pb-24 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-orange-400">
            Personal Archive
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            Your Library & Watchlists
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            {user
              ? 'Synced across devices with your EverCtrl account.'
              : 'Saved locally in guest mode — sign in on Profile anytime to sync to the cloud.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="lib-type-filter" className="sr-only">
            Filter by content type
          </label>
          <select
            id="lib-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 rounded-lg border border-white/[0.1] bg-[#111318] px-3 text-xs text-white focus:border-orange-500/60 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="movie">Movies</option>
            <option value="tv">TV Series</option>
            <option value="anime">Anime</option>
          </select>

          <label htmlFor="lib-sort" className="sr-only">
            Sort library
          </label>
          <select
            id="lib-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'rating' | 'title')}
            className="h-10 rounded-lg border border-white/[0.1] bg-[#111318] px-3 text-xs text-white focus:border-orange-500/60 focus:outline-none"
          >
            <option value="recent">Recently Added</option>
            <option value="rating">Highest Rated</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      {/* Editorial underline tab bar */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-white/[0.08] no-scrollbar">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative shrink-0 py-3.5 text-sm font-medium transition-colors tabular-nums min-h-[44px] ${
                active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span>{t.label}</span>
              <span className="ml-2 font-mono text-xs text-zinc-500">{t.count}</span>
              {active && (
                <motion.span
                  layoutId="watchlist-tab"
                  transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-orange-500"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        {tab === 'watchlist' && (
          <LibraryGrid
            items={watchlistItems}
            emptyText="Your watchlist is empty. Explore titles and click the bookmark icon to save them here."
            onSelect={onSelectMedia}
            onRemove={removeFromWatchlist}
          />
        )}

        {tab === 'history' && (
          <LibraryGrid
            items={historyItems}
            emptyText="No watched titles logged yet. Mark movies or series as watched on their detail pages."
            onSelect={onSelectMedia}
            onRemove={removeFromHistory}
          />
        )}

        {tab === 'favourites' && (
          <LibraryGrid
            items={favouriteItems}
            emptyText="No favourites marked yet. Heart your standout titles from any detail page."
            onSelect={onSelectMedia}
          />
        )}

        {tab === 'lists' && (
          <div className="space-y-8">
            <form
              onSubmit={handleCreateList}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-3 border-b border-white/[0.08] pb-8 items-center"
            >
              <input
                type="text"
                required
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="New custom list name..."
                className="h-11 rounded-lg border border-white/[0.1] bg-[#111318] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
              />
              <input
                type="text"
                value={newListDesc}
                onChange={(e) => setNewListDesc(e.target.value)}
                placeholder="Short description (optional)"
                className="h-11 rounded-lg border border-white/[0.1] bg-[#111318] px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
              />
              <label className="flex min-h-[44px] items-center gap-2 px-1 text-xs text-zinc-300 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={newListPublic}
                  onChange={(e) => setNewListPublic(e.target.checked)}
                  className="h-4 w-4 accent-orange-500"
                />
                Public
              </label>
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-5 text-xs font-semibold text-zinc-950 hover:bg-orange-400 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create List
              </button>
            </form>

            {workspace.customLists.length === 0 ? (
              <p className="py-12 text-center text-sm text-zinc-400">
                No custom lists created yet.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.08]">
                {workspace.customLists.map((list) => (
                  <div key={list.id} className="py-6 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-white">
                          {list.name}
                        </h2>
                        <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                          {list.items.length} titles · {list.isPublic ? 'Public' : 'Private'}
                          {list.description ? ` · ${list.description}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {list.isPublic && user && (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenPublicList(list.shareSlug)}
                              className="min-h-[38px] rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-1.5 text-xs text-zinc-200 hover:border-orange-500/40"
                            >
                              Preview Shared Page
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  `${window.location.origin}/?list=${list.shareSlug}`
                                );
                                showToast('Share link copied');
                              }}
                              aria-label={`Copy share link for ${list.name}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#111318] px-3 py-1.5 text-xs text-zinc-200 hover:border-orange-500/40"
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
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#111318] text-zinc-400 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {list.items.length === 0 ? (
                      <p className="pt-4 text-xs text-zinc-500">
                        Add titles to this list from any movie, series, or anime detail page.
                      </p>
                    ) : (
                      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4 sm:gap-5">
                        {list.items.map((item) => (
                          <div key={item.mediaKey} className="group">
                            <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-white/[0.08] bg-[#111318] group-hover:border-orange-500/40 transition-colors">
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
                                className="absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#090A0D]/80 text-zinc-300 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="mt-2 text-xs font-medium text-white line-clamp-1">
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
      <div className="border-y border-white/[0.08] py-16 text-center text-sm text-zinc-400">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4 sm:gap-5">
      {items.map((item) => (
        <article key={item.mediaKey} className="group">
          <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-white/[0.08] bg-[#111318] group-hover:border-orange-500/40 transition-colors">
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
                className="hidden sm:flex absolute top-2 right-2 h-8 w-8 items-center justify-center rounded-lg bg-[#090A0D]/80 text-zinc-300 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-red-400 transition-opacity"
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
                className="block text-left text-sm font-medium text-white hover:text-orange-400 line-clamp-1"
              >
                {item.title}
              </button>
              <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                {item.releaseYear || 'TBA'} · {item.industry}
                {item.rating !== null ? ` · ${item.rating.toFixed(1)}` : ''}
              </p>
            </div>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.mediaKey)}
                aria-label={`Remove ${item.title}`}
                className="flex sm:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:text-red-400"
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
