import React, { useMemo } from 'react';
import { RotateCcw, Volume1, Volume2, VolumeX } from 'lucide-react';
import type { EqualizerPresetId, EqualizerSettings } from '../types/music';
import { EQ_LABELS } from '../utils/audioClassifier';
import { EQUALIZER_PRESETS } from '../utils/equalizerPresets';

interface EqualizerViewProps {
  equalizer: EqualizerSettings;
  appVolume: number;
  appMuted: boolean;
  isDark: boolean;
  onUpdateEQ: (next: EqualizerSettings) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
}

export const EqualizerView: React.FC<EqualizerViewProps> = ({
  equalizer,
  appVolume,
  appMuted,
  isDark,
  onUpdateEQ,
  onVolumeChange,
  onToggleMute,
}) => {
  const handleSelectPreset = (id: EqualizerPresetId) => {
    const preset = EQUALIZER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    onUpdateEQ({
      ...equalizer,
      enabled: true,
      preset: id,
      bands: [...preset.bands] as [number, number, number, number, number],
      bassBoost: preset.bassBoost,
    });
  };

  const handleBandChange = (idx: number, val: number) => {
    const nextBands = [...equalizer.bands] as [number, number, number, number, number];
    nextBands[idx] = val;
    onUpdateEQ({
      ...equalizer,
      enabled: true,
      preset: 'custom',
      bands: nextBands,
    });
  };

  // Smooth SVG curve path for the 5-band frequency response
  const curvePath = useMemo(() => {
    const w = 500;
    const h = 110;
    const midY = h / 2;
    const points = equalizer.bands.map((db, i) => {
      const effectiveDb = equalizer.enabled ? db : 0;
      const x = (i / 4) * (w - 40) + 20;
      const y = midY - (effectiveDb / 12) * (h * 0.4);
      return { x, y };
    });

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    const area = `${d} L ${points[points.length - 1].x} ${h} L ${points[0].x} ${h} Z`;
    return { line: d, area, points };
  }, [equalizer.bands, equalizer.enabled]);

  const accentColor = isDark ? '#F06452' : '#E14D3B';
  const volPercent = Math.round(appVolume * 100);
  const displayVolPercent = appMuted ? 0 : volPercent;

  return (
    <div className="animate-view-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F7]">
            Ecualizador y volumen
          </h1>
          <p className="mt-1 text-sm text-[#5E6472] dark:text-[#8D94A2]">
            Ajusta el perfil acústico de 5 bandas y el volumen propio de Sonora separado del sistema.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onUpdateEQ({ ...equalizer, enabled: !equalizer.enabled })}
            className={`min-h-[42px] px-4 rounded-full text-sm font-medium transition cursor-pointer ${
              equalizer.enabled
                ? 'bg-[#E14D3B] dark:bg-[#F06452] text-white'
                : 'bg-zinc-200 dark:bg-zinc-800 text-[#5E6472] dark:text-[#8D94A2]'
            }`}
          >
            {equalizer.enabled ? 'EQ activo' : 'EQ omitido'}
          </button>
          <button
            type="button"
            onClick={() => handleSelectPreset('flat')}
            aria-label="Restablecer ecualizador"
            className="min-h-[42px] min-w-[42px] rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-[#111318] dark:text-[#F4F5F7] flex items-center justify-center hover:opacity-85 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Independent App Volume Module */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
              Volumen independiente de la app
            </h2>
            <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] mt-0.5">
              Control aparte del volumen físico del teléfono. Incluye amplificación segura hasta 150%.
            </p>
          </div>
          <span
            className={`text-2xl font-mono font-medium tabular-nums shrink-0 ${
              volPercent > 100 && !appMuted
                ? 'text-[#E14D3B] dark:text-[#F06452]'
                : 'text-[#111318] dark:text-[#F4F5F7]'
            }`}
          >
            {displayVolPercent}%
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={appMuted ? 'Reactivar volumen de la app' : 'Silenciar app'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-[#111318] dark:text-[#F4F5F7] hover:opacity-85 transition shrink-0 cursor-pointer"
          >
            {appMuted || volPercent === 0 ? (
              <VolumeX className="w-5 h-5" />
            ) : volPercent < 60 ? (
              <Volume1 className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>

          <div className="relative flex-1 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden pointer-events-none">
              <div
                className="h-full rounded-full bg-[#E14D3B] dark:bg-[#F06452] transition-all duration-100"
                style={{ width: `${(displayVolPercent / 150) * 100}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.01}
              value={appMuted ? 0 : appVolume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label="Volumen independiente de la aplicación"
              className="sonora-slider absolute inset-0 w-full h-6"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[25, 50, 75, 100, 125, 150].map((lvl) => {
            const active = !appMuted && Math.round(appVolume * 100) === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onVolumeChange(lvl / 100)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-mono tabular-nums transition cursor-pointer ${
                  active
                    ? 'bg-[#E14D3B] dark:bg-[#F06452] text-white'
                    : 'bg-zinc-100 dark:bg-zinc-800/80 text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7]'
                }`}
              >
                {lvl}%
              </button>
            );
          })}
        </div>
      </section>

      {/* Equalizer Presets & Curve */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] space-y-5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {EQUALIZER_PRESETS.map((preset) => {
            const active = equalizer.preset === preset.id && equalizer.enabled;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800/70 text-[#5E6472] dark:text-[#8D94A2] hover:text-[#111318] dark:hover:text-[#F4F5F7]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          {equalizer.preset === 'custom' && (
            <span className="min-h-[38px] px-3.5 inline-flex items-center text-xs font-medium text-[#E14D3B] dark:text-[#F06452] whitespace-nowrap">
              Personalizado
            </span>
          )}
        </div>

        {/* Live EQ Response Curve */}
        <div className="w-full rounded-xl bg-zinc-50 dark:bg-[#0B0C0E] border border-zinc-200/70 dark:border-[#23262E] p-3">
          <svg
            viewBox="0 0 500 110"
            className="w-full h-24 sm:h-28 block"
            aria-label="Curva de respuesta del ecualizador"
          >
            <defs>
              <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line
              x1="0"
              y1="55"
              x2="500"
              y2="55"
              stroke="currentColor"
              className="text-zinc-300 dark:text-zinc-800"
              strokeDasharray="4 4"
            />
            <path d={curvePath.area} fill="url(#eqGrad)" />
            <path
              d={curvePath.line}
              fill="none"
              stroke={accentColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              className="transition-all duration-150"
            />
            {curvePath.points.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r="4.5"
                fill={accentColor}
                className="transition-all duration-150"
              />
            ))}
          </svg>
        </div>

        {/* 5 Band Sliders */}
        <div className="grid grid-cols-5 gap-2 sm:gap-4">
          {EQ_LABELS.map((label, idx) => {
            const val = equalizer.bands[idx];
            return (
              <div key={label} className="flex flex-col items-center gap-3">
                <span className="text-xs font-mono tabular-nums text-[#111318] dark:text-[#F4F5F7]">
                  {val > 0 ? `+${val}` : val} dB
                </span>
                <div className="h-36 flex items-center justify-center relative">
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={val}
                    onChange={(e) => handleBandChange(idx, parseFloat(e.target.value))}
                    aria-label={`Banda ${label}`}
                    className="h-32 accent-[#E14D3B] dark:accent-[#F06452] [writing-mode:vertical-lr] [direction:rtl] cursor-pointer"
                  />
                </div>
                <span className="text-[11px] sm:text-xs font-medium text-[#5E6472] dark:text-[#8D94A2] whitespace-nowrap">
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Bass Boost & Preamp */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-zinc-200/80 dark:border-[#23262E]">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#111318] dark:text-[#F4F5F7]">
                Refuerzo de graves
              </span>
              <span className="font-mono tabular-nums text-[#5E6472] dark:text-[#8D94A2]">
                +{equalizer.bassBoost} dB
              </span>
            </div>
            <div className="relative flex items-center">
              <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full bg-[#E14D3B] dark:bg-[#F06452]"
                  style={{ width: `${(equalizer.bassBoost / 12) * 100}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={equalizer.bassBoost}
                onChange={(e) =>
                  onUpdateEQ({
                    ...equalizer,
                    enabled: true,
                    preset: 'custom',
                    bassBoost: parseFloat(e.target.value),
                  })
                }
                aria-label="Refuerzo de graves"
                className="sonora-slider absolute inset-0 w-full h-6"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#111318] dark:text-[#F4F5F7]">
                Preamplificador
              </span>
              <span className="font-mono tabular-nums text-[#5E6472] dark:text-[#8D94A2]">
                {equalizer.preamp > 0 ? `+${equalizer.preamp}` : equalizer.preamp} dB
              </span>
            </div>
            <div className="relative flex items-center">
              <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full bg-[#E14D3B] dark:bg-[#F06452]"
                  style={{ width: `${((equalizer.preamp + 6) / 12) * 100}%` }}
                />
              </div>
              <input
                type="range"
                min={-6}
                max={6}
                step={0.5}
                value={equalizer.preamp}
                onChange={(e) =>
                  onUpdateEQ({
                    ...equalizer,
                    enabled: true,
                    preamp: parseFloat(e.target.value),
                  })
                }
                aria-label="Preamplificador"
                className="sonora-slider absolute inset-0 w-full h-6"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
