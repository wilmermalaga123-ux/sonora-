import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ListMusic,
  Pause,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type { Playlist, Track } from '../types/music';
import { DEFAULT_COVER_URL, formatDuration } from '../utils/audioClassifier';
import { CoverArt } from './CoverArt';

interface PlaylistsViewProps {
  playlists: Playlist[];
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onCreatePlaylist: (name: string, description: string, trackIds: string[]) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onAddTrackToPlaylist: (playlistId: string, trackId: string) => void;
  onReorderPlaylistTrack: (playlistId: string, fromIdx: number, toIdx: number) => void;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onShufflePlay: (queue: Track[]) => void;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  playlists,
  tracks,
  currentTrackId,
  isPlaying,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onAddTrackToPlaylist,
  onReorderPlaylistTrack,
  onPlayTrack,
  onShufflePlay,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const trackMap = useMemo(() => {
    const m = new Map<string, Track>();
    tracks.forEach((t) => m.set(t.id, t));
    return m;
  }, [tracks]);

  const musicTracks = useMemo(
    () => tracks.filter((t) => t.classification === 'music'),
    [tracks]
  );

  const activePlaylist = playlists.find((p) => p.id === activeId) ?? null;
  const activeTracks = useMemo(() => {
    if (!activePlaylist) return [];
    return activePlaylist.trackIds
      .map((id) => trackMap.get(id))
      .filter((t): t is Track => Boolean(t));
  }, [activePlaylist, trackMap]);

  const availableToAdd = useMemo(() => {
    if (!activePlaylist) return [];
    const inPl = new Set(activePlaylist.trackIds);
    return tracks.filter((t) => !inPl.has(t.id));
  }, [activePlaylist, tracks]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed, newDesc.trim(), selectedIds);
    setNewName('');
    setNewDesc('');
    setSelectedIds([]);
    setShowCreate(false);
  };

  const toggleSelectTrack = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  if (activePlaylist) {
    const totalDur = activeTracks.reduce((sum, t) => sum + (t.duration || 0), 0);
    const cover = activePlaylist.coverUrl || activeTracks[0]?.coverUrl || DEFAULT_COVER_URL;

    return (
      <div className="animate-view-in space-y-6">
        <button
          type="button"
          onClick={() => setActiveId(null)}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a listas
        </button>

        <div className="flex flex-col sm:flex-row gap-5 sm:items-end">
          <CoverArt
            src={cover}
            alt={activePlaylist.name}
            sizeClass="w-32 h-32 sm:w-40 sm:h-40"
            roundedClass="rounded-2xl"
          />
          <div className="space-y-2 min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F7] truncate">
              {activePlaylist.name}
            </h1>
            {activePlaylist.description && (
              <p className="text-sm text-[#5E6472] dark:text-[#8D94A2] max-w-xl">
                {activePlaylist.description}
              </p>
            )}
            <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] tabular-nums">
              {activeTracks.length} {activeTracks.length === 1 ? 'canción' : 'canciones'}
              <span aria-hidden="true" className="mx-1.5">·</span>
              {Math.max(1, Math.round(totalDur / 60))} min
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => activeTracks.length > 0 && onPlayTrack(activeTracks[0], activeTracks)}
                disabled={activeTracks.length === 0}
                className="min-h-[44px] px-5 rounded-full bg-[#E14D3B] dark:bg-[#F06452] text-white text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 transition disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Reproducir
              </button>
              <button
                type="button"
                onClick={() => activeTracks.length > 0 && onShufflePlay(activeTracks)}
                disabled={activeTracks.length === 0}
                className="min-h-[44px] px-4 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-[#111318] dark:text-[#F4F5F7] text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 transition disabled:opacity-40 cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Aleatorio
              </button>
              <button
                type="button"
                onClick={() => setShowAddPicker(true)}
                className="min-h-[44px] px-4 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-[#111318] dark:text-[#F4F5F7] text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Agregar canciones
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeletePlaylist(activePlaylist.id);
                  setActiveId(null);
                }}
                aria-label="Eliminar lista"
                className="min-h-[44px] min-w-[44px] rounded-full bg-zinc-200/60 dark:bg-zinc-800/70 text-[#5E6472] dark:text-[#8D94A2] hover:text-red-500 flex items-center justify-center transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Playlist tracks */}
        {activeTracks.length === 0 ? (
          <div className="py-14 text-center space-y-3 rounded-2xl bg-white/60 dark:bg-[#14161A]/60 border border-dashed border-zinc-300 dark:border-[#23262E]">
            <p className="text-sm text-[#5E6472] dark:text-[#8D94A2]">
              Esta lista todavía está vacía.
            </p>
            <button
              type="button"
              onClick={() => setShowAddPicker(true)}
              className="min-h-[42px] px-4 rounded-full bg-[#E14D3B] dark:bg-[#F06452] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Elegir canciones
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200/70 dark:divide-[#23262E]/90 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] overflow-hidden">
            {activeTracks.map((track, idx) => {
              const isCurrent = track.id === currentTrackId;
              return (
                <div
                  key={`${track.id}-${idx}`}
                  className="flex items-center gap-3 px-3 sm:px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition"
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, activeTracks)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left min-h-[46px] cursor-pointer"
                  >
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      sizeClass="w-11 h-11"
                      roundedClass="rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium truncate ${
                          isCurrent
                            ? 'text-[#E14D3B] dark:text-[#F06452]'
                            : 'text-[#111318] dark:text-[#F4F5F7]'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] truncate">
                        {track.artist}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="tabular-nums">{formatDuration(track.duration)}</span>
                      </p>
                    </div>
                    {isCurrent && isPlaying && (
                      <Pause className="w-4 h-4 text-[#E14D3B] dark:text-[#F06452] shrink-0" />
                    )}
                  </button>

                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onReorderPlaylistTrack(activePlaylist.id, idx, idx - 1)}
                      aria-label="Subir posición"
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-white disabled:opacity-25 cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeTracks.length - 1}
                      onClick={() => onReorderPlaylistTrack(activePlaylist.id, idx, idx + 1)}
                      aria-label="Bajar posición"
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-white disabled:opacity-25 cursor-pointer"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveTrackFromPlaylist(activePlaylist.id, track.id)}
                      aria-label="Quitar de la lista"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal to add tracks to active playlist */}
        {showAddPicker && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
            <div className="w-full sm:max-w-md max-h-[80vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200 dark:border-[#23262E] animate-sheet-up overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-[#23262E]">
                <h3 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
                  Agregar a {activePlaylist.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddPicker(false)}
                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="overflow-y-auto divide-y divide-zinc-200/70 dark:divide-[#23262E] p-2">
                {availableToAdd.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#5E6472] dark:text-[#8D94A2]">
                    Todas tus pistas ya están en esta lista.
                  </p>
                ) : (
                  availableToAdd.map((track) => (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onAddTrackToPlaylist(activePlaylist.id, track.id)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition text-left cursor-pointer"
                    >
                      <CoverArt
                        src={track.coverUrl}
                        alt={track.title}
                        sizeClass="w-10 h-10"
                        roundedClass="rounded-lg"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7] truncate">
                          {track.title}
                        </p>
                        <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] truncate">
                          {track.artist}
                        </p>
                      </div>
                      <Plus className="w-4 h-4 text-[#E14D3B] dark:text-[#F06452] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="animate-view-in space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F7]">
            Listas
          </h1>
          <p className="mt-1 text-sm text-[#5E6472] dark:text-[#8D94A2] tabular-nums">
            {playlists.length} {playlists.length === 1 ? 'lista personalizada' : 'listas personalizadas'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="min-h-[44px] px-4 rounded-full bg-[#E14D3B] dark:bg-[#F06452] text-white text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nueva lista
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="py-16 text-center space-y-3 rounded-2xl bg-white/60 dark:bg-[#14161A]/60 border border-dashed border-zinc-300 dark:border-[#23262E]">
          <ListMusic className="w-8 h-8 mx-auto text-[#5E6472] dark:text-[#8D94A2]" strokeWidth={1.5} />
          <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7]">
            Crea tu primera lista personalizada
          </p>
          <p className="text-xs text-[#5E6472] dark:text-[#8D94A2]">
            Organiza tus canciones por momento, género o estado de ánimo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {playlists.map((pl) => {
            const firstTrack = pl.trackIds.map((id) => trackMap.get(id)).find(Boolean);
            const cover = pl.coverUrl || firstTrack?.coverUrl || DEFAULT_COVER_URL;
            const validCount = pl.trackIds.filter((id) => trackMap.has(id)).length;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => setActiveId(pl.id)}
                className="group text-left p-3.5 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] hover:border-[#E14D3B]/60 dark:hover:border-[#F06452]/60 transition flex flex-col gap-3 cursor-pointer"
              >
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                  <img
                    src={cover}
                    alt={pl.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-end p-3">
                    <span className="w-11 h-11 rounded-full bg-[#E14D3B] dark:bg-[#F06452] text-white flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7] truncate">
                    {pl.name}
                  </h2>
                  <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] mt-0.5 truncate tabular-nums">
                    {validCount} {validCount === 1 ? 'canción' : 'canciones'}
                    {pl.description ? ` · ${pl.description}` : ''}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Create Playlist Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <form
            onSubmit={handleCreate}
            className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200 dark:border-[#23262E] animate-sheet-up overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-[#23262E]">
              <h3 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
                Nueva lista de reproducción
              </h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] mb-1.5">
                  Nombre de la lista
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Entrenamiento, Viaje, Chill..."
                  className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 dark:bg-[#0B0C0E] border border-zinc-200 dark:border-[#23262E] text-sm text-[#111318] dark:text-[#F4F5F7] focus:outline-none focus:border-[#E14D3B] dark:focus:border-[#F06452]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] mb-1.5">
                  Descripción (opcional)
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Una nota breve sobre el ambiente"
                  className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 dark:bg-[#0B0C0E] border border-zinc-200 dark:border-[#23262E] text-sm text-[#111318] dark:text-[#F4F5F7] focus:outline-none focus:border-[#E14D3B] dark:focus:border-[#F06452]"
                />
              </div>

              <div>
                <p className="text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] mb-2">
                  Selecciona canciones ({selectedIds.length})
                </p>
                <div className="max-h-52 overflow-y-auto rounded-xl border border-zinc-200 dark:border-[#23262E] divide-y divide-zinc-200/70 dark:divide-[#23262E]">
                  {musicTracks.map((track) => {
                    const checked = selectedIds.includes(track.id);
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => toggleSelectTrack(track.id)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/40 cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                            checked
                              ? 'bg-[#E14D3B] dark:bg-[#F06452] border-transparent text-white'
                              : 'border-zinc-300 dark:border-zinc-600'
                          }`}
                        >
                          {checked && (
                            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none">
                              <path
                                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7] truncate">
                            {track.title}
                          </p>
                          <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] truncate">
                            {track.artist}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-zinc-200 dark:border-[#23262E]">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="min-h-[42px] px-4 rounded-xl text-sm font-medium text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-[#E14D3B] dark:bg-[#F06452] text-white text-sm font-medium hover:opacity-90 cursor-pointer"
              >
                Crear lista
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
