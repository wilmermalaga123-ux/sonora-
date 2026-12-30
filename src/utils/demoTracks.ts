import type { Track, Playlist } from '../types/music';

interface SynthTrackSpec {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl: string;
  chords: number[][];
  bpm: number;
  style: 'ambient' | 'electronic' | 'acoustic';
}

export const DEMO_TRACK_SPECS: SynthTrackSpec[] = [
  {
    id: 'demo-noche-analogica',
    title: 'Noche Analógica',
    artist: 'Valle Sereno',
    album: 'Horizonte Eléctrico',
    duration: 42,
    coverUrl: '/src/assets/images/cover_noche_analogica_1798074538109.jpg',
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
    ],
    bpm: 78,
    style: 'ambient',
  },
  {
    id: 'demo-pulso-nocturno',
    title: 'Pulso Nocturno',
    artist: 'Lía Cárdenas',
    album: 'Arquitectura del Sonido',
    duration: 38,
    coverUrl: '/src/assets/images/cover_pulso_nocturno_1798074538398.jpg',
    chords: [
      [110.0, 164.81, 196.0, 261.63], // Am7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [123.47, 164.81, 196.0, 246.94], // Em/B
    ],
    bpm: 112,
    style: 'electronic',
  },
  {
    id: 'demo-bruma-acustica',
    title: 'Bruma Acústica',
    artist: 'Mateo Solís',
    album: 'Mañanas de Río',
    duration: 40,
    coverUrl: '/src/assets/images/cover_bruma_acustica_1798074537147.jpg',
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [146.83, 220.0, 261.63, 329.63], // D9sus
    ],
    bpm: 88,
    style: 'acoustic',
  },
];

export function createInitialDemoTracks(): Track[] {
  const now = Date.now();
  return DEMO_TRACK_SPECS.map((spec, idx) => ({
    id: spec.id,
    title: spec.title,
    artist: spec.artist,
    album: spec.album,
    duration: spec.duration,
    format: 'WAV',
    sizeBytes: spec.duration * 22050 * 2 * 2,
    folderPath: 'Música/Demostración Sonora',
    originalFileName: `${spec.artist} - ${spec.title}.wav`,
    classification: 'music',
    autoReason: 'Pista incluida para prueba inmediata',
    isFavorite: idx === 0,
    isDemo: true,
    coverUrl: spec.coverUrl,
    addedAt: now - (3 - idx) * 60000,
    playCount: 0,
  }));
}

export function createInitialPlaylists(): Playlist[] {
  const now = Date.now();
  return [
    {
      id: 'pl-favoritas',
      name: 'Sesión Nocturna',
      description: 'Atmósferas cálidas y ritmos suaves para escuchar con audífonos.',
      trackIds: DEMO_TRACK_SPECS.map((s) => s.id),
      coverUrl: '/src/assets/images/cover_noche_analogica_1798074538109.jpg',
      createdAt: now - 120000,
      updatedAt: now - 120000,
    },
  ];
}

const cachedBlobUrls = new Map<string, string>();

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function getDemoTrackUrl(id: string): string | null {
  if (cachedBlobUrls.has(id)) {
    return cachedBlobUrls.get(id)!;
  }
  const spec = DEMO_TRACK_SPECS.find((s) => s.id === id);
  if (!spec) return null;

  const sampleRate = 22050;
  const numSamples = spec.duration * sampleRate;
  const buffer = new ArrayBuffer(44 + numSamples * 2 * 2);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 4, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 2, true); // stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 4, true);

  const chordLen = (60 / spec.bpm) * 8; // 8 beats per chord
  const beatLen = 60 / spec.bpm;

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const chordIdx = Math.floor(t / chordLen) % spec.chords.length;
    const localChordT = t % chordLen;
    const chord = spec.chords[chordIdx];

    // Smooth pad envelope
    const padEnv =
      Math.min(1, localChordT / 0.65) *
      Math.min(1, (chordLen - localChordT) / 0.65);

    // Master fade in/out
    const masterEnv =
      Math.min(1, t / 1.5) * Math.min(1, (spec.duration - t) / 2.2);

    let left = 0;
    let right = 0;

    // Warm Rhodes-like chord pad
    for (let c = 0; c < chord.length; c++) {
      const freq = chord[c];
      const detune = (c % 2 === 0 ? 1 : -1) * 0.0025;
      const wL = Math.sin(2 * Math.PI * freq * (1 + detune) * t);
      const wR = Math.sin(2 * Math.PI * freq * (1 - detune) * t);
      const overtone =
        spec.style === 'acoustic'
          ? 0.22 * Math.sin(4 * Math.PI * freq * t)
          : 0.14 * Math.sin(4 * Math.PI * freq * t);

      const amp = 0.095 / chord.length;
      left += (wL + overtone) * amp * (0.7 + 0.3 * padEnv);
      right += (wR + overtone) * amp * (0.7 + 0.3 * padEnv);
    }

    // Soft rhythmic bass pulse
    const bassFreq = chord[0] * 0.5;
    const beatT = t % beatLen;
    const subPulse =
      spec.style === 'electronic'
        ? Math.exp(-beatT * 6.5) * 0.24
        : Math.exp(-beatT * 3.2) * 0.12;
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * subPulse;
    left += bass;
    right += bass;

    // Gentle melodic arpeggio pluck
    const stepLen = beatLen / (spec.style === 'electronic' ? 2 : 1);
    const stepIdx = Math.floor(t / stepLen);
    const stepT = t % stepLen;
    const arpFreq = chord[stepIdx % chord.length] * 2;
    const pluckEnv = Math.exp(-stepT * (spec.style === 'acoustic' ? 5.5 : 4.2));
    const pan = (stepIdx % 4) / 3; // 0..1
    const arpSig =
      (Math.sin(2 * Math.PI * arpFreq * t) * 0.7 +
        Math.sin(4 * Math.PI * arpFreq * t) * 0.2) *
      pluckEnv *
      0.085;
    left += arpSig * (1 - pan * 0.6);
    right += arpSig * (0.4 + pan * 0.6);

    // Subtle kick thump on electronic track
    if (spec.style === 'electronic') {
      const kickEnv = Math.exp(-beatT * 18);
      const kickFreq = 48 + 90 * Math.exp(-beatT * 28);
      const kick = Math.sin(2 * Math.PI * kickFreq * beatT) * kickEnv * 0.26;
      left += kick;
      right += kick;
    }

    // Subtle shaker/hat texture
    if (spec.style !== 'ambient') {
      const hatT = (t + beatLen / 2) % beatLen;
      const hatEnv = Math.exp(-hatT * 45) * 0.028;
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      const nVal = (noise - Math.floor(noise)) * 2 - 1;
      left += nVal * hatEnv;
      right -= nVal * hatEnv * 0.9;
    }

    const sL = Math.max(-0.95, Math.min(0.95, left * masterEnv * 1.45));
    const sR = Math.max(-0.95, Math.min(0.95, right * masterEnv * 1.45));

    view.setInt16(offset, sL * 32767, true);
    view.setInt16(offset + 2, sR * 32767, true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  cachedBlobUrls.set(id, url);
  return url;
}
