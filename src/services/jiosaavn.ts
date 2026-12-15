import type { AudiusTrack } from './audius';

const JIOSAAVN_BASE_URL =
  'https://jiosaavn-api.jhimank49.workers.dev/api';

export type JioSaavnTrack = AudiusTrack & {
  audio_url: string;
  artist: string;
  year?: number;
  copyright?: string;
  releaseDate?: string | null;
};

export type JioSaavnArtist = {
  id: string;
  name: string;
  image?: JioSaavnImage[];
  role?: string;
  type?: string;
  url?: string;
  followerCount?: number;
  fanCount?: number;
};

type JioSaavnArtistSearchResponse = {
  success: boolean;
  data?: {
    results?: JioSaavnArtist[];
  };
};

type JioSaavnArtistSongsResponse = {
  success: boolean;
  data?: {
    songs?: JioSaavnSong[];
    total?: number;
  };
};

type JioSaavnImage = {
  quality: string;
  url: string;
};

type JioSaavnSong = {
  id: string;
  name: string;
  duration?: number;
  copyright?: string;
  language?: string;
  year?: number | string;
  releaseDate?: string | null;
  image?: JioSaavnImage[];
  artists?: {
    primary?: Array<{
      id?: string;
      name: string;
    }>;
  };
  downloadUrl?: Array<{
    quality: string;
    url: string;
  }>;
};

type SearchResponse = {
  success: boolean;
  data?: {
    results?: JioSaavnSong[];
  };
};

function getImageUrl(
  item: { image?: JioSaavnImage[] }
): string {
  const images = item.image ?? [];

  return (
    images.find((item) => item.quality === '500x500')?.url ||
    images.find((item) => item.quality === '150x150')?.url ||
    images[images.length - 1]?.url ||
    ''
  );
}

function getAudioUrl(song: JioSaavnSong): string {
  const urls = song.downloadUrl ?? [];

  return (
    urls.find((item) => item.quality === '320kbps')?.url ||
    urls.find((item) => item.quality === '160kbps')?.url ||
    urls.find((item) => item.quality === '96kbps')?.url ||
    ''
  );
}
function getReleaseYear(song: JioSaavnSong): number | undefined {
  const yearValue = song.year || song.releaseDate;

  if (!yearValue) return undefined;

  const match = String(yearValue).match(/\b(20\d{2})\b/);

  return match ? Number(match[1]) : undefined;
}

export async function searchJioSaavnArtists(
  query: string,
  limit = 20,
  page = 0
): Promise<JioSaavnArtist[]> {
  if (!query.trim()) return [];

  const url = new URL(`${JIOSAAVN_BASE_URL}/search/artists`);

  url.searchParams.set('query', query.trim());
  url.searchParams.set('page', String(page));
  url.searchParams.set('limit', String(limit));

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`JioSaavn Artist API Error: ${response.status}`);
  }

  const result: JioSaavnArtistSearchResponse = await response.json();

  if (!result.success || !result.data?.results) {
    throw new Error('Unable to fetch JioSaavn artists.');
  }

  return result.data.results;
}


export async function getJioSaavnArtistSongs(
  artistId: string,
  limit = 10,
  page = 0
): Promise<{
  songs: JioSaavnTrack[];
  total: number;
  hasMore: boolean;
}> {
  if (!artistId) {
    return {
      songs: [],
      total: 0,
      hasMore: false,
    };
  }

  const url = new URL(
    `${JIOSAAVN_BASE_URL}/artists/${encodeURIComponent(artistId)}/songs`
  );

  url.searchParams.set('page', String(page));
  url.searchParams.set('limit', String(limit));

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`JioSaavn Artist Songs API Error: ${response.status}`);
  }

  const result: JioSaavnArtistSongsResponse = await response.json();

  if (!result.success || !result.data?.songs) {
    throw new Error('Unable to fetch artist songs.');
  }

  const rawSongs = result.data.songs;

  const songs = rawSongs
    .map((song): JioSaavnTrack | null => {
      const artist =
        song.artists?.primary?.map((item) => item.name).join(', ') ||
        'Unknown Artist';

      const audioUrl = getAudioUrl(song);
      const imageUrl = getImageUrl(song);

      if (!song.id || !song.name || !audioUrl) return null;

      return {
        id: `jiosaavn-${song.id}`,
        title: song.name,
        artist,
        year: getReleaseYear(song),
        copyright: song.copyright,
        releaseDate: song.releaseDate,
        user: {
          id: `jiosaavn-artist-${artistId}`,
          name: artist,
        },
        artwork: imageUrl
          ? {
              '150x150': imageUrl,
              '480x480': imageUrl,
              '1000x1000': imageUrl,
            }
          : undefined,
        duration: song.duration || 0,
        genre: song.language || null,
        audio_url: audioUrl,
      };
    })
    .filter((song): song is JioSaavnTrack => song !== null);

  return {
    songs,
    total: result.data.total ?? 0,
    hasMore:
  rawSongs.length === limit &&
  (
    result.data.total == null ||
    (page + 1) * limit < result.data.total
  ),
  };
}

export async function searchJioSaavnSongs(
  query: string,
  limit = 20,
  page = 0
): Promise<JioSaavnTrack[]> {
  if (!query.trim()) return [];

  const url = new URL(`${JIOSAAVN_BASE_URL}/search/songs`);

  url.searchParams.set('query', query.trim());
  url.searchParams.set('page', String(page));
  url.searchParams.set('limit', String(limit));

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`JioSaavn API Error: ${response.status}`);
  }

  const result: SearchResponse = await response.json();
  if (!result.success || !result.data?.results) {
    throw new Error('Unable to fetch JioSaavn songs.');
  }

  return result.data.results
    .map((song): JioSaavnTrack | null => {
      const artist =
        song.artists?.primary
          ?.map((item) => item.name)
          .join(', ') || 'Unknown Artist';

      const audioUrl = getAudioUrl(song);
      const imageUrl = getImageUrl(song);

      if (!song.id || !song.name || !audioUrl) {
        return null;
      }

      return {
        id: `jiosaavn-${song.id}`,
        title: song.name,
        artist,
        year: getReleaseYear(song),
        copyright: song.copyright,
        releaseDate: song.releaseDate,
        user: {
          id: `jiosaavn-artist-${song.id}`,
          name: artist,
        },
        artwork: imageUrl
          ? {
              '150x150': imageUrl,
              '480x480': imageUrl,
              '1000x1000': imageUrl,
            }
          : undefined,
        duration: song.duration || 0,
        genre: song.language || null,
        audio_url: audioUrl,
      };
    })
    .filter((song): song is JioSaavnTrack => song !== null);
}
