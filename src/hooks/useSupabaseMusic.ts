import { useCallback, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { supabase } from '../lib/supabase';
import type { SonexaTrack } from '../types/music';
import type { AdminSong } from '../components/AdminPanel';

const BUCKET = 'sonexa-music';

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;

  if (!ffmpegLoadPromise) {
    ffmpegLoadPromise = (async () => {
      const ffmpeg = new FFmpeg();

const baseURL =
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

console.log('[FFmpeg] Downloading core JavaScript...');

const coreURL = await toBlobURL(
  `${baseURL}/ffmpeg-core.js`,
  'text/javascript'
);

console.log('[FFmpeg] Core JavaScript downloaded');

console.log('[FFmpeg] Downloading WASM...');

const wasmURL = await toBlobURL(
  `${baseURL}/ffmpeg-core.wasm`,
  'application/wasm'
);

console.log('[FFmpeg] WASM downloaded');

console.log('[FFmpeg] Initializing...');

await ffmpeg.load({
  coreURL,
  wasmURL,
});

console.log('[FFmpeg] Initialization successful');

      ffmpegInstance = ffmpeg;
      return ffmpeg;
    })().catch((error) => {
      console.error('[FFmpeg] Initialization failed:', error);
      ffmpegLoadPromise = null;
      throw error;
    });
  }

  return ffmpegLoadPromise;
}

function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement('audio');
    const url = URL.createObjectURL(file);

    audio.preload = 'metadata';

    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      URL.revokeObjectURL(url);

      if (Number.isFinite(duration) && duration > 0) {
        resolve(duration);
      } else {
        reject(new Error('Unable to read audio duration.'));
      }
    };

    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to read audio metadata.'));
    };

    audio.src = url;
  });
}

async function compressAudioFile(
  file: File,
  onProgress: (progress: number) => void
): Promise<File> {

   console.log('[Compression] Loading FFmpeg...');
  const ffmpeg = await getFFmpeg();
  console.log('[Compression] FFmpeg loaded');

  console.log('[Compression] Reading audio duration...');
  const duration = await getAudioDuration(file);
  console.log('[Compression] Audio duration:', duration);

const logHandler = ({ message }: { message: string }) => {
  const match = message.match(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/);

  if (!match) return;

  const elapsed =
    Number(match[1]) * 3600 +
    Number(match[2]) * 60 +
    Number(match[3]);

  const percentage = Math.min(
    99,
    Math.max(0, Math.round((elapsed / duration) * 100))
  );

  onProgress(percentage);
};

ffmpeg.on('log', logHandler);

  const uniqueId =
  typeof crypto !== 'undefined' &&
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const inputExtension =
    file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
    'audio';

  const inputName = `input-${uniqueId}.${inputExtension}`;
  const outputName = `compressed-${uniqueId}.mp3`;

  try {
    await ffmpeg.writeFile(inputName, await fetchFile(file));
console.log('[Compression] Starting FFmpeg encoding...');
    await ffmpeg.exec([
      '-i', inputName,
      '-vn',
      '-codec:a', 'libmp3lame',
      '-b:a', '128k',
      '-ar', '44100',
      '-ac', '2',
      outputName,
    ]);
console.log('[Compression] FFmpeg encoding completed');
    const output = await ffmpeg.readFile(outputName);

    if (typeof output === 'string') {
      throw new Error('Audio compression produced invalid output.');
    }

    const outputBuffer = output.slice().buffer as ArrayBuffer;

const compressedBlob = new Blob(
  [outputBuffer],
  { type: 'audio/mpeg' }
);

    if (compressedBlob.size === 0) {
      throw new Error('Compressed audio file is empty.');
    }

    return new File(
      [compressedBlob],
      `${file.name.replace(/\.[^/.]+$/, '')}.mp3`,
      {
        type: 'audio/mpeg',
        lastModified: Date.now(),
      }
    );
 } finally {
  ffmpeg.off('log', logHandler);

  await Promise.allSettled([
    ffmpeg.deleteFile(inputName),
    ffmpeg.deleteFile(outputName),
  ]);
}
}

export function toSonexaTrack(song: AdminSong): SonexaTrack {
  return {
    id: `supabase-${song.id}`,
    title: song.title,
    artist: song.artist,
    user: {
      id: `supabase-artist-${song.id}`,
      name: song.artist,
      handle: song.artist,
    },
    artwork: song.artwork_url
      ? {
          '150x150': song.artwork_url,
          '480x480': song.artwork_url,
          '1000x1000': song.artwork_url,
        }
      : undefined,
    duration: song.duration || 0,
    genre: song.genre,
    audio_url: song.audio_url,
  } as SonexaTrack;
}

function getStoragePath(url: string | null): string | null {
  if (!url) return null;

  const marker = `/object/public/${BUCKET}/`;
  const index = url.indexOf(marker);

  if (index === -1) return null;

  try {
    return decodeURIComponent(url.slice(index + marker.length));
  } catch {
    return url.slice(index + marker.length);
  }
}

type UseSupabaseMusicProps = {
  isAdmin: boolean;
  selectedTrack: SonexaTrack | null;
  setSelectedTrack: Dispatch<SetStateAction<SonexaTrack | null>>;
  setAdminLoading: Dispatch<SetStateAction<boolean>>;
  setAdminMessage: Dispatch<SetStateAction<string>>;
  setAdminError: Dispatch<SetStateAction<string>>;
};

export function useSupabaseMusic({
  isAdmin,
  selectedTrack,
  setSelectedTrack,
  setAdminLoading,
  setAdminMessage,
  setAdminError,
}: UseSupabaseMusicProps) {
  const [supabaseSongs, setSupabaseSongs] = useState<AdminSong[]>([]);

  const [storageFileCount, setStorageFileCount] = useState(0);
  const [storageUsedBytes, setStorageUsedBytes] = useState(0);
  const [audioFileCount, setAudioFileCount] = useState(0);
  const [coverFileCount, setCoverFileCount] = useState(0);
  const [audioStorageBytes, setAudioStorageBytes] = useState(0);
  const [coverStorageBytes, setCoverStorageBytes] = useState(0);

  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songAlbum, setSongAlbum] = useState('');
  const [songGenre, setSongGenre] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const [libraryLoading, setLibraryLoading] = useState(false);
  const [compressionProgress, setCompressionProgress] =
  useState<number | null>(null);

  // Fetch published Supabase songs.
  const fetchSupabaseSongs = useCallback(async () => {
    setLibraryLoading(true);

    try {
      const { data, error } = await supabase
        .from('songs')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      setSupabaseSongs((data ?? []) as AdminSong[]);
    } catch (error) {
      console.error('Supabase music fetch error:', error);
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  // Calculate total files and storage used in Supabase.
  const fetchStorageUsage = useCallback(async () => {
    let audioCount = 0;
    let coverCount = 0;
    let audioBytes = 0;
    let coverBytes = 0;

    try {
      const scanFolder = async (
        folderPath: string,
        type: 'audio' | 'cover'
      ): Promise<void> => {
        let offset = 0;

        while (true) {
          const { data, error } = await supabase.storage
            .from(BUCKET)
            .list(folderPath, {
              limit: 1000,
              offset,
            });

          if (error) throw error;

          const entries = data ?? [];

          for (const entry of entries) {
            if (entry.id === null) {
              const nestedPath = `${folderPath}/${entry.name}`;
              await scanFolder(nestedPath, type);
            } else {
              const size = Number(entry.metadata?.size ?? 0);

              if (type === 'audio') {
                audioCount++;
                audioBytes += size;
              } else {
                coverCount++;
                coverBytes += size;
              }
            }
          }

          if (entries.length < 1000) break;
          offset += 1000;
        }
      };

      await scanFolder('audio', 'audio');
      await scanFolder('covers', 'cover');

      setAudioFileCount(audioCount);
      setCoverFileCount(coverCount);

      setAudioStorageBytes(audioBytes);
      setCoverStorageBytes(coverBytes);

      setStorageFileCount(audioCount + coverCount);
      setStorageUsedBytes(audioBytes + coverBytes);
    } catch (error) {
      console.error('Supabase storage calculation error:', error);
    }
  }, []);

  // Upload a file to Supabase Storage.
  const uploadStorageFile = async (
    file: File,
    folder: string
  ) => {
    const extension =
      file.name.split('.').pop()?.toLowerCase() || 'file';

    const uniqueId =
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const path = `${folder}/${uniqueId}.${extension}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || undefined,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(path);

    return {
      path,
      url: data.publicUrl,
    };
  };

  // Upload new music.
  const handleMusicUpload = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const form = event.currentTarget;

    setAdminError('');
    setAdminMessage('');

    if (!isAdmin) {
      setAdminError('Admin access required.');
      return;
    }

    if (
      !songTitle.trim() ||
      !songArtist.trim() ||
      !audioFile
    ) {
      setAdminError(
        'Please enter the song title, artist and audio file.'
      );
      return;
    }

    if (!audioFile.type.startsWith('audio/')) {
      setAdminError('Please select a valid audio file.');
      return;
    }

    if (
      coverFile &&
      !coverFile.type.startsWith('image/')
    ) {
      setAdminError('Please select a valid cover image.');
      return;
    }

    setAdminLoading(true);

    console.log('[Sonexa Upload] Upload started');
console.log('[Sonexa Upload] Audio file:', audioFile);
console.log('[Sonexa Upload] Audio size:', audioFile.size);
console.log('[Sonexa Upload] Audio type:', audioFile.type);

    const uploadedPaths: string[] = [];

    try {
  // Compress audio before uploading to Supabase.
  setCompressionProgress(0);
setAdminMessage('Compressing audio...');
console.log('[Sonexa Upload] Starting compression...');
const compressedAudio = await compressAudioFile(
  audioFile,
  setCompressionProgress
);
console.log('[Sonexa Upload] Compression completed:', compressedAudio);
console.log('[Sonexa Upload] Compressed size:', compressedAudio.size);

setCompressionProgress(100);

  if (compressedAudio.size > 50 * 1024 * 1024) {
    throw new Error(
      'Compressed audio still exceeds the 50 MB bucket limit.'
    );
  }

  setAdminMessage('Uploading compressed audio...');
  setCompressionProgress(null);
console.log('[Sonexa Upload] Starting Supabase audio upload...');
  const audio = await uploadStorageFile(
    compressedAudio,
    'audio'
  );
console.log('[Sonexa Upload] Supabase audio upload completed:', audio);
  uploadedPaths.push(audio.path);

      let artworkUrl: string | null = null;

      if (coverFile) {
        const cover = await uploadStorageFile(
          coverFile,
          'covers'
        );

        uploadedPaths.push(cover.path);
        artworkUrl = cover.url;
      }

      const { error } = await supabase
  .from('songs')
  .insert({
    title: songTitle.trim(),
    artist: songArtist.trim(),
    album: songAlbum.trim() || null,
    genre: songGenre.trim() || null,
    audio_url: audio.url,
    artwork_url: artworkUrl,
    duration: 0,
    audio_size_bytes: compressedAudio.size,
    is_published: true,
  });

      if (error) throw error;

      setSongTitle('');
      setSongArtist('');
      setSongAlbum('');
      setSongGenre('');
      setAudioFile(null);
      setCoverFile(null);

      form.reset();

      setAdminMessage('Music uploaded successfully!');

      await fetchSupabaseSongs();
      await fetchStorageUsage();
    } catch (error) {
  console.error('[Sonexa Upload] Upload failed:', error);

  if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from(BUCKET)
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error(
            'Storage cleanup error:',
            cleanupError.message
          );
        }
      }

      setAdminError(
        error instanceof Error
          ? error.message
          : 'Music upload failed.'
      );
    } finally {
      setCompressionProgress(null);
      setAdminLoading(false);
    }
  };

  // Delete uploaded song and its storage files.
  const handleDeleteSong = async (song: AdminSong) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      `Delete "${song.title}" from Sonexa?`
    );

    if (!confirmed) return;

    setAdminError('');
    setAdminMessage('');
    setAdminLoading(true);

    try {
      const { error } = await supabase
        .from('songs')
        .delete()
        .eq('id', song.id);

      if (error) throw error;

      const paths = [
        getStoragePath(song.audio_url),
        getStoragePath(song.artwork_url),
      ].filter((path): path is string => Boolean(path));

      if (paths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from(BUCKET)
          .remove(paths);

        if (storageError) {
          console.error(
            'Storage deletion error:',
            storageError.message
          );
        }
      }

      setAdminMessage('Song deleted successfully.');

      if (selectedTrack?.id === `supabase-${song.id}`) {
        setSelectedTrack(null);
      }

      await fetchSupabaseSongs();
      await fetchStorageUsage();
    } catch (error) {
      setAdminError(
        error instanceof Error
          ? error.message
          : 'Unable to delete song.'
      );
    } finally {
      setAdminLoading(false);
    }
  };

  return {
    compressionProgress,
    supabaseSongs,
    libraryLoading,

    storageFileCount,
    storageUsedBytes,
    audioFileCount,
    coverFileCount,
    audioStorageBytes,
    coverStorageBytes,

    songTitle,
    setSongTitle,
    songArtist,
    setSongArtist,
    songAlbum,
    setSongAlbum,
    songGenre,
    setSongGenre,
    audioFile,
    setAudioFile,
    coverFile,
    setCoverFile,

    fetchSupabaseSongs,
    fetchStorageUsage,
    handleMusicUpload,
    handleDeleteSong,
  };
}
