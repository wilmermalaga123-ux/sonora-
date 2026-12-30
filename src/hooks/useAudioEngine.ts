import { useCallback, useEffect, useRef, useState } from 'react';
import type { EqualizerSettings, Track } from '../types/music';
import { DEFAULT_COVER_URL, EQ_FREQUENCIES } from '../utils/audioClassifier';
import { getDemoTrackUrl } from '../utils/demoTracks';
import { getAudioBlob } from '../utils/storage';

interface UseAudioEngineOptions {
  currentTrack: Track | null;
  equalizer: EqualizerSettings;
  appVolume: number; // 0 to 1.5 (independent from system volume)
  appMuted: boolean;
  onTrackEnded: () => void;
  onNext: () => void;
  onPrev: () => void;
}

export function useAudioEngine({
  currentTrack,
  equalizer,
  appVolume,
  appMuted,
  onTrackEnded,
  onNext,
  onPrev,
}: UseAudioEngineOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const fadeFactorRef = useRef<number>(1);
  const activeObjectUrlRef = useRef<string | null>(null);
  const currentTrackIdRef = useRef<string | null>(null);
  const isPlayingRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Keep latest callbacks in refs for event listeners & Media Session
  const onEndedRef = useRef(onTrackEnded);
  const onNextRef = useRef(onNext);
  const onPrevRef = useRef(onPrev);
  useEffect(() => {
    onEndedRef.current = onTrackEnded;
    onNextRef.current = onNext;
    onPrevRef.current = onPrev;
  }, [onTrackEnded, onNext, onPrev]);

  const eqRef = useRef(equalizer);
  const volRef = useRef(appVolume);
  const mutedRef = useRef(appMuted);
  useEffect(() => {
    eqRef.current = equalizer;
    volRef.current = appVolume;
    mutedRef.current = appMuted;
  }, [equalizer, appVolume, appMuted]);

  const applyGain = useCallback((fadeFactor?: number) => {
    if (typeof fadeFactor === 'number') {
      fadeFactorRef.current = fadeFactor;
    }
    const ctx = ctxRef.current;
    const gainNode = gainNodeRef.current;
    if (!gainNode || !ctx) return;
    const preampLinear = eqRef.current.enabled
      ? Math.pow(10, eqRef.current.preamp / 20)
      : 1;
    const target = mutedRef.current
      ? 0
      : Math.max(0, volRef.current) * preampLinear * fadeFactorRef.current;
    gainNode.gain.setTargetAtTime(target, ctx.currentTime, 0.03);
  }, []);

  const applyEQ = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const eq = eqRef.current;
    filtersRef.current.forEach((filter, idx) => {
      const targetGain = eq.enabled ? eq.bands[idx] : 0;
      filter.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.03);
    });
    if (bassFilterRef.current) {
      bassFilterRef.current.gain.setTargetAtTime(
        eq.enabled ? eq.bassBoost : 0,
        ctx.currentTime,
        0.03
      );
    }
    applyGain();
  }, [applyGain]);

  const ensureAudioGraph = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      // Keep native element volume at 1.0 so independent app volume is controlled
      // entirely via our Web Audio GainNode (supports 0%–150% independent gain).
      audio.volume = 1;
      audioRef.current = audio;

      audio.addEventListener('timeupdate', () => {
        setCurrentTime(audio.currentTime || 0);
        if (
          'mediaSession' in navigator &&
          typeof navigator.mediaSession.setPositionState === 'function' &&
          Number.isFinite(audio.duration) &&
          audio.duration > 0
        ) {
          try {
            navigator.mediaSession.setPositionState({
              duration: audio.duration,
              playbackRate: audio.playbackRate,
              position: Math.min(audio.duration, audio.currentTime || 0),
            });
          } catch {
            // ignore unsupported browsers
          }
        }
      });

      audio.addEventListener('loadedmetadata', () => {
        setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      });

      audio.addEventListener('play', () => {
        setIsPlaying(true);
        isPlayingRef.current = true;
        if ('mediaSession' in navigator) {
          navigator.mediaSession.playbackState = 'playing';
        }
      });

      audio.addEventListener('pause', () => {
        setIsPlaying(false);
        isPlayingRef.current = false;
        if ('mediaSession' in navigator) {
          navigator.mediaSession.playbackState = 'paused';
        }
      });

      audio.addEventListener('ended', () => {
        onEndedRef.current();
      });

      audio.addEventListener('error', () => {
        setErrorMsg('No se pudo reproducir este archivo de audio.');
        setIsPlaying(false);
        isPlayingRef.current = false;
      });
    }

    if (!ctxRef.current && audioRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const source = ctx.createMediaElementSource(audioRef.current);

      const filters: BiquadFilterNode[] = EQ_FREQUENCIES.map((freq, idx) => {
        const filter = ctx.createBiquadFilter();
        filter.frequency.value = freq;
        if (idx === 0) filter.type = 'lowshelf';
        else if (idx === EQ_FREQUENCIES.length - 1) filter.type = 'highshelf';
        else {
          filter.type = 'peaking';
          filter.Q.value = 1.25;
        }
        filter.gain.value = 0;
        return filter;
      });
      filtersRef.current = filters;

      const bassFilter = ctx.createBiquadFilter();
      bassFilter.type = 'lowshelf';
      bassFilter.frequency.value = 100;
      bassFilter.gain.value = 0;
      bassFilterRef.current = bassFilter;

      const gainNode = ctx.createGain();
      gainNode.gain.value = mutedRef.current ? 0 : volRef.current;
      gainNodeRef.current = gainNode;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.5;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.1;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      analyserRef.current = analyser;

      let prevNode: AudioNode = source;
      for (const f of filters) {
        prevNode.connect(f);
        prevNode = f;
      }
      prevNode.connect(bassFilter);
      bassFilter.connect(gainNode);
      gainNode.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(ctx.destination);

      applyEQ();
    }

    if (ctxRef.current && ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }

    return audioRef.current;
  }, [applyEQ]);

  // Sync EQ & volume changes immediately
  useEffect(() => {
    applyEQ();
  }, [equalizer, applyEQ]);

  useEffect(() => {
    applyGain();
  }, [appVolume, appMuted, applyGain]);

  // Load new track source when currentTrack changes
  useEffect(() => {
    let cancelled = false;
    if (!currentTrack) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      }
      currentTrackIdRef.current = null;
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    if (currentTrackIdRef.current === currentTrack.id) return;
    const wasPlaying = isPlayingRef.current;
    currentTrackIdRef.current = currentTrack.id;
    setErrorMsg(null);
    setCurrentTime(0);
    setDuration(currentTrack.duration || 0);

    (async () => {
      let src: string | null = null;
      if (currentTrack.isDemo) {
        src = getDemoTrackUrl(currentTrack.id);
      } else {
        const blob = await getAudioBlob(currentTrack.id);
        if (cancelled) return;
        if (blob) {
          if (activeObjectUrlRef.current) {
            URL.revokeObjectURL(activeObjectUrlRef.current);
          }
          src = URL.createObjectURL(blob);
          activeObjectUrlRef.current = src;
        }
      }

      if (cancelled) return;
      if (!src) {
        setErrorMsg('El archivo no está disponible. Vuelve a importarlo desde Escanear.');
        return;
      }

      const audio = ensureAudioGraph();
      audio.src = src;
      audio.load();
      fadeFactorRef.current = 1;
      applyGain(1);

      if (wasPlaying) {
        try {
          await audio.play();
        } catch {
          setIsPlaying(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentTrack, ensureAudioGraph, applyGain]);

  // Media Session API for real Lock Screen / Notification controls
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    if (currentTrack) {
      const cover = currentTrack.coverUrl || DEFAULT_COVER_URL;
      const absoluteCover = cover.startsWith('http')
        ? cover
        : `${window.location.origin}${cover}`;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: currentTrack.title,
          artist: currentTrack.artist,
          album: currentTrack.album,
          artwork: [
            { src: absoluteCover, sizes: '512x512', type: 'image/jpeg' },
            { src: absoluteCover, sizes: '256x256', type: 'image/jpeg' },
          ],
        });
      } catch {
        // ignore if unsupported
      }
    }

    const setHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // action not supported on this platform
      }
    };

    setHandler('play', () => {
      const audio = ensureAudioGraph();
      audio.play().catch(() => {});
    });
    setHandler('pause', () => {
      audioRef.current?.pause();
    });
    setHandler('previoustrack', () => {
      onPrevRef.current();
    });
    setHandler('nexttrack', () => {
      onNextRef.current();
    });
    setHandler('seekbackward', (details) => {
      if (!audioRef.current) return;
      const skip = details.seekOffset || 10;
      audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - skip);
    });
    setHandler('seekforward', (details) => {
      if (!audioRef.current) return;
      const skip = details.seekOffset || 10;
      const dur = audioRef.current.duration || 0;
      audioRef.current.currentTime = Math.min(dur, audioRef.current.currentTime + skip);
    });
    setHandler('seekto', (details) => {
      if (!audioRef.current || typeof details.seekTime !== 'number') return;
      audioRef.current.currentTime = details.seekTime;
    });

    return () => {
      setHandler('play', null);
      setHandler('pause', null);
      setHandler('previoustrack', null);
      setHandler('nexttrack', null);
      setHandler('seekbackward', null);
      setHandler('seekforward', null);
      setHandler('seekto', null);
    };
  }, [currentTrack, ensureAudioGraph]);

  const togglePlay = useCallback(async () => {
    if (!currentTrack) return;
    setErrorMsg(null);
    const audio = ensureAudioGraph();
    if (!audio.src) {
      let src: string | null = null;
      if (currentTrack.isDemo) {
        src = getDemoTrackUrl(currentTrack.id);
      } else {
        const blob = await getAudioBlob(currentTrack.id);
        if (blob) {
          if (activeObjectUrlRef.current) {
            URL.revokeObjectURL(activeObjectUrlRef.current);
          }
          src = URL.createObjectURL(blob);
          activeObjectUrlRef.current = src;
        }
      }
      if (!src) {
        setErrorMsg('No se encontró el audio local de esta pista.');
        return;
      }
      audio.src = src;
      audio.load();
    }

    if (audio.paused) {
      fadeFactorRef.current = 1;
      applyGain(1);
      try {
        await audio.play();
      } catch {
        setErrorMsg('Toca de nuevo para iniciar la reproducción.');
      }
    } else {
      audio.pause();
    }
  }, [currentTrack, ensureAudioGraph, applyGain]);

  const playImmediately = useCallback(
    async (track: Track) => {
      setErrorMsg(null);
      const audio = ensureAudioGraph();
      let src: string | null = null;
      if (track.isDemo) {
        src = getDemoTrackUrl(track.id);
      } else {
        const blob = await getAudioBlob(track.id);
        if (blob) {
          if (activeObjectUrlRef.current) {
            URL.revokeObjectURL(activeObjectUrlRef.current);
          }
          src = URL.createObjectURL(blob);
          activeObjectUrlRef.current = src;
        }
      }
      if (!src) {
        setErrorMsg('No se encontró el archivo de audio local.');
        return;
      }
      currentTrackIdRef.current = track.id;
      audio.src = src;
      audio.currentTime = 0;
      setCurrentTime(0);
      setDuration(track.duration || 0);
      fadeFactorRef.current = 1;
      applyGain(1);
      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
      }
    },
    [ensureAudioGraph, applyGain]
  );

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const seek = useCallback((time: number) => {
    if (!audioRef.current) return;
    const clamped = Math.max(0, Math.min(audioRef.current.duration || duration || 0, time));
    audioRef.current.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const setFadeFactor = useCallback(
    (factor: number) => {
      applyGain(Math.max(0, Math.min(1, factor)));
    },
    [applyGain]
  );

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
    };
  }, []);

  return {
    isPlaying,
    currentTime,
    duration,
    errorMsg,
    analyserRef,
    togglePlay,
    playImmediately,
    pause,
    seek,
    setFadeFactor,
  };
}
