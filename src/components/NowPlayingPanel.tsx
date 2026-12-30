import React from 'react';
import {
  ChevronDown,
  Heart,
  ListPlus,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RepeatMode, SleepTimerState, Track } from '../types/music';
import { formatCountdown, formatDuration } from '../utils/audioClassifier';
import { AudioVisualizer } from './AudioVisualizer';
import { CoverArt } from './CoverArt';

interface NowPlayingPanelProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  appVolume: number;
  appMuted: boolean;
  isDark: boolean;
  errorMsg: string | null;
  sleepTimer: SleepTimerState;
  analyserRef: React.RefObject<AnalyserNode | null>;
  isSheet?: boolean;
  onCloseSheet?: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (time: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (id: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onOpenEqualizer: () => void;
  onOpenTimer: () => void;
  onOpenLockPreview: () => void;
}

export const NowPlayingPanel: React.FC<NowPlayingPanelProps> = ({
  track,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeatMode,
  appVolume,
  appMuted,
  isDark,
  errorMsg,
  sleepTimer,
  analyserRef,
  isSheet = false,
  onCloseSheet,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onAddToPlaylist,
  onVolumeChange,
  onToggleMute,
  onOpenEqualizer,
  onOpenTimer,
  onOpenLockPreview,
}) => {
  const safeDuration = Math.max(duration || 0, 0.1);
  const progressPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const volPercent = Math.round(appVolume * 100);
  const displayVol = appMuted ? 0 : volPercent;

  return (
    <div
      className={`flex flex-col h-full justify-between ${
        isSheet ? 'px-6 pt-4 pb-8 max-w-md mx-auto w-full' : 'p-6'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 mb-4">
        {isSheet ? (
          <button
            type="button"
            onClick={onCloseSheet}
            aria-label="Cerrar reproductor"
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7] cursor-pointer"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
        ) : (
          <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F7]">
            Reproduciendo
          </h2>
        )}

        {isSheet && (
          <span className="text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] truncate">
            {track?.album || 'Sonora'}
          </span>
        )}

        <button
          type="button"
          onClick={onOpenLockPreview}
          title="Controles de pantalla de bloqueo"
          aria-label="Ver controles de pantalla de bloqueo"
          className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#E14D3B] dark:hover:text-[#F06452] hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
        </button>
      </div>

      {/* Artwork */}
      <div className="flex-1 flex flex-col items-center justify-center min-h-0 py-2">
        <div
          className={`w-full max-w-[280px] aspect-square transition-transform duration-500 ${
            isPlaying ? 'scale-100' : 'scale-[0.95]'
          }`}
        >
          <CoverArt
            src={track?.coverUrl}
            alt={track?.title || 'Sin pista'}
            sizeClass="w-full h-full"
            roundedClass="rounded-3xl"
            className={isPlaying ? 'shadow-2xl shadow-black/25 dark:shadow-black/60' : 'shadow-md shadow-black/10'}
          />
        </div>

        {/* Live Visualizer */}
        <div className="w-full max-w-[280px] mt-5">
          <AudioVisualizer
            analyserRef={analyserRef}
            isPlaying={isPlaying}
            isDark={isDark}
            height={36}
            barCount={28}
          />
        </div>
      </div>

      {/* Track Info + Controls */}
      <div className="space-y-4 mt-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-semibold text-[#111318] dark:text-[#F4F5F7] truncate">
              {track?.title || 'Selecciona una pista'}
            </h3>
            <p className="text-sm text-[#5E6472] dark:text-[#8D94A2] truncate mt-0.5">
              {track ? `${track.artist} · ${track.format}` : 'Tu biblioteca está lista'}
            </p>
          </div>
          {track && (
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => onToggleFavorite(track.id)}
                aria-label={track.isFavorite ? 'Quitar de favoritas' : 'Marcar como favorita'}
                className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition cursor-pointer ${
                  track.isFavorite
                    ? 'text-[#E14D3B] dark:text-[#F06452]'
                    : 'text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7]'
                }`}
              >
                <Heart className={`w-5 h-5 ${track.isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => onAddToPlaylist(track)}
                aria-label="Agregar a una lista"
                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7] transition cursor-pointer"
              >
                <ListPlus className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="text-xs text-[#E14D3B] dark:text-[#F06452]">{errorMsg}</p>
        )}

        {/* Scrubber */}
        <div className="space-y-1.5">
          <div className="relative flex items-center h-5">
            <div className="w-full h-1 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden pointer-events-none">
              <div
                className="h-full rounded-full bg-[#E14D3B] dark:bg-[#F06452]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(currentTime, duration || 0)}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              disabled={!track}
              aria-label="Progreso de reproducción"
              className="sonora-slider absolute inset-0 w-full h-5"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#5E6472] dark:text-[#8D94A2]">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label={shuffle ? 'Desactivar aleatorio' : 'Activar aleatorio'}
            className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition cursor-pointer ${
              shuffle
                ? 'text-[#E14D3B] dark:text-[#F06452]'
                : 'text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!track}
            aria-label="Pista anterior"
            className="min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-[#111318] dark:text-[#F4F5F7] hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition disabled:opacity-40 cursor-pointer"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!track}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            className="w-15 h-15 rounded-full bg-[#E14D3B] dark:bg-[#F06452] text-white flex items-center justify-center shadow-lg shadow-[#E14D3B]/25 hover:opacity-92 active:scale-95 transition disabled:opacity-40 cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-6 h-6 fill-current" />
            ) : (
              <Play className="w-6 h-6 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!track}
            aria-label="Siguiente pista"
            className="min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-[#111318] dark:text-[#F4F5F7] hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label="Cambiar modo de repetición"
            className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition cursor-pointer ${
              repeatMode !== 'off'
                ? 'text-[#E14D3B] dark:text-[#F06452]'
                : 'text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7]'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-4 h-4" />
            ) : (
              <Repeat className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Independent App Volume Control */}
        <div className="pt-3 border-t border-zinc-200/80 dark:border-[#23262E] space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[#5E6472] dark:text-[#8D94A2]">
            <span>Volumen de la app (aparte del sistema)</span>
            <span
              className={`font-mono tabular-nums ${
                volPercent > 100 && !appMuted ? 'text-[#E14D3B] dark:text-[#F06452]' : ''
              }`}
            >
              {displayVol}%
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={appMuted ? 'Activar sonido' : 'Silenciar app'}
              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7] cursor-pointer"
            >
              {appMuted || volPercent === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : volPercent < 60 ? (
                <Volume1 className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <div className="relative flex-1 flex items-center">
              <div className="w-full h-1 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full bg-[#E14D3B] dark:bg-[#F06452]"
                  style={{ width: `${(displayVol / 150) * 100}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.01}
                value={appMuted ? 0 : appVolume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                aria-label="Volumen independiente"
                className="sonora-slider absolute inset-0 w-full h-5"
              />
            </div>
          </div>
        </div>

        {/* Quick Actions: EQ & Sleep Timer */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onOpenEqualizer();
              onCloseSheet?.();
            }}
            className="min-h-[40px] px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/70 text-xs font-medium text-[#111318] dark:text-[#F4F5F7] inline-flex items-center justify-center gap-1.5 hover:opacity-85 transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Ecualizador
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenTimer();
              onCloseSheet?.();
            }}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-85 transition cursor-pointer tabular-nums ${
              sleepTimer.mode !== 'off'
                ? 'bg-[#E14D3B]/15 dark:bg-[#F06452]/20 text-[#E14D3B] dark:text-[#F06452]'
                : 'bg-zinc-100 dark:bg-zinc-800/70 text-[#111318] dark:text-[#F4F5F7]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            {sleepTimer.mode === 'duration'
              ? formatCountdown(sleepTimer.remainingSeconds)
              : sleepTimer.mode === 'end_of_track'
              ? 'Fin pista'
              : 'Temporizador'}
          </button>
        </div>
      </div>
    </div>
  );
};
