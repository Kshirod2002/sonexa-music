
import { useState, useEffect, useCallback } from 'react';
import type { AudiusTrack } from '../services/audius';

import {
  getLikedSongs,
  addLikedSong,
  removeLikedSong,
} from '../utils/likedSongsStorage';

export const useLikedSongs = () => {
  const [likedTracks, setLikedTracks] = useState<AudiusTrack[]>([]);

  // Load liked songs when the website opens
  useEffect(() => {
    setLikedTracks(getLikedSongs());
  }, []);

  // Like or unlike a song
  const toggleLike = useCallback((track: AudiusTrack) => {
    setLikedTracks((previous) => {
      const alreadyLiked = previous.some(
        (song) => song.id === track.id
      );

      return alreadyLiked
        ? removeLikedSong(track.id)
        : addLikedSong(track);
    });
  }, []);

  // Check whether a song is liked
  const isLiked = useCallback(
    (trackId: string) =>
      likedTracks.some((song) => song.id === trackId),
    [likedTracks]
  );

  return {
    likedTracks,
    toggleLike,
    isLiked,
  };
};
