import type { EqualizerPreset } from '../types/music';

export const EQUALIZER_PRESETS: EqualizerPreset[] = [
  { id: 'flat', label: 'Plano', bands: [0, 0, 0, 0, 0], bassBoost: 0 },
  { id: 'bass', label: 'Graves', bands: [6, 4, 0, 1, 2], bassBoost: 6 },
  { id: 'vocal', label: 'Vocal', bands: [-2, 0, 5, 4, 1], bassBoost: 0 },
  { id: 'electronic', label: 'Electrónica', bands: [5, 3, -1, 4, 5], bassBoost: 5 },
  { id: 'acoustic', label: 'Acústico', bands: [3, 1, 2, 3, 2], bassBoost: 2 },
  { id: 'jazz', label: 'Jazz', bands: [3, 2, -1, 2, 3], bassBoost: 1 },
  { id: 'night', label: 'Nocturno', bands: [2, 1, -2, -1, -2], bassBoost: 2 },
];
