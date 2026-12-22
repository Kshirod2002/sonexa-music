import { Maximize2, Volume2, Play, Pause, Shuffle, SkipBack, SkipForward, Repeat, Heart, } from 'lucide-react';

import { useEffect, useRef, useState, type ChangeEvent, } from 'react';
import type { AudiusTrack } from '../services/audius';
import { createPortal } from 'react-dom';

import {
  getArtworkUrl,
  getTrackStreamUrl,
} from '../services/audius';
import SonexaPlayer, { isNativeAndroid } from '../plugins/sonexaPlayer';
// Supabase uploaded song type
export type UploadedSong = {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  genre?: string | null;
  audio_url: string;
  artwork_url?: string | null;
  artwork?: AudiusTrack['artwork'];
  duration?: number | null;
};

// MusicPlayer supports Audius and Supabase songs
export type PlayerTrack = AudiusTrack | UploadedSong;

type MusicPlayerProps = {
  track: PlayerTrack | null;
  playbackQueue: PlayerTrack[];
  playbackCommand: number;
  playbackAction: {
  id: number;
  action: 'play' | 'pause' | 'stop';
} | null;
  previousTrack: PlayerTrack | null;
  nextTrack: PlayerTrack | null;
  isShuffle: boolean;
  onToggleShuffle: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onNativeTrackChanged: (mediaId: string) => void;
  isRepeat: boolean;
  onToggleRepeat: () => void;
  onTrackEnded: () => void;
  onPlaybackStateChange: (isPlaying: boolean) => void;
  isLiked: boolean;
  onToggleLike: () => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (isOpen: boolean) => void;
  isMobilePlayerOpen: boolean;
  setIsMobilePlayerOpen: (isOpen: boolean) => void;
};

// Format seconds into minutes and seconds
function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

export default function MusicPlayer({
  track,
  playbackQueue,
  playbackCommand,
  playbackAction,
  previousTrack,
  nextTrack,
  isShuffle,
  onToggleShuffle,
  onNext,
  onPrevious,
  onNativeTrackChanged,
  isRepeat,
  onToggleRepeat,
  onTrackEnded,
  onPlaybackStateChange,
  isLiked,
  onToggleLike,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  isMobilePlayerOpen,
  setIsMobilePlayerOpen,
}: MusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  // Mobile album carousel swipe handling
  const touchStartX = useRef<number | null>(null);
  // Tracks the last queue synchronized with native Android.
  const onNextRef = useRef(onNext);
  const onPreviousRef = useRef(onPrevious);
  const onTrackEndedRef = useRef(onTrackEnded);
  const onNativeTrackChangedRef = useRef(onNativeTrackChanged);
  const skipTrackLoadForIdRef = useRef<string | null>(null);
  const currentTrackIdRef = useRef<string | null>(track?.id ?? null);

  // Keep the currently selected track ID up to date.
  currentTrackIdRef.current = track?.id ?? null;

  useEffect(() => {
    onNextRef.current = onNext;
    onPreviousRef.current = onPrevious;
    onTrackEndedRef.current = onTrackEnded;
    onNativeTrackChangedRef.current = onNativeTrackChanged;
  }, [
    onNext,
    onPrevious,
    onTrackEnded,
    onNativeTrackChanged,
  ]);

  const handleCarouselTouchStart = (
    event: React.TouchEvent<HTMLDivElement>
  ) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleCarouselTouchEnd = (
    event: React.TouchEvent<HTMLDivElement>
  ) => {
    if (touchStartX.current === null) return;

    const difference =
      event.changedTouches[0].clientX - touchStartX.current;

    if (difference < -50) {
      onNext();
    } else if (difference > 50) {
      onPrevious();
    }

    touchStartX.current = null;
  };

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(65);
  const [audioError, setAudioError] = useState('');


  // Listen for native Android notification and Bluetooth controls.
  useEffect(() => {
    if (!isNativeAndroid()) return;

    let active = true;

    const listenerHandles: Array<{
      remove: () => Promise<void>;
    }> = [];

    const registerListeners = async () => {
      try {
        const nextHandle = await SonexaPlayer.addListener(
          'remoteNext',
          () => {
            if (active) {
              onNextRef.current();
            }
          }
        );

        if (!active) {
          await nextHandle.remove();
          return;
        }

        listenerHandles.push(nextHandle);

        const previousHandle = await SonexaPlayer.addListener(
          'remotePrevious',
          () => {
            if (active) {
              onPreviousRef.current();
            }
          }
        );

        if (!active) {
          await previousHandle.remove();
          return;
        }

        listenerHandles.push(previousHandle);
        const trackEndedHandle = await SonexaPlayer.addListener(
          'trackEnded',
          () => {
            if (active) {
              onTrackEndedRef.current();
            }
          }
        );

        if (!active) {
          await trackEndedHandle.remove();
          return;
        }

        listenerHandles.push(trackEndedHandle);

        // Listen for track changes made directly by native ExoPlayer.
        const trackChangedHandle = await SonexaPlayer.addListener(
          'trackChanged',
          (event) => {
            if (active && event.mediaId) {
              // Skip queue loading only when Android has changed
              skipTrackLoadForIdRef.current =
                event.mediaId !== currentTrackIdRef.current
                  ? event.mediaId
                  : null;

              onNativeTrackChangedRef.current(event.mediaId);
            }
          }
        );
        if (!active) {
          await trackChangedHandle.remove();
          return;
        }

        listenerHandles.push(trackChangedHandle);

        console.log('[Sonexa Native] Media controls listeners registered');
      } catch (error) {
        console.error(
          '[Sonexa Native] Media controls listener failed:',
          error
        );
      }
    };

    void registerListeners();

    return () => {
      active = false;

      listenerHandles.forEach((handle) => {
        void handle.remove();
      });
    };
  }, []);

  // Check native Android MediaSession connection
  useEffect(() => {
    if (!isNativeAndroid()) return;

    let active = true;

    SonexaPlayer.getConnectionStatus()
      .then(({ connected }) => {
        if (active) {
          console.log('[Sonexa Native] MediaSession connected:', connected);
        }
      })
      .catch((error) => {
        if (active) {
          console.error('[Sonexa Native] Connection check failed:', error);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Load the selected track
  useEffect(() => {
    const nativeAndroid = isNativeAndroid();
    const audio = audioRef.current;
    let cancelled = false;

    if (!nativeAndroid && !audio) return;

    // Skip only the queue reload for the exact track selected by native ExoPlayer.
    if (
      nativeAndroid &&
      skipTrackLoadForIdRef.current === track?.id
    ) {
      skipTrackLoadForIdRef.current = null;
      return;
    }

    if (!track) {
      if (nativeAndroid) {
        SonexaPlayer.pause().catch((error) => {
          console.error('[Sonexa Native] Pause failed:', error);
        });
      } else if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }

      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setAudioError('');
      onPlaybackStateChange(false);

      return;
    }

    const audioSource =
      'audio_url' in track && track.audio_url
        ? track.audio_url
        : getTrackStreamUrl(track.id);

    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(track.duration || 0);
    setAudioError('');

    if (nativeAndroid) {
      const isUploaded =
        'audio_url' in track && Boolean(track.audio_url);

      const nativeTrack = {
        id: track.id,
        url: audioSource,
        title: track.title || 'Unknown Track',
        artist:
          'audio_url' in track
            ? track.artist || 'Unknown Artist'
            : track.user?.name || track.user?.handle || 'Unknown Artist',
        artwork: isUploaded
          ? track.artwork_url || getArtworkUrl(track.artwork)
          : getArtworkUrl(track.artwork),
      };

      const loadNativeTrack = async () => {
        try {
          const nativeQueue = playbackQueue.map((queueTrack) => {
            const queueIsUploaded =
              'audio_url' in queueTrack && Boolean(queueTrack.audio_url);

            const queueAudioSource =
              queueIsUploaded && 'audio_url' in queueTrack
                ? queueTrack.audio_url
                : getTrackStreamUrl(queueTrack.id);

            return {
              id: queueTrack.id,
              url: queueAudioSource,
              title: queueTrack.title || 'Unknown Track',
              artist:
                'audio_url' in queueTrack
                  ? queueTrack.artist || 'Unknown Artist'
                  : queueTrack.user?.name ||
                  queueTrack.user?.handle ||
                  'Unknown Artist',
              artwork:
                'audio_url' in queueTrack
                  ? queueTrack.artwork_url || getArtworkUrl(queueTrack.artwork)
                  : getArtworkUrl(queueTrack.artwork),
            };
          });

          let startIndex = nativeQueue.findIndex(
            (item) => item.id === track.id
          );

          if (startIndex === -1) {
            nativeQueue.unshift(nativeTrack);
            startIndex = 0;
          }
          console.log('[Sonexa Native] Queue diagnostic:', {
            totalTracks: nativeQueue.length,
            startIndex,
            currentTrack: nativeQueue[startIndex]?.title,
            firstTrack: nativeQueue[0]?.title,
            lastTrack: nativeQueue[nativeQueue.length - 1]?.title,
          });
          await SonexaPlayer.setQueue({
            tracks: nativeQueue,
            startIndex,
          });

          await SonexaPlayer.setShuffleMode({
            enabled: isShuffle,
          });

          await SonexaPlayer.setRepeatMode({
            enabled: isRepeat,
          });

          if (cancelled) return;

          await SonexaPlayer.play();

          if (cancelled) return;

          setIsPlaying(true);
          setAudioError('');
          onPlaybackStateChange(true);

          console.log('[Sonexa Native] Queue playing:', track.title);
        } catch (error) {
          if (cancelled) return;

          console.error('[Sonexa Native] Track playback failed:', error);
          setIsPlaying(false);
          setAudioError('Unable to play this track. Try another song.');
          onPlaybackStateChange(false);
        }
      };

      void loadNativeTrack();
    } else if (audio) {
      audio.pause();
      audio.src = audioSource;
      audio.load();

      audio.play()
        .then(() => {
          if (cancelled) return;
          setIsPlaying(true);
        })
        .catch((error) => {
          if (cancelled) return;

          console.warn('Audio autoplay failed:', error);
          setIsPlaying(false);
          setAudioError('Press play to start this track.');
        });
    }

    return () => {
      cancelled = true;

      if (!nativeAndroid && audio) {
        audio.pause();
      }
    };
  }, [track?.id, playbackQueue]);

  useEffect(() => {
    if (isNativeAndroid()) {
      SonexaPlayer.setVolume({ volume: volume / 100 })
        .catch((error) =>
          console.error('[Sonexa Native] Volume failed:', error)
        );
      return;
    }

    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  // Sync native Android playback state with React
  useEffect(() => {
    if (!isNativeAndroid() || !track) return;

    let active = true;
    let timer: number | undefined;

    const syncPlayerState = async () => {
      try {
        const state = await SonexaPlayer.getPlayerState();

        if (!active) return;

        if (state.isReady) {
          setCurrentTime(Math.max(0, state.currentTime / 1000));

          if (Number.isFinite(state.duration) && state.duration > 0) {
            setDuration(state.duration / 1000);
          }
        }

        setIsPlaying(state.isPlaying);
        onPlaybackStateChange(state.isPlaying);

        timer = window.setTimeout(
          syncPlayerState,
          state.isPlaying ? 500 : 1500
        );
      } catch (error) {
        console.error('[Sonexa Native] State sync failed:', error);

        if (active) {
          timer = window.setTimeout(syncPlayerState, 2000);
        }
      }
    };

    syncPlayerState();

    return () => {
      active = false;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [track?.id]);
  // Play and pause
  const togglePlayback = async () => {
    if (!track) return;

    if (isNativeAndroid()) {
      try {
        const state = await SonexaPlayer.getPlayerState();

        if (state.isPlaying) {
          await SonexaPlayer.pause();
          setIsPlaying(false);
          onPlaybackStateChange(false);
        } else {
          await SonexaPlayer.play();
          setIsPlaying(true);
          setAudioError('');
          onPlaybackStateChange(true);
        }
      } catch (error) {
        console.error('[Sonexa Native] Playback control failed:', error);
        setAudioError('Unable to control native playback.');
      }

      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
        setAudioError('');
      } catch (error) {
        console.error('Playback failed:', error);
        setIsPlaying(false);
        setAudioError('Unable to play this track. Try another song.');
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };
  const lastPlaybackCommand = useRef(0);
  const lastPlaybackActionId = useRef(0);

  useEffect(() => {
    if (
      playbackCommand === 0 ||
      playbackCommand === lastPlaybackCommand.current
    ) {
      return;
    }

    lastPlaybackCommand.current = playbackCommand;

    if (!track) return;

    const handlePlaybackCommand = async () => {
      if (isNativeAndroid()) {
        try {
          const state = await SonexaPlayer.getPlayerState();

          if (state.isPlaying) {
            await SonexaPlayer.pause();
            setIsPlaying(false);
            onPlaybackStateChange(false);
          } else {
            await SonexaPlayer.play();
            setIsPlaying(true);
            setAudioError('');
            onPlaybackStateChange(true);
          }
        } catch (error) {
          console.error('[Sonexa Native] Playback command failed:', error);
        }

        return;
      }

      const audio = audioRef.current;
      if (!audio) return;

      if (audio.paused) {
        try {
          await audio.play();
          setIsPlaying(true);
          setAudioError('');
        } catch (error) {
          console.error('Playback failed:', error);
          setIsPlaying(false);
          setAudioError('Unable to play this track. Try another song.');
        }
      } else {
        audio.pause();
        setIsPlaying(false);
      }
    };

    handlePlaybackCommand();
  }, [playbackCommand]);

useEffect(() => {
  if (!playbackAction || !track) return;

  if (playbackAction.id === lastPlaybackActionId.current) {
    return;
  }

  lastPlaybackActionId.current = playbackAction.id;

  const action = playbackAction.action;

  const executePlaybackAction = async () => {
    try {
      if (isNativeAndroid()) {
        if (action === 'play') {
          await SonexaPlayer.play();
          setIsPlaying(true);
          setAudioError('');
          onPlaybackStateChange(true);
        } else if (action === 'pause') {
          await SonexaPlayer.pause();
          setIsPlaying(false);
          onPlaybackStateChange(false);
        } else if (action === 'stop') {
          await SonexaPlayer.pause();
          await SonexaPlayer.seek({ positionMs: 0 });
          setIsPlaying(false);
          onPlaybackStateChange(false);
        }

        return;
      }

      const audio = audioRef.current;
      if (!audio) return;

      if (action === 'play') {
        await audio.play();
        setIsPlaying(true);
        setAudioError('');
        onPlaybackStateChange(true);
      } else if (action === 'pause') {
        audio.pause();
        setIsPlaying(false);
        onPlaybackStateChange(false);
      } else if (action === 'stop') {
        audio.pause();
        audio.currentTime = 0;
        setIsPlaying(false);
        onPlaybackStateChange(false);
      }
    } catch (error) {
      console.error('[Sonexa] Explicit playback action failed:', error);
    }
  };

  void executePlaybackAction();
}, [playbackAction, track?.id, onPlaybackStateChange]);

  const handleSeek = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);

    if (isNativeAndroid()) {
      SonexaPlayer.seek({ positionMs: Math.round(value * 1000) })
        .then(() => setCurrentTime(value))
        .catch((error) =>
          console.error('[Sonexa Native] Seek failed:', error)
        );
      return;
    }

    if (audioRef.current) {
      audioRef.current.currentTime = value;
      setCurrentTime(value);
    }
  };

  // Volume change
  const handleVolume = (event: ChangeEvent<HTMLInputElement>) => {
    setVolume(Number(event.target.value));
  };

  // Track ended
  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    onTrackEnded();
  };

  // Artwork for both sources
  const artwork = !track
    ? ''
    : 'audio_url' in track && track.audio_url
      ? track.artwork_url || getArtworkUrl(track.artwork)
      : getArtworkUrl(track.artwork);

  // Previous song artwork
  const previousArtwork = !previousTrack
    ? ''
    : 'audio_url' in previousTrack
      ? previousTrack.artwork_url || getArtworkUrl(previousTrack.artwork)
      : getArtworkUrl(previousTrack.artwork);

  // Next song artwork
  const nextArtwork = !nextTrack
    ? ''
    : 'audio_url' in nextTrack
      ? nextTrack.artwork_url || getArtworkUrl(nextTrack.artwork)
      : getArtworkUrl(nextTrack.artwork);

  // Artist name for both sources
  const artistName = !track
    ? 'Select a song to start listening'
    : 'audio_url' in track
      ? track.artist || 'Unknown Artist'
      : track.user?.name || track.user?.handle || 'Unknown Artist';

  const controlClass =
    'flex cursor-pointer h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30';

  return (
    <footer
      className={`${isMobileMenuOpen ? 'hidden sm:flex' : 'flex'} fixed bottom-2 left-1/2 z-[100] w-[calc(100%-16px)] -translate-x-1/2 min-h-[76px] shrink-0 items-center rounded-[18px] border border-purple-300/20 bg-gradient-to-r from-[#171426]/95 via-[#171523]/95 to-[#21172b]/95 px-3 py-2 text-white shadow-[0_0_25px_rgba(124,58,237,0.12)] backdrop-blur-2xl sm:static sm:w-full sm:translate-x-0 sm:z-auto sm:px-5`} >
      {/* Audio element */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={() =>
          setCurrentTime(audioRef.current?.currentTime || 0)
        }
        onLoadedMetadata={() => {
          const audioDuration = audioRef.current?.duration;

          setDuration(
            Number.isFinite(audioDuration) && audioDuration
              ? audioDuration
              : track?.duration || 0
          );
        }}
        onEnded={handleEnded}
        onPlay={() => {
          setIsPlaying(true);
          onPlaybackStateChange(true);
        }}
        onPause={() => {
          setIsPlaying(false);
          onPlaybackStateChange(false);
        }}
        onError={() => {
          if (track) {
            setIsPlaying(false);
            setAudioError(
              'Stream unavailable. Please choose another track.'
            );
          }
        }}
      />
      {/* Mobile Mini Player */}
      <div className="flex sm:hidden w-full min-w-0 items-center gap-2">

        {/* Album artwork and song information */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {artwork ? (
            <img
              src={artwork}
              alt="Album cover"
              onClick={() => setIsMobilePlayerOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setIsMobilePlayerOpen(true);
                }
              }}
              className="h-11 w-11 shrink-0 cursor-pointer rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-fuchsia-500 text-xl">
              ♫
            </div>
          )}

          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-xs font-bold text-white">
              {track?.title || 'No song selected'}
            </span>
            <span className="truncate text-[10px] text-gray-400">
              {artistName}
            </span>
          </div>
        </div>

        {/* Previous, Play/Pause and Next */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Previous"
            disabled={!track}
            onClick={onPrevious}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-300 disabled:opacity-30"
          >
            <SkipBack size={18} />
          </button>

          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            disabled={!track}
            onClick={togglePlayback}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white shadow-lg disabled:opacity-40"
          >
            {isPlaying ? (
              <Pause size={19} fill="currentColor" />
            ) : (
              <Play size={19} fill="currentColor" />
            )}
          </button>

          <button
            type="button"
            aria-label="Next"
            disabled={!track}
            onClick={onNext}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-300 disabled:opacity-30"
          >
            <SkipForward size={18} />
          </button>
        </div>

        {/* Sonic Radar Menu Button */}
        {!isMobileMenuOpen && (
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-purple-300/60 bg-gradient-to-br from-[#2b1450] via-[#6d28d9] to-[#a21caf] text-white shadow-[0_0_20px_rgba(168,85,247,0.5)]"
          >
            <svg
              viewBox="0 0 48 48"
              className="h-8 w-8 overflow-visible"
              fill="none"
            >
              <circle cx="24" cy="24" r="19" stroke="#e9d5ff" strokeWidth="1" opacity="0.45" />
              <circle cx="24" cy="24" r="13" stroke="#e9d5ff" strokeWidth="1" opacity="0.55" />
              <circle cx="24" cy="24" r="7" stroke="#e9d5ff" strokeWidth="1" opacity="0.65" />

              <g
                className="origin-center animate-spin"
                style={{ transformOrigin: '24px 24px', animationDuration: '3s' }}
              >
                <path d="M24 24 L24 5 A19 19 0 0 1 40.5 14 Z" fill="#e879f9" opacity="0.3" />
                <path d="M24 24 L24 5" stroke="#f0abfc" strokeWidth="1.8" strokeLinecap="round" />
              </g>

              <circle cx="34" cy="17" r="2" fill="#67e8f9" />
              <circle cx="14" cy="29" r="1.5" fill="#f0abfc" />
              <circle cx="24" cy="24" r="3" fill="#ffffff" />
              <circle cx="24" cy="24" r="5" stroke="#ffffff" opacity="0.5" />
            </svg>
          </button>
        )}
      </div>
      {/* Left: Track information */}
      {/* <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4"> */}
      <div className="hidden sm:flex min-w-0 flex-1 items-center gap-3 sm:gap-4">

        {artwork ? (
          <img
            src={artwork}
            alt={`${track?.title || 'Music'} cover`}
            className="h-11 w-11 shrink-0 rounded-lg object-cover shadow-lg sm:h-[52px] sm:w-[52px]"
          />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-fuchsia-500 text-xl sm:h-[52px] sm:w-[52px]">
            ♫
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-xs font-bold text-white sm:text-sm">
            {track?.title || 'No song selected'}
          </span>

          <span className="truncate text-[10px] text-gray-400 sm:text-xs">
            {artistName}
          </span>
        </div>
      </div>

      <button
        type="button"
        aria-label={isLiked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
        aria-pressed={isLiked}
        disabled={!track}
        onClick={onToggleLike}
        className={`hidden sm:flex flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${isLiked
          ? 'bg-red-500 text-white hover:bg-red-600'
          : 'bg-transparent text-gray-400 hover:bg-white/10 hover:text-red-400'
          }`}
      >
        <Heart
          size={18}
          fill={isLiked ? 'currentColor' : 'none'}
          className={isLiked ? 'text-white' : ''}
        />
      </button>

      {/* Center: Playback controls and progress */}
      {/* <div className="flex w-[45%] max-w-[530px] flex-col items-center gap-1.5 sm:w-[43%]"> */}
      <div className="hidden sm:flex w-[45%] max-w-[530px] flex-col items-center gap-1.5 sm:w-[43%]">

        <div className="flex items-center justify-center gap-1 sm:gap-5">

          <button
            type="button"
            className={`cursor-pointer ${controlClass} ${isShuffle ? 'text-purple-400' : ''}`}
            aria-label="Shuffle"
            aria-pressed={isShuffle}
            disabled={!track}
            onClick={async () => {
              const nextShuffle = !isShuffle;

              onToggleShuffle();

              if (isNativeAndroid()) {
                try {
                  await SonexaPlayer.setShuffleMode({
                    enabled: nextShuffle,
                  });
                } catch (error) {
                  console.error('[Sonexa Native] Shuffle update failed:', error);
                }
              }
            }}
          >
            <Shuffle size={17} />
          </button>

          <button
            type="button"
            className={controlClass}
            aria-label="Previous"
            disabled={!track}
            onClick={onPrevious}
          >
            <SkipBack size={18} />
          </button>

          <button
            type="button"
            className="flex cursor-pointer h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white shadow-[0_0_18px_rgba(168,85,247,0.5)] transition duration-200 hover:scale-110 hover:brightness-110 disabled:opacity-40 sm:h-[38px] sm:w-[38px]"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            disabled={!track}
            onClick={togglePlayback}
          >
            {isPlaying ? (
              <Pause size={19} fill="currentColor" />
            ) : (
              <Play size={19} fill="currentColor" />
            )}
          </button>

          <button
            type="button"
            className={controlClass}
            aria-label="Next"
            disabled={!track}
            onClick={onNext}
          >
            <SkipForward size={18} />
          </button>

          <button
            type="button"
            className={`${controlClass} ${isRepeat ? 'text-purple-400' : ''}`}
            aria-label="Toggle repeat"
            aria-pressed={isRepeat}
            disabled={!track}
            onClick={async () => {
              const nextRepeat = !isRepeat;

              onToggleRepeat();

              if (isNativeAndroid()) {
                try {
                  await SonexaPlayer.setRepeatMode({
                    enabled: nextRepeat,
                  });
                } catch (error) {
                  console.error('[Sonexa Native] Repeat update failed:', error);
                }
              }
            }}
          >
            <Repeat size={17} />
          </button>

        </div>

        {/* Progress bar */}
        <div className="flex w-full items-center gap-2">

          <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-gray-300">
            {formatTime(currentTime)}
          </span>

          <input
            type="range"
            aria-label="Track progress"
            min="0"
            max={duration || 1}
            value={Math.min(currentTime, duration || 1)}
            onChange={handleSeek}
            disabled={!track || !duration}
            className="h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-white/20 accent-fuchsia-500 disabled:cursor-not-allowed"
          />

          <span className="w-8 shrink-0 text-[10px] tabular-nums text-gray-300">
            {formatTime(duration || track?.duration || 0)}
          </span>

        </div>
      </div>

      {/* Right: Volume and fullscreen */}
      {/* <div className="flex flex-1 items-center justify-end gap-2 sm:gap-4"> */}
      <div className="hidden sm:flex flex-1 items-center justify-end gap-2 sm:gap-4">

        <div className="hidden items-center gap-2 sm:flex">
          <Volume2 size={17} className="shrink-0 text-gray-300" />

          <input
            type="range"
            aria-label="Volume"
            min="0"
            max="100"
            value={volume}
            onChange={handleVolume}
            className="h-1 w-16 cursor-pointer appearance-none rounded-full bg-white/20 accent-fuchsia-500 lg:w-24"
          />
        </div>

        <button
          type="button"
          aria-label="Expand player"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
          <Maximize2 size={17} />
        </button>

      </div>

      {/* Audio error */}
      {
        audioError && (
          <span
            role="status"
            className="absolute -top-7 left-3 rounded-md bg-red-950/90 px-2 py-1 text-[10px] text-red-300"
          >
            {audioError}
          </span>
        )
      }
      {/* Music Player inside open Sonic Radar */}
      {isMobileMenuOpen &&
        createPortal(
          <div className="fixed bottom-0 left-1/2 z-[10000] flex w-[150px] -translate-x-1/2 flex-col items-center gap-1 text-center min-[701px]:hidden">

            {artwork ? (
              <img
                src={artwork}
                alt="Album artwork"
                className="h-12 w-12 rounded-lg border border-purple-300/40 object-cover shadow-[0_0_15px_rgba(168,85,247,0.5)]"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-fuchsia-500 text-xl text-white">
                ♫
              </div>
            )}

            <div className="w-full min-w-0">
              <p className="truncate text-[10px] font-bold text-white">
                {track?.title?.split(' ')[0] || 'No song '}
              </p>
              <p className="truncate text-[9px] text-purple-200">
                {artistName?.split(' ')[0] || ''}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                aria-label="Previous"
                disabled={!track}
                onClick={onPrevious}
                className="text-purple-200 disabled:opacity-30"
              >
                <SkipBack size={22} />
              </button>

              <button
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                disabled={!track}
                onClick={togglePlayback}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white shadow-lg disabled:opacity-40"
              >
                {isPlaying ? (
                  <Pause size={20} fill="currentColor" />
                ) : (
                  <Play size={20} fill="currentColor" />
                )}
              </button>

              <button
                type="button"
                aria-label="Next"
                disabled={!track}
                onClick={onNext}
                className="text-purple-200 disabled:opacity-30"
              >
                <SkipForward size={22} />
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Screen Mobile Music Player */}
      {isMobilePlayerOpen &&
        createPortal(
          <div
            className="sonexa-backdrop-enter fixed inset-0 z-[20000] flex flex-col overflow-y-auto bg-[#090514]/95 text-white [perspective:1200px] sm:hidden"
            onClick={() => setIsMobilePlayerOpen(false)}
          >
            {/* Player content */}
            <div
              className="sonexa-player-enter mx-3 my-auto flex w-[calc(100%-24px)] max-h-[94dvh] flex-col justify-center overflow-y-auto rounded-[35px] border border-purple-400/30 bg-gradient-to-b from-[#29203e] via-[#171126] to-[#10091e] px-3 py-3 shadow-[0_0_35px_rgba(168,85,247,0.2)]"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Top Handle and Close Button */}
              <div
                className="relative flex  shrink-0 items-center justify-center px-5"
                onClick={(event) => event.stopPropagation()}
              >
                {/* Glowing Handle */}
                <div className="h-1.5 w-14 rounded-full bg-fuchsia-400 shadow-[0_0_8px_#d946ef,0_0_18px_#d946ef]" />
              </div>

              {/* Mobile Album Artwork Carousel */}
              <div
                className="relative h-[260px] w-full overflow-hidden"
                onTouchStart={handleCarouselTouchStart}
                onTouchEnd={handleCarouselTouchEnd}
              >
                {/* Previous artwork */}
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={!previousTrack}
                  aria-label="Play previous song"
                  className="absolute left-0 top-1/2 z-10 h-[140px] w-[140px] -translate-y-1/2 overflow-hidden rounded-2xl opacity-80 transition-all duration-300 border-1 border-fuchsia-400 shadow-[0_0_35px_rgba(217,70,239,0.5)]"
                >
                  {previousArtwork && (
                    <img
                      src={previousArtwork}
                      alt="Previous song"
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>

                {/* Next artwork */}
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!nextTrack}
                  aria-label="Play next song"
                  className="absolute right-0 top-1/2 z-10 h-[140px] w-[140px] -translate-y-1/2 overflow-hidden rounded-2xl opacity-80 transition-all duration-300 border-1 border-fuchsia-400 shadow-[0_0_35px_rgba(217,70,239,0.5)]"
                >
                  {nextArtwork && (
                    <img
                      src={nextArtwork}
                      alt="Next song"
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>

                {/* Center artwork */}
                <div className="absolute left-1/2 top-1/2 z-20 h-[180px] w-[180px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] border-2 border-fuchsia-400 shadow-[0_0_35px_rgba(217,70,239,0.5)]">
                  {artwork ? (
                    <img
                      src={artwork}
                      alt="Current album artwork"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-purple-700 to-fuchsia-500 text-7xl">
                      ♫
                    </div>
                  )}
                </div>
              </div>



              {/* Song information */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-2xl font-bold">
                    {track?.title || 'No song selected'}
                  </h2>
                  <p className="mt-1 truncate text-lg text-purple-300">
                    {artistName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onToggleLike}
                  disabled={!track}
                  aria-label={isLiked ? 'Unlike song' : 'Like song'}
                  className="shrink-0 text-pink-500 disabled:opacity-40"
                >
                  <Heart
                    size={26}
                    fill={isLiked ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              {/* Neon Waveform Progress */}
              <div className="mt-2">

                <div className="relative flex h-8 items-center gap-[2px] overflow-hidden">
                  {Array.from({ length: 65 }, (_, index) => {
                    const height =
                      5 + Math.abs(Math.sin(index * 0.75) * 20);

                    const progress =
                      duration > 0 ? (currentTime / duration) * 100 : 0;

                    const barProgress = (index / 65) * 100;

                    return (
                      <div
                        key={index}
                        className="flex-1 rounded-full transition-colors duration-200"
                        style={{
                          height: `${height}px`,
                          background:
                            barProgress <= progress
                              ? '#e879f9'
                              : 'rgba(192,132,252,0.35)',
                          boxShadow:
                            barProgress <= progress
                              ? '0 0 8px rgba(217,70,239,0.9)'
                              : 'none',
                        }}
                      />
                    );
                  })}

                  <input
                    type="range"
                    aria-label="Track progress"
                    min="0"
                    max={duration || 1}
                    value={Math.min(currentTime, duration || 1)}
                    onChange={handleSeek}
                    disabled={!track || !duration}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>

                {/* Track Time */}
                <div className="flex justify-between text-[11px] font-medium text-purple-200/80">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration || track?.duration || 0)}</span>
                </div>
              </div>

              {/* Neon Playback Control Panel */}
              <div className="mt-3 flex h-[46px] items-center justify-between rounded-2xl border border-purple-400/40 bg-gradient-to-r from-purple-950/80 via-fuchsia-950/70 to-purple-950/80 px-4 shadow-[0_0_25px_rgba(168,85,247,0.25),inset_0_0_20px_rgba(168,85,247,0.12)]">

                {/* Shuffle */}
                <button
                  type="button"
                  onClick={async () => {
                    const nextShuffle = !isShuffle;

                    onToggleShuffle();

                    if (isNativeAndroid()) {
                      try {
                        await SonexaPlayer.setShuffleMode({
                          enabled: nextShuffle,
                        });
                      } catch (error) {
                        console.error('[Sonexa Native] Shuffle update failed:', error);
                      }
                    }
                  }}
                  disabled={!track}
                  className={`transition-all duration-200 disabled:opacity-30 ${isShuffle
                    ? 'text-fuchsia-400 drop-shadow-[0_0_8px_#d946ef]'
                    : 'text-purple-300'
                    }`}
                >
                  <Shuffle size={18} />
                </button>

                {/* Previous */}
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={!track}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-purple-300/30 bg-white/10 text-purple-100 shadow-[0_0_12px_rgba(168,85,247,0.2)] transition hover:bg-purple-500/30 disabled:opacity-30"
                >
                  <SkipBack size={18} fill="currentColor" />
                </button>

                {/* Main Play/Pause */}
                <button
                  type="button"
                  onClick={togglePlayback}
                  disabled={!track}
                  className="relative flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-fuchsia-300 bg-gradient-to-br from-fuchsia-500 via-purple-600 to-purple-800 text-white shadow-[0_0_12px_#d946ef,0_0_30px_rgba(217,70,239,0.7)] transition duration-300 hover:scale-105 disabled:opacity-40"
                >
                  {isPlaying ? (
                    <Pause size={28} fill="currentColor" />
                  ) : (
                    <Play size={28} fill="currentColor" className="ml-1" />
                  )}
                </button>

                {/* Next */}
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!track}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-purple-300/30 bg-white/10 text-purple-100 shadow-[0_0_12px_rgba(168,85,247,0.2)] transition hover:bg-purple-500/30 disabled:opacity-30"
                >
                  <SkipForward size={18} fill="currentColor" />
                </button>

                {/* Repeat */}
                <button
                  type="button"
                  onClick={async () => {
                    const nextRepeat = !isRepeat;

                    onToggleRepeat();

                    if (isNativeAndroid()) {
                      try {
                        await SonexaPlayer.setRepeatMode({
                          enabled: nextRepeat,
                        });
                      } catch (error) {
                        console.error('[Sonexa Native] Repeat update failed:', error);
                      }
                    }
                  }}
                  disabled={!track}
                  className={`transition-all duration-200 disabled:opacity-30 ${isRepeat
                    ? 'text-fuchsia-400 drop-shadow-[0_0_8px_#d946ef]'
                    : 'text-purple-300'
                    }`}
                >
                  <Repeat size={18} />
                </button>
              </div>

              {/* Bottom section */}
              <div className="mt-5 flex justify-center">
                <div className="rounded-full border border-purple-300/30 bg-white/10 px-3 py-3 text-sm font-semibold tracking-wider text-purple-100">
                  ♫ &nbsp;NOW PLAYING
                </div>
              </div>

            </div>
          </div>,
          document.body
        )}
    </footer >

  );
}
