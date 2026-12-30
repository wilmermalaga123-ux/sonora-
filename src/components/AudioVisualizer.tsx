import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  analyserRef: React.RefObject<AnalyserNode | null>;
  isPlaying: boolean;
  isDark: boolean;
  height?: number;
  barCount?: number;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  analyserRef,
  isPlaying,
  isDark,
  height = 42,
  barCount = 28,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(120, Math.floor(rect.width));
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const dataArray = new Uint8Array(64);
    const smoothed = new Float32Array(barCount);

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const analyser = analyserRef.current;

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
      }

      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);
      const accent = isDark ? '#F06452' : '#E14D3B';
      const muted = isDark ? 'rgba(141, 148, 162, 0.28)' : 'rgba(94, 100, 114, 0.22)';

      for (let i = 0; i < barCount; i++) {
        let target = 0.08;
        if (analyser && isPlaying) {
          const binIndex = Math.min(
            dataArray.length - 1,
            Math.floor((i / barCount) * 44)
          );
          target = Math.max(0.08, dataArray[binIndex] / 255);
        }
        smoothed[i] += (target - smoothed[i]) * (isPlaying ? 0.24 : 0.14);

        const barH = Math.max(3, smoothed[i] * (height - 4));
        const x = i * (barWidth + gap);
        const y = (height - barH) / 2;

        ctx.fillStyle = isPlaying && smoothed[i] > 0.18 ? accent : muted;
        ctx.beginPath();
        const radius = Math.min(barWidth / 2, 2);
        ctx.roundRect(x, y, barWidth, barH, radius);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [analyserRef, isPlaying, isDark, height, barCount]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className="w-full block"
      aria-hidden="true"
    />
  );
};
