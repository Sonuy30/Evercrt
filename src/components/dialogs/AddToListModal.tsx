import React, { useState } from 'react';
import { Check, FolderPlus, ListPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { MediaItem } from '../../types/media';
import { BottomSheet } from '../ui/BottomSheet';

interface AddToListModalProps {
  item: MediaItem;
  open: boolean;
  onClose: () => void;
}

export function AddToListModal({ item, open, onClose }: AddToListModalProps) {
  const { workspace, createList, addItemToList, removeItemFromList } = useApp();
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const created = await createList(newName.trim(), newDesc.trim(), isPublic);
      if (created) {
        await addItemToList(created.id, item);
        setNewName('');
        setNewDesc('');
        setIsPublic(false);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={`Add "${item.title}" to a list`}>
      <div className="space-y-4">
        {workspace.customLists.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B968D]">
              Your Custom Lists
            </p>
            {workspace.customLists.map((list) => {
              const inList = list.items.some((i) => i.mediaKey === item.key);
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() =>
                    inList ? removeItemFromList(list.id, item.key) : addItemToList(list.id, item)
                  }
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors ${
                    inList
                      ? 'border-[#A3B9A4]/50 bg-[#2B352D] text-[#F0F1E9]'
                      : 'border-[rgba(232,238,228,0.10)] bg-[#171D19]/60 text-[#B8C1B6] hover:bg-[#333E35]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F0F1E9] truncate">{list.name}</p>
                    <p className="text-xs text-[#8B968D]">
                      {list.items.length} {list.items.length === 1 ? 'title' : 'titles'}
                      {list.isPublic ? ' · Public' : ' · Private'}
                    </p>
                  </div>
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      inList ? 'bg-[#A3B9A4] text-[#171D19]' : 'bg-[#2B352D] text-[#B8C1B6]'
                    }`}
                  >
                    {inList ? <Check className="h-4 w-4" /> : <ListPlus className="h-4 w-4" />}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[#8B968D]">
            You haven&apos;t created any custom lists yet. Create one below.
          </p>
        )}

        <form
          onSubmit={handleCreate}
          className="space-y-3 border-t border-[rgba(232,238,228,0.10)] pt-4"
        >
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#A3B9A4]">
            <FolderPlus className="h-3.5 w-3.5" /> Create New List
          </p>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Rainy Night Thrillers"
            className="w-full rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#171D19] px-3.5 py-2.5 text-sm text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description (optional)"
            className="w-full rounded-lg border border-[rgba(232,238,228,0.14)] bg-[#171D19] px-3.5 py-2 text-sm text-[#F0F1E9] placeholder-[#8B968D] focus:border-[#A3B9A4] focus:outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-[#B8C1B6] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-[rgba(232,238,228,0.2)] bg-[#171D19] accent-[#A3B9A4]"
            />
            Make this list shareable via public link
          </label>
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="w-full rounded-lg bg-[#A3B9A4] px-4 py-2.5 text-sm font-semibold text-[#171D19] hover:bg-[#B6CDB6] disabled:opacity-40 transition-colors"
          >
            {creating ? 'Creating...' : 'Create List & Add Title'}
          </button>
        </form>
      </div>
    </BottomSheet>
  );
}
