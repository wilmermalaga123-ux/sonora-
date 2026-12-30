export type AudioClassification = 'music' | 'other';

export type RepeatMode = 'off' | 'all' | 'one';

export type ViewRoute = 'library' | 'scanner' | 'playlists' | 'equalizer' | 'timer';

export type EqualizerPresetId =
  | 'flat'
  | 'bass'
  | 'vocal'
  | 'electronic'
  | 'acoustic'
  | 'jazz'
  | 'night'
  | 'custom';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  format: string; // e.g. MP3, FLAC, WAV, M4A
  sizeBytes: number;
  folderPath: string;
  originalFileName: string;
  classification: AudioClassification;
  autoReason: string;
  isFavorite: boolean;
  isDemo?: boolean;
  coverUrl?: string;
  addedAt: number;
  playCount: number;
  lastPlayedAt?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  coverUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface EqualizerSettings {
  enabled: boolean;
  preset: EqualizerPresetId;
  bands: [number, number, number, number, number]; // dB (-12 to +12)
  bassBoost: number; // 0 to 12 dB
  preamp: number; // -6 to +6 dB
}

export interface EqualizerPreset {
  id: EqualizerPresetId;
  label: string;
  bands: [number, number, number, number, number];
  bassBoost: number;
}

export type SleepTimerMode = 'off' | 'duration' | 'end_of_track';

export interface SleepTimerState {
  mode: SleepTimerMode;
  remainingSeconds: number;
  totalSeconds: number;
  fadeOut: boolean;
}
