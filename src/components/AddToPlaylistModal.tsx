import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface AddToPlaylistModalProps {
  track: Track | null;
  playlists: Playlist[];
  onClose: () => void;
  onToggleTrack: (playlistId: string, trackId: string) => void;
  onCreateAndAdd: (name: string, trackId: string) => void;
}

export const AddToPlaylistModal: React.FC<AddToPlaylistModalProps> = ({
  track,
  playlists,
  onClose,
  onToggleTrack,
  onCreateAndAdd,
}) => {
  const [newName, setNewName] = useState('');

  if (!track) return null;

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateAndAdd(trimmed, track.id);
    setNewName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200 dark:border-[#23262E] animate-sheet-up overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-[#23262E]">
          <div className="min-w-0 pr-2">
            <h3 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
              Agregar a lista
            </h3>
            <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] truncate">
              {track.title} · {track.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleQuickCreate}
          className="flex items-center gap-2 px-5 py-3 border-b border-zinc-200/70 dark:border-[#23262E]"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Crear lista nueva..."
            className="flex-1 h-10 px-3 rounded-xl bg-zinc-50 dark:bg-[#0B0C0E] border border-zinc-200 dark:border-[#23262E] text-sm text-[#111318] dark:text-[#F4F5F7] focus:outline-none focus:border-[#E14D3B] dark:focus:border-[#F06452]"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#E14D3B] dark:bg-[#F06452] text-white text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Crear
          </button>
        </form>

        <div className="max-h-64 overflow-y-auto divide-y divide-zinc-200/70 dark:divide-[#23262E] p-2">
          {playlists.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#5E6472] dark:text-[#8D94A2]">
              Aún no tienes listas. Crea una arriba.
            </p>
          ) : (
            playlists.map((pl) => {
              const included = pl.trackIds.includes(track.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onToggleTrack(pl.id, track.id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition text-left cursor-pointer"
                >
                  <CoverArt
                    src={pl.coverUrl}
                    alt={pl.name}
                    sizeClass="w-10 h-10"
                    roundedClass="rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7] truncate">
                      {pl.name}
                    </p>
                    <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] tabular-nums">
                      {pl.trackIds.length} canciones
                    </p>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      included
                        ? 'bg-[#E14D3B] dark:bg-[#F06452] text-white'
                        : 'bg-zinc-200 dark:bg-zinc-800 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
