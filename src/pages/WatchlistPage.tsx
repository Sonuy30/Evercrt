import React, { useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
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

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 pb-20 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Your Library & Watchlists
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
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
            className="h-9 rounded-lg border border-white/10 bg-[#14161C] px-3 text-xs text-white"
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
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-9 rounded-lg border border-white/10 bg-[#14161C] px-3 text-xs text-white"
          >
            <option value="recent">Recently Added</option>
            <option value="rating">Highest Rated</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {[
          { id: 'watchlist', label: `Watchlist (${workspace.watchlist.length})` },
          { id: 'history', label: `Watched (${workspace.watchHistory.length})` },
          { id: 'favourites', label: `Favourites (${workspace.favourites.length})` },
          { id: 'lists', label: `Custom Lists (${workspace.customLists.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors tabular-nums ${
              tab === t.id
                ? 'bg-orange-500 text-zinc-950 font-semibold'
                : 'bg-[#14161C] border border-white/10 text-zinc-300 hover:border-white/25'
            }`}
          >
            {t.label}
          </button>
        ))}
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
            emptyText="No favourites marked yet."
            onSelect={onSelectMedia}
          />
        )}

        {tab === 'lists' && (
          <div className="space-y-8">
            <form
              onSubmit={handleCreateList}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-3 rounded-2xl border border-white/10 bg-[#12141A] p-4 items-center"
            >
              <input
                type="text"
                required
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="New custom list name..."
                className="h-10 rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
              />
              <input
                type="text"
                value={newListDesc}
                onChange={(e) => setNewListDesc(e.target.value)}
                placeholder="Short description (optional)"
                className="h-10 rounded-lg border border-white/10 bg-[#0B0C0F] px-3 text-sm text-white"
              />
              <label className="flex items-center gap-2 text-xs text-zinc-300 whitespace-nowrap">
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
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create List
              </button>
            </form>

            {workspace.customLists.length === 0 ? (
              <p className="text-sm text-zinc-400">No custom lists created yet.</p>
            ) : (
              <div className="space-y-6">
                {workspace.customLists.map((list) => (
                  <div
                    key={list.id}
                    className="rounded-2xl border border-white/10 bg-[#12141A] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                      <div>
                        <h2 className="font-display text-lg font-semibold text-white">
                          {list.name}
                        </h2>
                        <p className="text-xs text-zinc-400 tabular-nums">
                          {list.items.length} titles · {list.isPublic ? 'Public' : 'Private'}
                          {list.description ? ` · ${list.description}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {list.isPublic && user && (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenPublicList(list.shareSlug)}
                              className="rounded-lg border border-white/10 bg-[#181B22] px-3 py-1.5 text-xs text-zinc-200 hover:border-orange-500/40"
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
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#181B22] px-3 py-1.5 text-xs text-zinc-200 hover:border-orange-500/40"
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
                          className="rounded-lg border border-white/10 bg-[#181B22] p-2 text-zinc-400 hover:text-red-400"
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
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                        {list.items.map((item) => (
                          <div key={item.mediaKey} className="group">
                            <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-[#14161C]">
                              <button
                                type="button"
                                onClick={() => onSelectMedia(item.mediaKey)}
                                className="h-full w-full block"
                              >
                                <PosterImage
                                  src={item.posterUrl}
                                  alt={item.title}
                                  titleFallback={item.title}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItemFromList(list.id, item.mediaKey)}
                                aria-label={`Remove ${item.title} from ${list.name}`}
                                className="absolute top-2 right-2 rounded-lg bg-black/75 p-1.5 text-zinc-300 hover:text-red-400"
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
      <div className="rounded-2xl border border-white/10 bg-[#12141A] p-12 text-center text-sm text-zinc-400">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-5">
      {items.map((item) => (
        <article key={item.mediaKey} className="group">
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-[#14161C] group-hover:border-orange-500/40">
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
                className="h-full w-full object-cover"
              />
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(item.mediaKey)}
                aria-label={`Remove ${item.title}`}
                className="absolute top-2 right-2 rounded-lg bg-black/75 p-1.5 text-zinc-300 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelect(item.mediaKey)}
            className="mt-2 block text-left text-sm font-medium text-white hover:text-orange-400 line-clamp-1"
          >
            {item.title}
          </button>
          <p className="text-xs text-zinc-400 tabular-nums">
            {item.releaseYear || 'TBA'} · {item.industry}
            {item.rating !== null ? ` · ${item.rating.toFixed(1)}` : ''}
          </p>
        </article>
      ))}
    </div>
  );
}
