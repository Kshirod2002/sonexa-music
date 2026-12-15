
import type { AudiusTrack } from '../services/audius';

const STORAGE_KEY = 'sonexa_liked_songs';

export const getLikedSongs = (): AudiusTrack[] => {
  try {
    const storedSongs = localStorage.getItem(STORAGE_KEY);

    return storedSongs ? JSON.parse(storedSongs) : [];
  } catch (error) {
    console.error('Error reading liked songs:', error);
    return [];
  }
};

export const saveLikedSongs = (songs: AudiusTrack[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
  } catch (error) {
    console.error('Error saving liked songs:', error);
  }
};

export const addLikedSong = (track: AudiusTrack): AudiusTrack[] => {
  const songs = getLikedSongs();

  const alreadyLiked = songs.some(
    (song) => song.id === track.id
  );

  if (alreadyLiked) return songs;

  const updatedSongs = [...songs, track];

  saveLikedSongs(updatedSongs);

  return updatedSongs;
};

export const removeLikedSong = (trackId: string): AudiusTrack[] => {
  const updatedSongs = getLikedSongs().filter(
    (song) => song.id !== trackId
  );

  saveLikedSongs(updatedSongs);

  return updatedSongs;
};
