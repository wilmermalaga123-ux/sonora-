import React, { useState } from 'react';
import { Moon, Plus, X } from 'lucide-react';
import type { SleepTimerState } from '../types/music';
import { formatCountdown } from '../utils/audioClassifier';

interface SleepTimerViewProps {
  timer: SleepTimerState;
  onStartDuration: (minutes: number) => void;
  onStartEndOfTrack: () => void;
  onAddMinutes: (minutes: number) => void;
  onCancel: () => void;
  onToggleFadeOut: () => void;
}

const PRESET_MINUTES = [15, 30, 45, 60, 90];

export const SleepTimerView: React.FC<SleepTimerViewProps> = ({
  timer,
  onStartDuration,
  onStartEndOfTrack,
  onAddMinutes,
  onCancel,
  onToggleFadeOut,
}) => {
  const [customMin, setCustomMin] = useState('20');

  const isActive = timer.mode !== 'off';
  const progress =
    timer.mode === 'duration' && timer.totalSeconds > 0
      ? Math.max(0, Math.min(1, timer.remainingSeconds / timer.totalSeconds))
      : timer.mode === 'end_of_track'
      ? 1
      : 0;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseInt(customMin, 10);
    if (Number.isFinite(mins) && mins >= 1 && mins <= 480) {
      onStartDuration(mins);
    }
  };

  return (
    <div className="animate-view-in space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F7]">
          Temporizador de apagado
        </h1>
        <p className="mt-1 text-sm text-[#5E6472] dark:text-[#8D94A2]">
          Detiene automáticamente la reproducción cuando te vayas a dormir, con opción de atenuar el volumen suavemente.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Countdown Dial */}
        <div className="p-8 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] flex flex-col items-center justify-center gap-6">
          <div className="relative w-52 h-52 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-zinc-200 dark:text-zinc-800"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="text-[#E14D3B] dark:text-[#F06452] transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <Moon
                className={`w-5 h-5 mb-2 ${
                  isActive
                    ? 'text-[#E14D3B] dark:text-[#F06452]'
                    : 'text-[#5E6472] dark:text-[#8D94A2]'
                }`}
                strokeWidth={1.6}
              />
              <span className="text-3xl font-mono font-medium tabular-nums text-[#111318] dark:text-[#F4F5F7]">
                {timer.mode === 'duration'
                  ? formatCountdown(timer.remainingSeconds)
                  : timer.mode === 'end_of_track'
                  ? 'Final'
                  : '00:00'}
              </span>
              <span className="mt-1 text-xs text-[#5E6472] dark:text-[#8D94A2]">
                {timer.mode === 'duration'
                  ? 'Para pausar'
                  : timer.mode === 'end_of_track'
                  ? 'Al terminar la pista'
                  : 'Sin programar'}
              </span>
            </div>
          </div>

          {isActive && (
            <div className="flex items-center gap-2">
              {timer.mode === 'duration' && (
                <button
                  type="button"
                  onClick={() => onAddMinutes(5)}
                  className="min-h-[42px] px-4 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-[#111318] dark:text-[#F4F5F7] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-85 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  5 min
                </button>
              )}
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[42px] px-4 rounded-full bg-[#E14D3B]/12 dark:bg-[#F06452]/18 text-[#E14D3B] dark:text-[#F06452] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-85 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancelar
              </button>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
              Duración rápida
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              {PRESET_MINUTES.map((mins) => {
                const selected =
                  timer.mode === 'duration' && timer.totalSeconds === mins * 60;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onStartDuration(mins)}
                    className={`min-h-[48px] rounded-xl text-sm font-medium tabular-nums transition cursor-pointer ${
                      selected
                        ? 'bg-[#E14D3B] dark:bg-[#F06452] text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800/80 text-[#111318] dark:text-[#F4F5F7] hover:bg-zinc-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {mins} min
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onStartEndOfTrack}
                className={`min-h-[48px] px-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                  timer.mode === 'end_of_track'
                    ? 'bg-[#E14D3B] dark:bg-[#F06452] text-white'
                    : 'bg-zinc-100 dark:bg-zinc-800/80 text-[#111318] dark:text-[#F4F5F7] hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                Fin de pista
              </button>
            </div>

            <form onSubmit={handleCustomSubmit} className="pt-2 space-y-2">
              <label className="block text-xs font-medium text-[#5E6472] dark:text-[#8D94A2]">
                Minutos personalizados
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={480}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-zinc-50 dark:bg-[#0B0C0E] border border-zinc-200 dark:border-[#23262E] text-sm font-mono tabular-nums text-[#111318] dark:text-[#F4F5F7] focus:outline-none focus:border-[#E14D3B] dark:focus:border-[#F06452]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:opacity-90 transition cursor-pointer whitespace-nowrap"
                >
                  Iniciar
                </button>
              </div>
            </form>
          </div>

          <button
            type="button"
            onClick={onToggleFadeOut}
            className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-zinc-50 dark:bg-[#0B0C0E] border border-zinc-200/80 dark:border-[#23262E] text-left cursor-pointer"
          >
            <div>
              <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7]">
                Desvanecer al finalizar
              </p>
              <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] mt-0.5">
                Baja el volumen gradualmente durante los últimos 10 segundos.
              </p>
            </div>
            <span
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                timer.fadeOut
                  ? 'bg-[#E14D3B] dark:bg-[#F06452] justify-end'
                  : 'bg-zinc-300 dark:bg-zinc-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
