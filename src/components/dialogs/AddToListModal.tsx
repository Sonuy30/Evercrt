import React, { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { MediaItem } from '../../types/media';

interface AddToListModalProps {
  item: MediaItem;
  onClose: () => void;
}

export function AddToListModal({ item, onClose }: AddToListModalProps) {
  const { workspace, addItemToList, removeItemFromList, createList } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    const list = await createList(name.trim(), description.trim(), isPublic);
    if (list) {
      await addItemToList(list.id, item);
      setName('');
      setDescription('');
    }
    setCreating(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-to-list-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md rounded-xl border border-white/[0.12] bg-[#111318] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="add-to-list-title" className="font-display text-lg font-semibold text-white">
              Save to Custom List
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400 line-clamp-1">{item.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
          {workspace.customLists.length === 0 ? (
            <p className="py-3 text-sm text-zinc-400">
              You have no custom lists yet. Create your first list below.
            </p>
          ) : (
            workspace.customLists.map((list) => {
              const hasItem = list.items.some((i) => i.mediaKey === item.key);
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() =>
                    hasItem ? removeItemFromList(list.id, item.key) : addItemToList(list.id, item)
                  }
                  className={`flex min-h-[52px] w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    hasItem
                      ? 'border-orange-500/60 bg-orange-500/10 text-white'
                      : 'border-white/[0.08] bg-[#171A21] text-zinc-200 hover:border-white/25'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium">{list.name}</p>
                    <p className="text-xs text-zinc-400 tabular-nums">
                      {list.items.length} titles · {list.isPublic ? 'Public' : 'Private'}
                    </p>
                  </div>
                  {hasItem ? (
                    <Check className="h-4 w-4 text-orange-400" />
                  ) : (
                    <Plus className="h-4 w-4 text-zinc-400" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <form onSubmit={handleCreate} className="mt-5 border-t border-white/[0.08] pt-4 space-y-3">
          <p className="text-xs font-medium text-zinc-300">Create a new list</p>
          <div>
            <label htmlFor="new-list-name" className="sr-only">
              List name
            </label>
            <input
              id="new-list-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekend Korean Thrillers"
              className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="new-list-desc" className="sr-only">
              List description
            </label>
            <input
              id="new-list-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional note or theme"
              className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#090A0D] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
            />
          </div>
          <label className="flex min-h-[36px] items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#090A0D] accent-orange-500"
            />
            Make list publicly shareable
          </label>
          <button
            type="submit"
            disabled={creating || !name.trim()}
            className="min-h-[42px] w-full rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-orange-400 disabled:opacity-50 transition-colors"
          >
            {creating ? 'Creating...' : 'Create & Add Title'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
