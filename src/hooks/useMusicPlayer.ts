
import { useState } from 'react';
import type { AudiusTrack } from '../services/audius';
import type { SonexaTrack } from '../types/music';

export type PlaybackAction = {
  id: number;
  action: 'play' | 'pause' | 'stop';
};

export function useMusicPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackCommand, setPlaybackCommand] = useState(0);
  const [playbackAction, setPlaybackAction] =
    useState<PlaybackAction | null>(null);

  const [selectedTrack, setSelectedTrack] = useState<SonexaTrack | null>(null);
  const [playbackQueue, setPlaybackQueue] = useState<AudiusTrack[] | null>(null);

  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [isMobilePlayerOpen, setIsMobilePlayerOpen] = useState(false);

  const [playHistory, setPlayHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  return {
    isPlaying,
    setIsPlaying,
    playbackCommand,
    setPlaybackCommand,
    playbackAction,
    setPlaybackAction,
    selectedTrack,
    setSelectedTrack,
    playbackQueue,
    setPlaybackQueue,
    isShuffle,
    setIsShuffle,
    isRepeat,
    setIsRepeat,
    isMobilePlayerOpen,
    setIsMobilePlayerOpen,
    playHistory,
    setPlayHistory,
    historyIndex,
    setHistoryIndex,
  };
}
