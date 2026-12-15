import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';

import type { AudiusTrack } from '../services/audius';
import type { SonexaTrack } from '../types/music';

interface UseMusicPlaybackProps {
  allTracks: AudiusTrack[];
  playbackQueue: AudiusTrack[] | null;
  selectedTrack: SonexaTrack | null;
  isRepeat: boolean;
  isShuffle: boolean;
  playHistory: string[];
  historyIndex: number;
  setSelectedTrack: Dispatch<SetStateAction<SonexaTrack | null>>;
  setPlaybackQueue: Dispatch<SetStateAction<AudiusTrack[] | null>>;
  setPlaybackCommand: Dispatch<SetStateAction<number>>;
  setPlayHistory: Dispatch<SetStateAction<string[]>>;
  setHistoryIndex: Dispatch<SetStateAction<number>>;
}

export function useMusicPlayback({
  allTracks,
  playbackQueue,
  selectedTrack,
  isRepeat,
  isShuffle,
  playHistory,
  historyIndex,
  setSelectedTrack,
  setPlaybackQueue,
  setPlaybackCommand,
  setPlayHistory,
  setHistoryIndex,
}: UseMusicPlaybackProps) {
  const playTrack = useCallback(
    (track: AudiusTrack, queue?: AudiusTrack[]) => {
      if (selectedTrack?.id === track.id) {
        setPlaybackCommand((previous) => previous + 1);
        return;
      }

      const compatibleTrack = track as SonexaTrack;

      setSelectedTrack(compatibleTrack);
      setPlaybackQueue(queue?.length ? queue : null);

      setPlayHistory((previous) => {
        const updated = previous.slice(0, historyIndex + 1);

        if (updated[updated.length - 1] !== track.id) {
          updated.push(track.id);
        }

        return updated;
      });

      setHistoryIndex(() => {
        const currentHistory = playHistory.slice(0, historyIndex + 1);

        if (currentHistory[currentHistory.length - 1] === track.id) {
          return historyIndex;
        }

        return currentHistory.length;
      });
    },
    [
      historyIndex,
      playHistory,
      selectedTrack?.id,
      setPlaybackCommand,
      setPlaybackQueue,
      setPlayHistory,
      setHistoryIndex,
      setSelectedTrack,
    ]
  );

  const handleNextTrack = (automatic = false) => {
    const queue = playbackQueue?.length ? playbackQueue : allTracks;

    if (!queue.length) return;

    const currentIndex = queue.findIndex(
      (item) => item.id === selectedTrack?.id
    );

    if (
      automatic &&
      !isRepeat &&
      !isShuffle &&
      currentIndex >= queue.length - 1
    ) {
      return;
    }

    let nextTrack: AudiusTrack | undefined;

    if (isShuffle) {
      const availableTracks = queue.filter(
        (item) => item.id !== selectedTrack?.id
      );

      if (availableTracks.length > 0) {
        nextTrack =
          availableTracks[
            Math.floor(Math.random() * availableTracks.length)
          ];
      }
    } else {
      const nextIndex =
        currentIndex === -1 ? 0 : (currentIndex + 1) % queue.length;

      nextTrack = queue[nextIndex];
    }

    if (nextTrack) {
      playTrack(
        nextTrack,
        playbackQueue?.length ? playbackQueue : undefined
      );
    }
  };

  const handleTrackEnded = () => {
    if (isRepeat && selectedTrack) {
      setSelectedTrack({ ...selectedTrack });
      return;
    }

    handleNextTrack(true);
  };

  const handlePreviousTrack = () => {
    const queue = playbackQueue?.length ? playbackQueue : allTracks;

    if (!queue.length) return;

    if (!playbackQueue?.length && historyIndex > 0) {
      const previousTrackId = playHistory[historyIndex - 1];

      const previousTrack = allTracks.find(
        (track) => track.id === previousTrackId
      );

      if (previousTrack) {
        setHistoryIndex((previous) => previous - 1);
        setSelectedTrack(previousTrack as SonexaTrack);
        return;
      }
    }

    const currentIndex = queue.findIndex(
      (track) => track.id === selectedTrack?.id
    );

    const previousIndex =
      currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;

    const previousTrack = queue[previousIndex];

    if (previousTrack) {
      playTrack(
        previousTrack,
        playbackQueue?.length ? playbackQueue : undefined
      );
    }
  };

  return {
    playTrack,
    handleNextTrack,
    handleTrackEnded,
    handlePreviousTrack,
  };
}
