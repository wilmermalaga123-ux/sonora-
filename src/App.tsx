import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  Download,
  FolderSearch,
  ListMusic,
  Moon,
  Pause,
  Play,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Sun,
} from 'lucide-react';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { CoverArt } from './components/CoverArt';
import { EqualizerView } from './components/EqualizerView';
import { LibraryView } from './components/LibraryView';
import { LockScreenPreviewModal } from './components/LockScreenPreviewModal';
import { NowPlayingPanel } from './components/NowPlayingPanel';
import { PlaylistsView } from './components/PlaylistsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScannerView } from './components/ScannerView';
import { SleepTimerView } from './components/SleepTimerView';
import { useAudioEngine } from './hooks/useAudioEngine';
import type {
  EqualizerSettings,
  Playlist,
  RepeatMode,
  SleepTimerState,
  Track,
  ViewRoute,
} from './types/music';
import { classifyAudioFile, formatCountdown } from './utils/audioClassifier';
import { createInitialDemoTracks, createInitialPlaylists } from './utils/demoTracks';
import {
  deleteAudioBlob,
  loadAppMuted,
  loadAppVolume,
  loadEqualizer,
  loadPlaylists,
  loadTheme,
  loadTracks,
  saveAppMuted,
  saveAppVolume,
  saveEqualizer,
  savePlaylists,
  saveTheme,
  saveTracks,
} from './utils/storage';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const isDark = theme === 'dark';

  const [view, setView] = useState<ViewRoute>('library');
  const [tracks, setTracks] = useState<Track[]>(() => {
    const stored = loadTracks();
    return stored.length > 0 ? stored : createInitialDemoTracks();
  });
  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    const stored = loadPlaylists();
    return stored.length > 0 ? stored : createInitialPlaylists();
  });
  const [equalizer, setEqualizer] = useState<EqualizerSettings>(() => loadEqualizer());
  const [appVolume, setAppVolume] = useState<number>(() => loadAppVolume());
  const [appMuted, setAppMuted] = useState<boolean>(() => loadAppMuted());

  const [queueIds, setQueueIds] = useState<string[]>(() => {
    const stored = loadTracks();
    const list = stored.length > 0 ? stored : createInitialDemoTracks();
    return list.filter((t) => t.classification === 'music').map((t) => t.id);
  });
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(() => {
    const stored = loadTracks();
    const list = stored.length > 0 ? stored : createInitialDemoTracks();
    return list[0]?.id ?? null;
  });

  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [showNowPlayingSheet, setShowNowPlayingSheet] = useState(false);
  const [showLockPreview, setShowLockPreview] = useState(false);
  const [playlistModalTrack, setPlaylistModalTrack] = useState<Track | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    mode: 'off',
    remainingSeconds: 0,
    totalSeconds: 0,
    fadeOut: true,
  });

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Sync theme class & browser theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0B0C0E' : '#F8F9FA');
  }, [theme, isDark]);

  // Persist local state
  useEffect(() => {
    saveTracks(tracks);
  }, [tracks]);

  useEffect(() => {
    savePlaylists(playlists);
  }, [playlists]);

  useEffect(() => {
    saveEqualizer(equalizer);
  }, [equalizer]);

  useEffect(() => {
    saveAppVolume(appVolume);
  }, [appVolume]);

  useEffect(() => {
    saveAppMuted(appMuted);
  }, [appMuted]);

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId]
  );

  const activeQueue = useMemo(() => {
    const map = new Map(tracks.map((t) => [t.id, t]));
    const resolved = queueIds
      .map((id) => map.get(id))
      .filter((t): t is Track => Boolean(t));
    if (resolved.length > 0) return resolved;
    return tracks.filter((t) => t.classification === 'music');
  }, [queueIds, tracks]);

  const sleepTimerRef = useRef(sleepTimer);
  useEffect(() => {
    sleepTimerRef.current = sleepTimer;
  }, [sleepTimer]);

  const audioActionsRef = useRef<{
    playImmediately: (track: Track) => Promise<void>;
    pause: () => void;
    seek: (time: number) => void;
    setFadeFactor: (f: number) => void;
  }>({
    playImmediately: async () => {},
    pause: () => {},
    seek: () => {},
    setFadeFactor: () => {},
  });

  const handleNext = useCallback(() => {
    if (activeQueue.length === 0) return;
    if (shuffle && activeQueue.length > 1) {
      const others = activeQueue.filter((t) => t.id !== currentTrackId);
      const next = others[Math.floor(Math.random() * others.length)];
      if (next) {
        setCurrentTrackId(next.id);
        audioActionsRef.current.playImmediately(next);
      }
      return;
    }
    const idx = activeQueue.findIndex((t) => t.id === currentTrackId);
    const nextIdx = idx + 1;
    if (nextIdx >= activeQueue.length) {
      if (repeatMode === 'all') {
        const first = activeQueue[0];
        setCurrentTrackId(first.id);
        audioActionsRef.current.playImmediately(first);
      } else {
        audioActionsRef.current.pause();
      }
      return;
    }
    const next = activeQueue[nextIdx];
    setCurrentTrackId(next.id);
    audioActionsRef.current.playImmediately(next);
  }, [activeQueue, currentTrackId, repeatMode, shuffle]);

  const handlePrev = useCallback(() => {
    if (activeQueue.length === 0) return;
    const idx = activeQueue.findIndex((t) => t.id === currentTrackId);
    const prevIdx = idx <= 0 ? activeQueue.length - 1 : idx - 1;
    const prev = activeQueue[prevIdx];
    if (prev) {
      setCurrentTrackId(prev.id);
      audioActionsRef.current.playImmediately(prev);
    }
  }, [activeQueue, currentTrackId]);

  const handleTrackEnded = useCallback(() => {
    if (sleepTimerRef.current.mode === 'end_of_track') {
      audioActionsRef.current.pause();
      setSleepTimer((prev) => ({
        ...prev,
        mode: 'off',
        remainingSeconds: 0,
        totalSeconds: 0,
      }));
      showToast('Reproducción pausada al finalizar la pista.');
      return;
    }
    if (repeatMode === 'one' && currentTrack) {
      audioActionsRef.current.seek(0);
      audioActionsRef.current.playImmediately(currentTrack);
      return;
    }
    handleNext();
  }, [repeatMode, currentTrack, handleNext, showToast]);

  const {
    isPlaying,
    currentTime,
    duration,
    errorMsg,
    analyserRef,
    togglePlay,
    playImmediately,
    pause,
    seek,
    setFadeFactor,
  } = useAudioEngine({
    currentTrack,
    equalizer,
    appVolume,
    appMuted,
    onTrackEnded: handleTrackEnded,
    onNext: handleNext,
    onPrev: handlePrev,
  });

  useEffect(() => {
    audioActionsRef.current = { playImmediately, pause, seek, setFadeFactor };
  }, [playImmediately, pause, seek, setFadeFactor]);

  // Sleep Timer countdown & smooth fade-out
  useEffect(() => {
    if (sleepTimer.mode !== 'duration') return;
    const id = window.setInterval(() => {
      setSleepTimer((prev) => {
        if (prev.mode !== 'duration') return prev;
        const nextRemaining = prev.remainingSeconds - 1;
        if (prev.fadeOut && nextRemaining <= 10 && nextRemaining >= 0) {
          setFadeFactor(nextRemaining / 10);
        }
        if (nextRemaining <= 0) {
          pause();
          setFadeFactor(1);
          showToast('Temporizador finalizado. Reproducción en pausa.');
          return { ...prev, mode: 'off', remainingSeconds: 0, totalSeconds: 0 };
        }
        return { ...prev, remainingSeconds: nextRemaining };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepTimer.mode, pause, setFadeFactor, showToast]);

  const handlePlayTrack = useCallback(
    (track: Track, queue?: Track[]) => {
      if (queue && queue.length > 0) {
        setQueueIds(queue.map((t) => t.id));
      }
      if (track.id === currentTrackId) {
        togglePlay();
        return;
      }
      setCurrentTrackId(track.id);
      playImmediately(track);
      setTracks((prev) =>
        prev.map((t) =>
          t.id === track.id
            ? { ...t, playCount: t.playCount + 1, lastPlayedAt: Date.now() }
            : t
        )
      );
    },
    [currentTrackId, togglePlay, playImmediately]
  );

  const handleShufflePlay = useCallback(
    (queue: Track[]) => {
      if (queue.length === 0) return;
      setShuffle(true);
      setQueueIds(queue.map((t) => t.id));
      const pick = queue[Math.floor(Math.random() * queue.length)];
      setCurrentTrackId(pick.id);
      playImmediately(pick);
    },
    [playImmediately]
  );

  const handleToggleFavorite = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, isFavorite: !t.isFavorite } : t))
    );
  }, []);

  const handleImportTracks = useCallback(
    (newTracks: Track[]) => {
      setTracks((prev) => [...newTracks, ...prev]);
      const musicIds = newTracks
        .filter((t) => t.classification === 'music')
        .map((t) => t.id);
      if (musicIds.length > 0) {
        setQueueIds((prev) => [...musicIds, ...prev]);
      }
      showToast(`${newTracks.length} archivos agregados a Sonora.`);
    },
    [showToast]
  );

  const handleToggleClassification = useCallback(
    (trackId: string) => {
      setTracks((prev) =>
        prev.map((t) => {
          if (t.id !== trackId) return t;
          const next = t.classification === 'music' ? 'other' : 'music';
          return {
            ...t,
            classification: next,
            autoReason:
              next === 'music'
                ? 'Marcado manualmente como música'
                : 'Marcado manualmente como otro audio',
          };
        })
      );
    },
    []
  );

  const handleSetAllClassification = useCallback(
    (classification: 'music' | 'other') => {
      setTracks((prev) =>
        prev.map((t) => ({
          ...t,
          classification,
          autoReason:
            classification === 'music'
              ? 'Marcado manualmente como música'
              : 'Marcado manualmente como otro audio',
        }))
      );
      showToast('Clasificación actualizada.');
    },
    [showToast]
  );

  const handleReclassifyAuto = useCallback(() => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.isDemo) return t;
        const result = classifyAudioFile(t.originalFileName, t.folderPath, t.duration);
        return { ...t, ...result };
      })
    );
    showToast('Filtro automático aplicado nuevamente.');
  }, [showToast]);

  const handleDeleteTrack = useCallback(
    (trackId: string) => {
      const target = tracks.find((t) => t.id === trackId);
      if (target && !target.isDemo) {
        deleteAudioBlob(trackId);
      }
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
      setPlaylists((prev) =>
        prev.map((pl) => ({
          ...pl,
          trackIds: pl.trackIds.filter((id) => id !== trackId),
        }))
      );
      setQueueIds((prev) => prev.filter((id) => id !== trackId));
      if (currentTrackId === trackId) {
        pause();
        setCurrentTrackId(null);
      }
      showToast('Pista eliminada de la biblioteca.');
    },
    [tracks, currentTrackId, pause, showToast]
  );

  const handleCreatePlaylist = useCallback(
    (name: string, description: string, trackIds: string[]) => {
      const now = Date.now();
      const firstTrack = tracks.find((t) => trackIds.includes(t.id) && t.coverUrl);
      const pl: Playlist = {
        id: `pl-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        description,
        trackIds,
        coverUrl: firstTrack?.coverUrl,
        createdAt: now,
        updatedAt: now,
      };
      setPlaylists((prev) => [pl, ...prev]);
      showToast(`Lista "${name}" creada.`);
    },
    [tracks, showToast]
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showToast('Lista eliminada.');
    },
    [showToast]
  );

  const handleAddTrackToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId || pl.trackIds.includes(trackId)) return pl;
          return { ...pl, trackIds: [...pl.trackIds, trackId], updatedAt: Date.now() };
        })
      );
      showToast('Canción agregada a la lista.');
    },
    [showToast]
  );

  const handleToggleTrackInPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const exists = pl.trackIds.includes(trackId);
          return {
            ...pl,
            trackIds: exists
              ? pl.trackIds.filter((id) => id !== trackId)
              : [...pl.trackIds, trackId],
            updatedAt: Date.now(),
          };
        })
      );
    },
    []
  );

  const handleRemoveTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? {
                ...pl,
                trackIds: pl.trackIds.filter((id) => id !== trackId),
                updatedAt: Date.now(),
              }
            : pl
        )
      );
    },
    []
  );

  const handleReorderPlaylistTrack = useCallback(
    (playlistId: string, fromIdx: number, toIdx: number) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const next = [...pl.trackIds];
          const [moved] = next.splice(fromIdx, 1);
          next.splice(toIdx, 0, moved);
          return { ...pl, trackIds: next, updatedAt: Date.now() };
        })
      );
    },
    []
  );

  const handleVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1.5, val));
    setAppVolume(clamped);
    if (clamped > 0) setAppMuted(false);
  }, []);

  const handleCycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const handleDownloadZip = useCallback(async () => {
    try {
      showToast('Preparando descarga del código (.zip)…');
      const res = await fetch(`/sonora-app.zip?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/zip, application/octet-stream' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const buffer = await res.arrayBuffer();
      const header = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
      // Verify standard ZIP signature "PK" (0x50, 0x4B)
      if (header.length < 4 || header[0] !== 0x50 || header[1] !== 0x4b) {
        throw new Error('La respuesta no es un archivo ZIP válido.');
      }
      const blob = new Blob([buffer], { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'sonora-app.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      showToast('Descarga iniciada: sonora-app.zip');
    } catch {
      showToast('No se pudo descargar el ZIP. Recarga la página e intenta de nuevo.');
    }
  }, [showToast]);

  const navItems: { id: ViewRoute; label: string; icon: typeof Disc3 }[] = [
    { id: 'library', label: 'Biblioteca', icon: Disc3 },
    { id: 'scanner', label: 'Escanear', icon: FolderSearch },
    { id: 'playlists', label: 'Listas', icon: ListMusic },
    { id: 'equalizer', label: 'Ecualizador', icon: SlidersHorizontal },
    { id: 'timer', label: 'Temporizador', icon: Moon },
  ];

  const miniProgress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0C0E] text-[#111318] dark:text-[#F4F5F7] flex flex-col lg:flex-row transition-colors duration-200">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 h-screen sticky top-0 border-r border-zinc-200/80 dark:border-[#23262E] bg-white/80 dark:bg-[#0E1013] p-5 justify-between">
        <div className="space-y-8">
          <div className="flex items-center gap-2.5 px-2">
            <span className="w-7 h-7 rounded-lg bg-[#E14D3B] dark:bg-[#F06452] flex items-center justify-center">
              <span className="flex items-end gap-[2px] h-3.5">
                <span className="w-[2px] h-2 bg-white rounded-full" />
                <span className="w-[2px] h-3.5 bg-white rounded-full" />
                <span className="w-[2px] h-2.5 bg-white rounded-full" />
              </span>
            </span>
            <span className="text-xl font-bold tracking-tight font-display">Sonora</span>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between text-sm font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#E14D3B]/10 dark:bg-[#F06452]/14 text-[#E14D3B] dark:text-[#F06452]'
                      : 'text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-[#111318] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'timer' && sleepTimer.mode === 'duration' && (
                    <span className="text-[11px] font-mono tabular-nums">
                      {formatCountdown(sleepTimer.remainingSeconds)}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => setShowLockPreview(true)}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-[#111318] dark:hover:text-[#F4F5F7] transition cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>Pantalla de bloqueo</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-[#111318] dark:hover:text-[#F4F5F7] transition cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadZip}
            className="w-full min-h-[42px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-[#111318] dark:hover:text-[#F4F5F7] transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Descargar código (.zip)</span>
          </button>

          <PWAInstallButton />
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-4 bg-[#F8F9FA]/85 dark:bg-[#0B0C0E]/85 backdrop-blur-md border-b border-zinc-200/70 dark:border-[#23262E]/80">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-6 h-6 rounded-md bg-[#E14D3B] dark:bg-[#F06452] flex items-center justify-center">
            <span className="flex items-end gap-[1.5px] h-3">
              <span className="w-[1.5px] h-1.5 bg-white rounded-full" />
              <span className="w-[1.5px] h-3 bg-white rounded-full" />
              <span className="w-[1.5px] h-2 bg-white rounded-full" />
            </span>
          </span>
          <span className="text-lg font-bold tracking-tight font-display whitespace-nowrap">
            Sonora
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={handleDownloadZip}
            aria-label="Descargar código ZIP"
            title="Descargar código (.zip)"
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7] transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setView('timer')}
            aria-label="Temporizador de apagado"
            className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition cursor-pointer ${
              sleepTimer.mode !== 'off'
                ? 'text-[#E14D3B] dark:text-[#F06452]'
                : 'text-[#5E6472] dark:text-[#8D94A2]'
            }`}
          >
            <Moon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7] cursor-pointer"
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-36 lg:pb-10 max-w-4xl lg:max-w-none mx-auto w-full">
        {view === 'library' && (
          <LibraryView
            tracks={tracks}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            onPlayTrack={handlePlayTrack}
            onToggleFavorite={handleToggleFavorite}
            onAddToPlaylist={(track) => setPlaylistModalTrack(track)}
            onDeleteTrack={handleDeleteTrack}
            onShufflePlay={handleShufflePlay}
            onGoToScanner={() => setView('scanner')}
            onToggleClassification={handleToggleClassification}
          />
        )}
        {view === 'scanner' && (
          <ScannerView
            tracks={tracks}
            onImportTracks={handleImportTracks}
            onToggleClassification={handleToggleClassification}
            onSetAllClassification={handleSetAllClassification}
            onReclassifyAuto={handleReclassifyAuto}
            onDeleteTrack={handleDeleteTrack}
            onPlayTrack={(track) => handlePlayTrack(track, tracks)}
          />
        )}
        {view === 'playlists' && (
          <PlaylistsView
            playlists={playlists}
            tracks={tracks}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            onCreatePlaylist={handleCreatePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
            onAddTrackToPlaylist={handleAddTrackToPlaylist}
            onReorderPlaylistTrack={handleReorderPlaylistTrack}
            onPlayTrack={handlePlayTrack}
            onShufflePlay={handleShufflePlay}
          />
        )}
        {view === 'equalizer' && (
          <EqualizerView
            equalizer={equalizer}
            appVolume={appVolume}
            appMuted={appMuted}
            isDark={isDark}
            onUpdateEQ={setEqualizer}
            onVolumeChange={handleVolumeChange}
            onToggleMute={() => setAppMuted((m) => !m)}
          />
        )}
        {view === 'timer' && (
          <SleepTimerView
            timer={sleepTimer}
            onStartDuration={(mins) => {
              setFadeFactor(1);
              setSleepTimer((prev) => ({
                ...prev,
                mode: 'duration',
                totalSeconds: mins * 60,
                remainingSeconds: mins * 60,
              }));
              showToast(`Apagado programado en ${mins} min.`);
            }}
            onStartEndOfTrack={() => {
              setFadeFactor(1);
              setSleepTimer((prev) => ({
                ...prev,
                mode: 'end_of_track',
                totalSeconds: 0,
                remainingSeconds: 0,
              }));
              showToast('Se pausará al terminar la pista actual.');
            }}
            onAddMinutes={(mins) => {
              setFadeFactor(1);
              setSleepTimer((prev) => ({
                ...prev,
                totalSeconds: prev.totalSeconds + mins * 60,
                remainingSeconds: prev.remainingSeconds + mins * 60,
              }));
            }}
            onCancel={() => {
              setFadeFactor(1);
              setSleepTimer((prev) => ({
                ...prev,
                mode: 'off',
                totalSeconds: 0,
                remainingSeconds: 0,
              }));
            }}
            onToggleFadeOut={() =>
              setSleepTimer((prev) => ({ ...prev, fadeOut: !prev.fadeOut }))
            }
          />
        )}
      </main>

      {/* Desktop Right Persistent Now Playing Panel */}
      <aside className="hidden lg:block w-[360px] xl:w-[390px] shrink-0 h-screen sticky top-0 border-l border-zinc-200/80 dark:border-[#23262E] bg-white/80 dark:bg-[#0E1013] overflow-y-auto">
        <NowPlayingPanel
          track={currentTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          shuffle={shuffle}
          repeatMode={repeatMode}
          appVolume={appVolume}
          appMuted={appMuted}
          isDark={isDark}
          errorMsg={errorMsg}
          sleepTimer={sleepTimer}
          analyserRef={analyserRef}
          onTogglePlay={togglePlay}
          onNext={handleNext}
          onPrev={handlePrev}
          onSeek={seek}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleRepeat={handleCycleRepeat}
          onToggleFavorite={handleToggleFavorite}
          onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
          onVolumeChange={handleVolumeChange}
          onToggleMute={() => setAppMuted((m) => !m)}
          onOpenEqualizer={() => setView('equalizer')}
          onOpenTimer={() => setView('timer')}
          onOpenLockPreview={() => setShowLockPreview(true)}
        />
      </aside>

      {/* Mobile Compact Mini-Player + Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40">
        {currentTrack && (
          <div className="mx-2 mb-1.5 rounded-2xl bg-white/95 dark:bg-[#14161A]/95 backdrop-blur-md border border-zinc-200/80 dark:border-[#23262E] shadow-lg shadow-black/10 overflow-hidden">
            <div className="h-[2px] w-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full bg-[#E14D3B] dark:bg-[#F06452]"
                style={{ width: `${miniProgress}%` }}
              />
            </div>
            <div className="flex items-center gap-2.5 px-2.5 py-2">
              <button
                type="button"
                onClick={() => setShowNowPlayingSheet(true)}
                className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
              >
                <CoverArt
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  sizeClass="w-10 h-10"
                  roundedClass="rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7] truncate">
                    {currentTrack.title}
                  </p>
                  <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] truncate">
                    {currentTrack.artist}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                className="min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center text-[#111318] dark:text-[#F4F5F7] cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Siguiente pista"
                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>
        )}

        <nav className="grid grid-cols-4 items-center bg-[#F8F9FA]/95 dark:bg-[#0B0C0E]/95 backdrop-blur-md border-t border-zinc-200/80 dark:border-[#23262E] h-16 pb-safe">
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                  active
                    ? 'text-[#E14D3B] dark:text-[#F06452]'
                    : 'text-[#5E6472] dark:text-[#8D94A2]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
                <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Full-Screen Now Playing Sheet */}
      {showNowPlayingSheet && (
        <div className="lg:hidden fixed inset-0 z-50 bg-[#F8F9FA] dark:bg-[#0B0C0E] animate-sheet-up overflow-y-auto">
          <NowPlayingPanel
            track={currentTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            shuffle={shuffle}
            repeatMode={repeatMode}
            appVolume={appVolume}
            appMuted={appMuted}
            isDark={isDark}
            errorMsg={errorMsg}
            sleepTimer={sleepTimer}
            analyserRef={analyserRef}
            isSheet
            onCloseSheet={() => setShowNowPlayingSheet(false)}
            onTogglePlay={togglePlay}
            onNext={handleNext}
            onPrev={handlePrev}
            onSeek={seek}
            onToggleShuffle={() => setShuffle((s) => !s)}
            onCycleRepeat={handleCycleRepeat}
            onToggleFavorite={handleToggleFavorite}
            onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
            onVolumeChange={handleVolumeChange}
            onToggleMute={() => setAppMuted((m) => !m)}
            onOpenEqualizer={() => setView('equalizer')}
            onOpenTimer={() => setView('timer')}
            onOpenLockPreview={() => setShowLockPreview(true)}
          />
        </div>
      )}

      {/* Lock Screen Controls Preview Modal */}
      <LockScreenPreviewModal
        open={showLockPreview}
        track={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        onClose={() => setShowLockPreview(false)}
        onTogglePlay={togglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
      />

      {/* Add to Playlist Modal */}
      <AddToPlaylistModal
        track={playlistModalTrack}
        playlists={playlists}
        onClose={() => setPlaylistModalTrack(null)}
        onToggleTrack={handleToggleTrackInPlaylist}
        onCreateAndAdd={(name, trackId) => {
          handleCreatePlaylist(name, '', [trackId]);
        }}
      />

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 lg:top-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium shadow-lg whitespace-nowrap animate-view-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
