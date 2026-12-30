import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  FileAudio,
  FolderSearch,
  Music,
  Play,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Track } from '../types/music';
import {
  classifyAudioFile,
  formatBytes,
  formatDuration,
  isSupportedAudioFile,
  parseTrackMetadata,
} from '../utils/audioClassifier';
import { saveAudioBlob } from '../utils/storage';

type ScannerFilter = 'all' | 'music' | 'other';

interface ScannerViewProps {
  tracks: Track[];
  onImportTracks: (newTracks: Track[]) => void;
  onToggleClassification: (trackId: string) => void;
  onSetAllClassification: (classification: 'music' | 'other') => void;
  onReclassifyAuto: () => void;
  onDeleteTrack: (trackId: string) => void;
  onPlayTrack: (track: Track) => void;
}

async function readAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const timer = window.setTimeout(() => {
      URL.revokeObjectURL(url);
      resolve(0);
    }, 3500);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

export const ScannerView: React.FC<ScannerViewProps> = ({
  tracks,
  onImportTracks,
  onToggleClassification,
  onSetAllClassification,
  onReclassifyAuto,
  onDeleteTrack,
  onPlayTrack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [filter, setFilter] = useState<ScannerFilter>('all');
  const [lastSummary, setLastSummary] = useState<string | null>(null);

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter(isSupportedAudioFile);
    if (files.length === 0) {
      setLastSummary('No se encontraron archivos de audio compatibles en la selección.');
      return;
    }

    setScanning(true);
    setProgress({ done: 0, total: files.length });
    setLastSummary(null);

    const existingKeys = new Set(
      tracks.map((t) => `${t.originalFileName}::${t.sizeBytes}`)
    );
    const imported: Track[] = [];
    let skipped = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const key = `${file.name}::${file.size}`;
      if (existingKeys.has(key)) {
        skipped++;
        setProgress({ done: i + 1, total: files.length });
        continue;
      }

      const relPath =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
      const folderPath = relPath.includes('/')
        ? relPath.slice(0, relPath.lastIndexOf('/'))
        : 'Archivos seleccionados';

      const duration = await readAudioDuration(file);
      const { classification, autoReason } = classifyAudioFile(
        file.name,
        folderPath,
        duration
      );
      const meta = parseTrackMetadata(file.name, folderPath);
      const id = `local-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`;

      await saveAudioBlob(id, file);

      imported.push({
        id,
        title: meta.title,
        artist: meta.artist,
        album: meta.album,
        duration,
        format: meta.format,
        sizeBytes: file.size,
        folderPath,
        originalFileName: file.name,
        classification,
        autoReason,
        isFavorite: false,
        addedAt: Date.now() - i,
        playCount: 0,
      });

      setProgress({ done: i + 1, total: files.length });
    }

    if (imported.length > 0) {
      onImportTracks(imported);
    }

    const musicCount = imported.filter((t) => t.classification === 'music').length;
    const otherCount = imported.length - musicCount;
    setLastSummary(
      imported.length > 0
        ? `Importados ${imported.length} archivos: ${musicCount} detectados como música y ${otherCount} como otros audios${
            skipped > 0 ? ` (${skipped} ya existían).` : '.'
          }`
        : `Todos los archivos seleccionados ya estaban en tu biblioteca (${skipped} duplicados).`
    );

    setScanning(false);
    setProgress(null);
  };

  const stats = useMemo(() => {
    const music = tracks.filter((t) => t.classification === 'music').length;
    const other = tracks.filter((t) => t.classification === 'other').length;
    const localCount = tracks.filter((t) => !t.isDemo).length;
    return { total: tracks.length, music, other, localCount };
  }, [tracks]);

  const displayedTracks = useMemo(() => {
    if (filter === 'music') return tracks.filter((t) => t.classification === 'music');
    if (filter === 'other') return tracks.filter((t) => t.classification === 'other');
    return tracks;
  }, [tracks, filter]);

  return (
    <div className="animate-view-in space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F7]">
          Escanear audio
        </h1>
        <p className="mt-1 text-sm text-[#5E6472] dark:text-[#8D94A2] max-w-2xl">
          Detecta todos los audios de tus carpetas locales y elige con precisión cuáles son netamente música. Todo se guarda en tu dispositivo sin subir nada a internet.
        </p>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus,.flac,.aac,.wma"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) processFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        accept="audio/*"
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          if (e.target.files) processFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Primary Scan Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => folderInputRef.current?.click()}
          disabled={scanning}
          className="text-left p-5 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/90 dark:border-[#23262E] hover:border-[#E14D3B] dark:hover:border-[#F06452] transition group cursor-pointer disabled:opacity-60"
        >
          <div className="w-11 h-11 rounded-xl bg-[#E14D3B]/10 dark:bg-[#F06452]/15 text-[#E14D3B] dark:text-[#F06452] flex items-center justify-center mb-4">
            <FolderSearch className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
            Escanear carpeta completa
          </h2>
          <p className="mt-1 text-xs text-[#5E6472] dark:text-[#8D94A2] leading-relaxed">
            Ideal para revisar Música, Descargas o WhatsApp Audio de una sola vez y filtrar notas de voz automáticamente.
          </p>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={scanning}
          className="text-left p-5 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/90 dark:border-[#23262E] hover:border-[#E14D3B] dark:hover:border-[#F06452] transition group cursor-pointer disabled:opacity-60"
        >
          <div className="w-11 h-11 rounded-xl bg-zinc-200/70 dark:bg-zinc-800 text-[#111318] dark:text-[#F4F5F7] flex items-center justify-center mb-4">
            <Upload className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
            Elegir archivos de audio
          </h2>
          <p className="mt-1 text-xs text-[#5E6472] dark:text-[#8D94A2] leading-relaxed">
            Compatible con MP3, FLAC, M4A, WAV, OGG, OPUS y AAC desde el administrador de archivos del teléfono.
          </p>
        </button>
      </div>

      {/* Progress / Feedback */}
      {scanning && progress && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#111318] dark:text-[#F4F5F7]">
            <span>Analizando archivos de audio…</span>
            <span className="font-mono tabular-nums">
              {progress.done} / {progress.total}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E14D3B] dark:bg-[#F06452] transition-all duration-150"
              style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }}
            />
          </div>
        </div>
      )}

      {lastSummary && (
        <div className="px-4 py-3 rounded-xl bg-[#E14D3B]/10 dark:bg-[#F06452]/12 text-xs sm:text-sm text-[#111318] dark:text-[#F4F5F7]">
          {lastSummary}
        </div>
      )}

      {/* Clean Unboxed Stats Summary */}
      <div className="grid grid-cols-3 gap-4 py-4 border-y border-zinc-200/80 dark:border-[#23262E]">
        <div>
          <p className="text-xs text-[#5E6472] dark:text-[#8D94A2]">Total detectado</p>
          <p className="mt-0.5 text-2xl font-semibold text-[#111318] dark:text-[#F4F5F7] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5E6472] dark:text-[#8D94A2]">Netamente música</p>
          <p className="mt-0.5 text-2xl font-semibold text-[#E14D3B] dark:text-[#F06452] tabular-nums">
            {stats.music}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#5E6472] dark:text-[#8D94A2]">Otros audios</p>
          <p className="mt-0.5 text-2xl font-semibold text-[#111318] dark:text-[#F4F5F7] tabular-nums">
            {stats.other}
          </p>
        </div>
      </div>

      {/* Classification Review Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-200/60 dark:bg-[#14161A]">
          {(
            [
              { id: 'all', label: `Todos (${stats.total})` },
              { id: 'music', label: `Música (${stats.music})` },
              { id: 'other', label: `Otros (${stats.other})` },
            ] as { id: ScannerFilter; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                filter === t.id
                  ? 'bg-white dark:bg-[#23262E] text-[#111318] dark:text-[#F4F5F7]'
                  : 'text-[#5E6472] dark:text-[#8D94A2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReclassifyAuto}
            className="min-h-[38px] px-3 rounded-lg text-xs font-medium bg-zinc-200/70 dark:bg-[#14161A] border border-transparent dark:border-[#23262E] text-[#111318] dark:text-[#F4F5F7] inline-flex items-center gap-1.5 hover:opacity-85 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Filtro automático
          </button>
          <button
            type="button"
            onClick={() => onSetAllClassification('music')}
            className="min-h-[38px] px-3 rounded-lg text-xs font-medium bg-zinc-200/70 dark:bg-[#14161A] border border-transparent dark:border-[#23262E] text-[#111318] dark:text-[#F4F5F7] inline-flex items-center gap-1.5 hover:opacity-85 transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Todo es música
          </button>
        </div>
      </div>

      {/* Classification Checklist */}
      <div className="divide-y divide-zinc-200/70 dark:divide-[#23262E]/90 rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200/80 dark:border-[#23262E] overflow-hidden">
        {displayedTracks.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#5E6472] dark:text-[#8D94A2]">
            No hay audios en esta categoría.
          </div>
        ) : (
          displayedTracks.map((track) => {
            const isMusic = track.classification === 'music';
            return (
              <div
                key={track.id}
                className="flex items-center gap-3 px-3.5 sm:px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition"
              >
                <button
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  aria-label={`Escuchar ${track.title}`}
                  className="min-w-[40px] min-h-[40px] rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-[#111318] dark:text-[#F4F5F7] hover:bg-[#E14D3B] hover:text-white dark:hover:bg-[#F06452] transition shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </button>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F7] truncate">
                    {track.title}
                  </p>
                  <p className="text-xs text-[#5E6472] dark:text-[#8D94A2] truncate mt-0.5">
                    {track.folderPath}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="tabular-nums">{formatDuration(track.duration)}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="tabular-nums">{formatBytes(track.sizeBytes)}</span>
                  </p>
                  <p className="text-[11px] text-[#5E6472]/80 dark:text-[#8D94A2]/80 truncate mt-0.5">
                    {track.autoReason}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleClassification(track.id)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition shrink-0 whitespace-nowrap cursor-pointer ${
                    isMusic
                      ? 'bg-[#E14D3B]/12 dark:bg-[#F06452]/18 text-[#E14D3B] dark:text-[#F06452]'
                      : 'bg-zinc-200/80 dark:bg-zinc-800 text-[#5E6472] dark:text-[#8D94A2]'
                  }`}
                >
                  {isMusic ? (
                    <>
                      <Music className="w-3.5 h-3.5" />
                      <span>Música</span>
                    </>
                  ) : (
                    <>
                      <FileAudio className="w-3.5 h-3.5" />
                      <span>Otro</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteTrack(track.id)}
                  aria-label={`Eliminar ${track.title}`}
                  className="min-w-[36px] min-h-[36px] hidden sm:flex items-center justify-center rounded-full text-[#5E6472] dark:text-[#8D94A2] hover:text-red-500 transition shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
