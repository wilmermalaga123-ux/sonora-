import React, { useEffect, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatDuration } from '../utils/audioClassifier';
import { CoverArt } from './CoverArt';

interface LockScreenPreviewModalProps {
  open: boolean;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export const LockScreenPreviewModal: React.FC<LockScreenPreviewModalProps> = ({
  open,
  track,
  isPlaying,
  currentTime,
  duration,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
}) => {
  const [clock, setClock] = useState('');

  useEffect(() => {
    if (!open) return;
    const update = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const mediaSessionReady = typeof navigator !== 'undefined' && 'mediaSession' in navigator;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl bg-zinc-950 text-white border border-zinc-800 p-6 space-y-6 animate-sheet-up">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-400">
            Vista de pantalla de bloqueo
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista de bloqueo"
            className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Simulated Lock Screen Clock */}
        <div className="text-center py-2">
          <p className="text-5xl font-semibold tracking-tight tabular-nums font-display">
            {clock || '20:45'}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            Controles multimedia del sistema
          </p>
        </div>

        {/* Live Media Notification Card */}
        <div className="rounded-2xl bg-zinc-900/95 border border-zinc-800 p-4 space-y-4">
          <div className="flex items-center gap-3.5">
            <CoverArt
              src={track?.coverUrl}
              alt={track?.title || 'Sin pista'}
              sizeClass="w-14 h-14"
              roundedClass="rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">
                {track?.title || 'Ninguna canción activa'}
              </p>
              <p className="text-xs text-zinc-400 truncate mt-0.5">
                {track?.artist || 'Sonora'}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {track?.album || 'Biblioteca local'}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F06452] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono tabular-nums text-zinc-500">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Anterior desde bloqueo"
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white hover:bg-zinc-800 cursor-pointer"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pausar desde bloqueo' : 'Reproducir desde bloqueo'}
              className="w-12 h-12 rounded-full bg-white text-zinc-950 flex items-center justify-center hover:opacity-90 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Siguiente desde bloqueo"
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white hover:bg-zinc-800 cursor-pointer"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
          </div>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed text-center">
          {mediaSessionReady
            ? 'Al reproducir música e instalar Sonora en tu pantalla de inicio, estos controles aparecen automáticamente en la pantalla de bloqueo y notificaciones.'
            : 'Este navegador no soporta controles multimedia del sistema. Usa Chrome o Safari actualizado.'}
        </p>
      </div>
    </div>
  );
};
