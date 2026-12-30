import type { EqualizerSettings, Playlist, Track } from '../types/music';

const DB_NAME = 'sonora_audio_db';
const DB_VERSION = 1;
const STORE_AUDIO = 'audio_blobs';

const LS_TRACKS = 'sonora_tracks_v1';
const LS_PLAYLISTS = 'sonora_playlists_v1';
const LS_EQ = 'sonora_equalizer_v1';
const LS_VOLUME = 'sonora_app_volume_v1';
const LS_THEME = 'sonora_theme';
const LS_MUTED = 'sonora_app_muted_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveAudioBlob(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn('No se pudo guardar el audio en IndexedDB:', err);
  }
}

export async function getAudioBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    const result = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(id);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore cleanup errors
  }
}

export function loadTracks(): Track[] {
  try {
    const raw = localStorage.getItem(LS_TRACKS);
    return raw ? (JSON.parse(raw) as Track[]) : [];
  } catch {
    return [];
  }
}

export function saveTracks(tracks: Track[]): void {
  try {
    localStorage.setItem(LS_TRACKS, JSON.stringify(tracks));
  } catch {
    // storage quota
  }
}

export function loadPlaylists(): Playlist[] {
  try {
    const raw = localStorage.getItem(LS_PLAYLISTS);
    return raw ? (JSON.parse(raw) as Playlist[]) : [];
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  try {
    localStorage.setItem(LS_PLAYLISTS, JSON.stringify(playlists));
  } catch {
    // storage quota
  }
}

export const DEFAULT_EQ: EqualizerSettings = {
  enabled: true,
  preset: 'flat',
  bands: [0, 0, 0, 0, 0],
  bassBoost: 0,
  preamp: 0,
};

export function loadEqualizer(): EqualizerSettings {
  try {
    const raw = localStorage.getItem(LS_EQ);
    if (!raw) return DEFAULT_EQ;
    const parsed = JSON.parse(raw) as Partial<EqualizerSettings>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      preset: parsed.preset ?? 'flat',
      bands: Array.isArray(parsed.bands) && parsed.bands.length === 5
        ? (parsed.bands as [number, number, number, number, number])
        : [0, 0, 0, 0, 0],
      bassBoost: typeof parsed.bassBoost === 'number' ? parsed.bassBoost : 0,
      preamp: typeof parsed.preamp === 'number' ? parsed.preamp : 0,
    };
  } catch {
    return DEFAULT_EQ;
  }
}

export function saveEqualizer(eq: EqualizerSettings): void {
  try {
    localStorage.setItem(LS_EQ, JSON.stringify(eq));
  } catch {
    // ignore
  }
}

export function loadAppVolume(): number {
  try {
    const raw = localStorage.getItem(LS_VOLUME);
    const val = raw ? parseFloat(raw) : 0.85;
    if (Number.isNaN(val)) return 0.85;
    return Math.max(0, Math.min(1.5, val));
  } catch {
    return 0.85;
  }
}

export function saveAppVolume(vol: number): void {
  try {
    localStorage.setItem(LS_VOLUME, String(Math.max(0, Math.min(1.5, vol))));
  } catch {
    // ignore
  }
}

export function loadAppMuted(): boolean {
  try {
    return localStorage.getItem(LS_MUTED) === 'true';
  } catch {
    return false;
  }
}

export function saveAppMuted(muted: boolean): void {
  try {
    localStorage.setItem(LS_MUTED, String(muted));
  } catch {
    // ignore
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(LS_THEME);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(LS_THEME, theme);
  } catch {
    // ignore
  }
}
