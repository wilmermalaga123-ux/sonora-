import type { AudioClassification } from '../types/music';

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;
export const EQ_LABELS = ['60 Hz', '230 Hz', '910 Hz', '3.6 kHz', '14 kHz'] as const;

export const DEFAULT_COVER_URL = '/src/assets/images/cover_playlist_default_1798074540198.jpg';

const NON_MUSIC_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /\bptt[-_\s]?\d+/i, reason: 'Nota de voz (WhatsApp)' },
  { pattern: /\baud[-_\s]?\d+/i, reason: 'Audio reenviado (mensajería)' },
  { pattern: /whatsapp\s*(audio|voice)/i, reason: 'Carpeta WhatsApp' },
  { pattern: /telegram/i, reason: 'Audio de Telegram' },
  { pattern: /(voice\s*note|nota\s*de\s*voz|grabaci[oó]n|recording|memo)/i, reason: 'Grabación de voz' },
  { pattern: /(call[-_\s]|llamada|phone[-_\s]?rec)/i, reason: 'Grabación de llamada' },
  { pattern: /(ringtone|tono\s*de\s*llamada|alarma|alarm|notification|notificaci[oó]n|alert|sfx|effect|efecto)/i, reason: 'Tono o efecto del sistema' },
  { pattern: /(podcast|audiolibro|audiobook|entrevista|clase\s*\d+)/i, reason: 'Podcast o audio hablado' },
];

const MUSIC_FOLDER_PATTERNS = [
  /(^|\/)(music|m[uú]sica|songs|canciones|albums?|discograf|tracks|spotify|deezer|soundcloud|flac|mp3)/i,
];

export interface ClassificationResult {
  classification: AudioClassification;
  autoReason: string;
}

export function classifyAudioFile(
  fileName: string,
  folderPath: string,
  duration: number
): ClassificationResult {
  const combined = `${folderPath}/${fileName}`;

  for (const rule of NON_MUSIC_PATTERNS) {
    if (rule.pattern.test(combined)) {
      return { classification: 'other', autoReason: rule.reason };
    }
  }

  const inMusicFolder = MUSIC_FOLDER_PATTERNS.some((re) => re.test(folderPath));

  if (duration > 0 && duration < 25 && !inMusicFolder) {
    return { classification: 'other', autoReason: 'Clip corto menor a 25 s' };
  }

  if (inMusicFolder) {
    return { classification: 'music', autoReason: 'Carpeta de música detectada' };
  }

  if (duration >= 60) {
    return { classification: 'music', autoReason: 'Duración típica de canción' };
  }

  if (duration >= 25) {
    return { classification: 'music', autoReason: 'Clasificado como pista musical' };
  }

  return { classification: 'other', autoReason: 'Requiere revisión manual' };
}

export function parseTrackMetadata(fileName: string, folderPath: string): {
  title: string;
  artist: string;
  album: string;
  format: string;
} {
  const dotIndex = fileName.lastIndexOf('.');
  const rawExt = dotIndex > -1 ? fileName.slice(dotIndex + 1).toUpperCase() : 'AUDIO';
  const baseName = (dotIndex > -1 ? fileName.slice(0, dotIndex) : fileName)
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^\d{1,3}[\s.\-_]+/, '')
    .trim();

  let artist = 'Artista local';
  let title = baseName || 'Pista sin título';

  if (baseName.includes(' - ')) {
    const parts = baseName.split(' - ');
    const possibleArtist = parts[0].trim();
    const possibleTitle = parts.slice(1).join(' - ').trim();
    if (possibleArtist && possibleTitle) {
      artist = possibleArtist;
      title = possibleTitle;
    }
  }

  const pathParts = folderPath
    .split('/')
    .map((p) => p.trim())
    .filter((p) => p && p.toLowerCase() !== 'storage' && p.toLowerCase() !== 'emulated');

  const album =
    pathParts.length > 0 ? pathParts[pathParts.length - 1] : 'Archivos del dispositivo';

  return {
    title,
    artist,
    album,
    format: rawExt === 'MPEG' ? 'MP3' : rawExt,
  };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const rounded = Math.floor(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCountdown(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const total = Math.ceil(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSupportedAudioFile(file: File): boolean {
  if (file.type && file.type.startsWith('audio/')) return true;
  return /\.(mp3|m4a|wav|ogg|opus|flac|aac|wma|webm|aiff|alac)$/i.test(file.name);
}
