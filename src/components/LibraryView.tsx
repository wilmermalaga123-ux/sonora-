import React, { useMemo, useState } from 'react';
import {
  FolderPlus,
  Heart,
  ListPlus,
  Music,
  Pause,
  Play,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatDuration } from '../utils/audioClassifier';
import { CoverArt } from './CoverArt';

type LibraryFilter = 'music' | 'favorites' | 'all' | 'other';
type SortOption = 'recent' | 'title' | 'artist' | 'duration';

interface LibraryViewProps {
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onDeleteTrack: (trackId: string) => void;
  onShufflePlay: (queue: Track[]) => void;
  onGoToScanner: () => void;
  onToggleClassification: (trackId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  tracks,
  currentTrackId,
  isPlaying,
  onPlayTrack,
  onToggleFavorite,
  onAddToPlaylist,
  onDeleteTrack,
  onShufflePlay,
  onGoToScanner,
  onToggleClassification,
}) => {
  const [filter, setFilter] = useState<LibraryFilter>('music');
  const [sort, setSort] = useState<SortOption>('recent');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const music = tracks.filter((t) => t.classification === 'music').length;
    const favorites = tracks.filter((t) => t.isFavorite).length;
    const other = tracks.filter((t) => t.classification === 'other').length;
    return { music, favorites, all: tracks.length, other };
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    let list = [...tracks];
    if (filter === 'music') list = list.filter((t) => t.classification === 'music');
    else if (filter === 'favorites') list = list.filter((t) => t.isFavorite);
    else if (filter === 'other') list = list.filter((t) => t.classification === 'other');

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          t.folderPath.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title, 'es');
      if (sort === 'artist') return a.artist.localeCompare(b.artist, 'es');
      if (sort === 'duration') return b.duration - a.duration;
      return b.addedAt - a.addedAt;
    });

    return list;
  }, [tracks, filter, query, sort]);

  const totalDuration = useMemo(
    () => filteredTracks.reduce((acc, t) => acc + (t.duration || 0), 0),
    [filteredTracks]
  );

  const hasImportedTracks = tracks.some((t) => !t.isDemo);

  const filterTabs: { id: LibraryFilter; label: string; count: number }[] = [
    { id: 'music', label: 'Música', count: counts.music },
    { id: 'favorites', label: 'Favoritas', count: counts.favorites },
    { id: 'all', label: 'Todo', count: counts.all },
    { id: 'other', label: 'Otros audios', count: counts.other },
  ];

  return (
    <div className="animate-view-in space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F7]">
            Biblioteca
          </h1>
          <p className="mt-1 text-sm text-[#5E6472] dark:text-[#8D94A2] tabular-nums">
            {filteredTracks.length} {filteredTracks.length === 1 ? 'pista' : 'pistas'}
            <span aria-hidden="true" className="mx-1.5">·</span>
            {Math.max(1, Math.round(totalDuration / 60))} min de audio
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => filteredTracks.length > 0 && onPlayTrack(filteredTracks[0], filteredTracks)}
            disabled={filteredTracks.length === 0}
            className="min-h-[44px] px-5 rounded-full bg-[#E14D3B] dark:bg-[#F06452] text-white text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 active:scale-[0.98] transition disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Reproducir
          </button>
          <button
            type="button"
            onClick={() => filteredTracks.length > 0 && onShufflePlay(filteredTracks)}
            disabled={filteredTracks.length === 0}
            aria-label="Reproducir en aleatorio"
            className="min-h-[44px] min-w-[44px] px-4 rounded-full bg-zinc-200/80 dark:bg-zinc-800/80 text-[#111318] dark:text-[#F4F5F7] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-zinc-300/80 dark:hover:bg-zinc-700/80 active:scale-[0.98] transition disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span className="hidden sm:inline">Aleatorio</span>
          </button>
        </div>
      </div>

      {/* Subtle onboarding callout when user hasn't scanned device yet */}
      {!hasImportedTracks && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E]">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F7]">
              Escanea la música de tu dispositivo
            </h2>
            <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] leading-relaxed max-w-xl">
              Incluimos 3 pistas de prueba para que pruebes el ecualizador y los controles de bloqueo. Importa tus carpetas o archivos para separar automáticamente canciones de notas de voz.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToScanner}
            className="min-h-[44px] px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            Escanear audio
          </button>
        </div>
      )}

      {/* Search + Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5E6472] dark:text-[#8D94A2] pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar canción, artista o álbum..."
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-white dark:bg-[#14161A] border border-zinc-200/90 dark:border-[#23262E] text-sm text-[#111318] dark:text-[#F4F5F7] placeholder:text-[#5E6472]/70 dark:placeholder:text-[#8D94A2]/70 focus:outline-none focus:border-[#E14D3B] dark:focus:border-[#F06452] transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          aria-label="Ordenar pistas"
          className="h-11 px-3.5 rounded-xl bg-white dark:bg-[#14161A] border border-zinc-200/90 dark:border-[#23262E] text-sm text-[#111318] dark:text-[#F4F5F7] focus:outline-none focus:border-[#E14D3B] dark:focus:border-[#F06452] cursor-pointer"
        >
          <option value="recent">Más recientes</option>
          <option value="title">Título (A–Z)</option>
          <option value="artist">Artista (A–Z)</option>
          <option value="duration">Duración</option>
        </select>
      </div>

      {/* Interactive Filter Segmented Bar */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/60 dark:bg-[#14161A] overflow-x-auto">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-medium transition whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'bg-white dark:bg-[#23262E] text-[#111318] dark:text-[#F4F5F7] shadow-xs'
                  : 'text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7]'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[11px] opacity-65 tabular-nums">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Track List */}
      {filteredTracks.length === 0 ? (
        <div className="py-16 text-center space-y-3 rounded-2xl bg-white/60 dark:bg-[#14161A]/60 border border-dashed border-zinc-300 dark:border-[#23262E]">
          <Music className="w-8 h-8 mx-auto text-[#5E6472] dark:text-[#8D94A2]" strokeWidth={1.5} />
          <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7]">
            No hay pistas en esta sección
          </p>
          <p className="text-xs text-[#5E6472] dark:text-[#8D94A2]">
            {query
              ? 'Prueba con otro término de búsqueda.'
              : 'Importa archivos desde Escanear audio o cambia el filtro.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200/70 dark:divide-[#23262E]/90 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] overflow-hidden">
          {filteredTracks.map((track) => {
            const isCurrent = track.id === currentTrackId;
            return (
              <div
                key={track.id}
                className={`group flex items-center gap-3 px-3 sm:px-4 py-2.5 transition-colors ${
                  isCurrent
                    ? 'bg-[#E14D3B]/[0.06] dark:bg-[#F06452]/[0.09]'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, filteredTracks)}
                  className="flex items-center gap-3.5 flex-1 min-w-0 text-left min-h-[48px] cursor-pointer"
                >
                  <div className="relative shrink-0">
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      sizeClass="w-12 h-12"
                      roundedClass="rounded-lg"
                    />
                    <div
                      className={`absolute inset-0 rounded-lg bg-black/45 flex items-center justify-center transition-opacity ${
                        isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-5 h-5 text-white fill-white" />
                      ) : (
                        <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                      )}
                    </div>
                  </div>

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
                    <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] truncate mt-0.5">
                      {track.artist}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      {track.format}
                      {track.classification === 'other' && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>Otro audio</span>
                        </>
                      )}
                    </p>
                  </div>
                </button>

                <span className="hidden sm:inline text-xs font-mono text-[#5E6472] dark:text-[#8D94A2] tabular-nums shrink-0 mr-1">
                  {formatDuration(track.duration)}
                </span>

                <div className="flex items-center shrink-0">
                  {filter === 'other' && (
                    <button
                      type="button"
                      onClick={() => onToggleClassification(track.id)}
                      className="min-h-[36px] px-2.5 mr-1 rounded-lg text-xs font-medium text-[#E14D3B] dark:text-[#F06452] hover:bg-[#E14D3B]/10 transition whitespace-nowrap cursor-pointer"
                    >
                      Es música
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={track.isFavorite ? 'Quitar de favoritas' : 'Agregar a favoritas'}
                    className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition cursor-pointer ${
                      track.isFavorite
                        ? 'text-[#E14D3B] dark:text-[#F06452]'
                        : 'text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${track.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToPlaylist(track)}
                    aria-label="Agregar a lista de reproducción"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7] transition cursor-pointer"
                  >
                    <ListPlus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTrack(track.id)}
                    aria-label="Eliminar de la biblioteca"
                    className="min-w-[40px] min-h-[40px] hidden sm:flex items-center justify-center rounded-full text-[#5E6472] dark:text-[#8D94A2] hover:text-red-500 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
