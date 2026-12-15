
const AUDIUS_BASE_URL = 'https://api.audius.co/v1';

// ---------------------------------------------
// Audius Types
// ---------------------------------------------

export interface AudiusUser {
  id: string;
  name: string;
  handle?: string;
}

export interface AudiusArtwork {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
}

export interface AudiusTrack {
  id: string;
  title: string;
  user?: AudiusUser;
  artwork?: AudiusArtwork | string | null;
  duration?: number;
  genre?: string | null;
}

export interface AudiusPlaylist {
  id: string;
  playlist_name: string;
  description?: string | null;
  artwork?: AudiusArtwork | string | null;
  user?: AudiusUser;
  track_count?: number;
  total_play_count?: number;
  is_album?: boolean;
}

export interface AudiusPlaylistResponse {
  data: AudiusPlaylist[];
}

interface AudiusResponse<T> {
  data: T;
}

// ---------------------------------------------
// Common API Request
// ---------------------------------------------

async function audiusRequest<T>(
  endpoint: string,
  params: Record<string, string | number> = {}
): Promise<T> {
  const url = new URL(`${AUDIUS_BASE_URL}${endpoint}`);

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(
      `Audius API Error: ${response.status} ${response.statusText}`
    );
  }

  const result: AudiusResponse<T> = await response.json();
  return result.data;
}

// ---------------------------------------------
// Playlist APIs
// ---------------------------------------------

export async function getTrendingPlaylists(
  limit = 10,
  offset = 0
): Promise<AudiusPlaylist[]> {
  return audiusRequest<AudiusPlaylist[]>('/playlists/trending', {
    limit: Math.min(Math.max(limit, 1), 100),
    offset,
  });
}

export async function getNewReleasePlaylists(
  limit = 10,
  offset = 0
): Promise<AudiusPlaylist[]> {
  return audiusRequest<AudiusPlaylist[]>('/playlists/new-releases', {
    limit: Math.min(Math.max(limit, 1), 100),
    offset,
  });
}

export async function searchPlaylists(
  query: string,
  limit = 20
): Promise<AudiusPlaylist[]> {
  if (!query.trim()) return [];

  return audiusRequest<AudiusPlaylist[]>('/playlists/search', {
    query: query.trim(),
    limit: Math.min(Math.max(limit, 1), 100),
  });
}

export async function getPlaylistById(
  playlistId: string
): Promise<AudiusPlaylist> {
  return audiusRequest<AudiusPlaylist>(
    `/playlists/${encodeURIComponent(playlistId)}`
  );
}

export async function getPlaylistTracks(
  playlistId: string,
  limit = 100,
  offset = 0
): Promise<AudiusTrack[]> {
  return audiusRequest<AudiusTrack[]>(
    `/playlists/${encodeURIComponent(playlistId)}/tracks`,
    {
      limit: Math.min(Math.max(limit, 1), 100),
      offset,
    }
  );
}

export async function getPlaylists(
  limit = 20,
  offset = 0
): Promise<AudiusPlaylist[]> {
  return audiusRequest<AudiusPlaylist[]>('/playlists', {
    limit: Math.min(Math.max(limit, 1), 100),
    offset,
  });
}

export function getPlaylistArtworkUrl(
  artwork?: AudiusArtwork | string | null
): string {
  return getArtworkUrl(artwork);
}

// ---------------------------------------------
// Track Search
// ---------------------------------------------


export async function searchTracks(
  query: string,
  limit = 10,
  offset = 0
): Promise<AudiusTrack[]> {
  if (!query.trim()) return [];

  return audiusRequest<AudiusTrack[]>('/tracks/search', {
    query: query.trim(),
    limit: Math.min(Math.max(limit, 1), 100),
    offset: Math.max(0, offset),
  });
}


// ---------------------------------------------
// Artist Search
// ---------------------------------------------

export async function searchUsers(
  query: string,
  limit = 10
): Promise<AudiusUser[]> {
  if (!query.trim()) return [];

  return audiusRequest<AudiusUser[]>('/users/search', {
    query: query.trim(),
    limit: Math.min(Math.max(limit, 1), 100),
  });
}

// ---------------------------------------------
// Get Tracks by Artist
// ---------------------------------------------

export async function getUserTracks(
  userId: string,
  limit = 100,
  offset = 0
): Promise<AudiusTrack[]> {
  if (!userId) return [];

  return audiusRequest<AudiusTrack[]>(
    `/users/${encodeURIComponent(userId)}/tracks`,
    {
      limit: Math.min(Math.max(limit, 1), 100),
      offset: Math.max(0, offset),
    }
  );
}


// ---------------------------------------------
// Trending Songs by Language
// ---------------------------------------------

export type TrendingLanguage =
  | 'English'
  | 'Hindi'
  | 'Tamil'
  | 'Telugu'
  | 'Malayalam'
  | 'Kannada'
  | 'Punjabi'
  | 'Odia'
  | 'Sambalpuri';

const LANGUAGE_SEARCH_TERMS: Record<TrendingLanguage, string[]> = {
  English: [
    'English songs',
    'English pop music',
    'English hits',
  ],
  Hindi: [
    'Hindi songs',
    'Bollywood songs',
    'Hindi hits',
  ],
  Tamil: [
    'Tamil songs',
    'Tamil music',
    'Tamil hits',
  ],
  Telugu: [
    'Telugu songs',
    'Telugu music',
    'Telugu hits',
  ],
  Malayalam: [
    'Malayalam songs',
    'Malayalam music',
    'Malayalam hits',
  ],
  Kannada: [
    'Kannada songs',
    'Kannada music',
    'Kannada hits',
  ],
  Punjabi: [
    'Punjabi songs',
    'Punjabi music',
    'Punjabi hits',
  ],
  Odia: [
    'Odia songs',
    'Odia music',
    'Ollywood songs',
  ],
  Sambalpuri: [
    'Sambalpuri songs',
    'Sambalpuri music',
    'Sambalpuri hits',
  ],
};

export function getTracksByLanguage(
  language: TrendingLanguage,
  limit = 100
): Promise<AudiusTrack[]> {
  return searchRegionalTracks(
    LANGUAGE_SEARCH_TERMS[language],
    limit
  );
}

// ---------------------------------------------
// Trending Tracks
// ---------------------------------------------


export async function getTrendingTracks(
  limit = 10,
  offset = 0
): Promise<AudiusTrack[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  return audiusRequest<AudiusTrack[]>('/tracks/trending', {
    limit: safeLimit,
    offset: Math.max(0, offset),
  });
}


// ---------------------------------------------
// Improved Regional Search
// ---------------------------------------------

async function searchRegionalTracks(
  searchTerms: string[],
  limit = 10,
  offset = 0
): Promise<AudiusTrack[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const uniqueTracks = new Map<string, AudiusTrack>();
  const failedQueries: string[] = [];

  // Search in small batches to reduce API requests.
  const batchSize = 2;

  for (let i = 0; i < searchTerms.length; i += batchSize) {
    const batch = searchTerms.slice(i, i + batchSize);

    const results = await Promise.allSettled(
      batch.map((query) => searchTracks(query, safeLimit, offset))
    );

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        result.value.forEach((track) => {
          if (track?.id) {
            uniqueTracks.set(track.id, track);
          }
        });
      } else {
        failedQueries.push(batch[index]);

        console.warn(
          `Audius regional search failed for "${batch[index]}":`,
          result.reason
        );
      }
    });

    // Stop once enough unique songs are available.
    if (uniqueTracks.size >= safeLimit) {
      break;
    }
  }

  const tracks = Array.from(uniqueTracks.values()).slice(0, safeLimit);

  // Only throw when every search request failed.
  if (tracks.length === 0 && failedQueries.length === searchTerms.length) {
    throw new Error(
      `All Audius searches failed: ${failedQueries.join(', ')}`
    );
  }

  return tracks;
}

// ---------------------------------------------
// Bollywood / Hindi Music
// ---------------------------------------------


export function getBollywoodTracks(limit = 10, offset = 0) {
  return searchRegionalTracks(
    [
      'Bollywood',
      'Hindi songs',
      'Hindi film music',
      'Bollywood hits',
      'Indian Hindi music',
    ],
    limit,
    offset
  );
}


// ---------------------------------------------
// South Indian Music
// ---------------------------------------------


export function getSouthIndianTracks(limit = 10, offset = 0) {
  return searchRegionalTracks(
    [
      'Tamil songs',
      'Telugu songs',
      'Malayalam songs',
      'Kannada songs',
      'South Indian music',
      'Tamil Telugu hits',
    ],
    limit,
    offset
  );
}


// ---------------------------------------------
// Punjabi Music
// ---------------------------------------------


export function getPunjabiTracks(limit = 10, offset = 0) {
  return searchRegionalTracks(
    [
      'Punjabi',
      'Punjabi music',
      'Punjabi songs',
      'Punjabi hits',
      'Punjabi pop',
      'Bhangra',
      'ਪੰਜਾਬੀ ਗਾਣੇ',
    ],
    limit,
    offset
  );
}


// ---------------------------------------------
// Ollywood / Odia Music
// ---------------------------------------------


export function getOllywoodTracks(limit = 10, offset = 0) {
  return searchRegionalTracks(
    [
      'Odia',
      'Odia songs',
      'Odia music',
      'Ollywood',
      'Odia film songs',
      'Odia album songs',
      'ଓଡ଼ିଆ ଗୀତ',
    ],
    limit,
    offset
  );
}


// ---------------------------------------------
// Sambalpuri Music
// ---------------------------------------------


export function getSambalpuriTracks(limit = 10, offset = 0) {
  return searchRegionalTracks(
    [
      'Sambalpuri',
      'Sambalpuri songs',
      'Sambalpuri music',
      'Sambalpuri album',
      'Western Odisha music',
      'Sambalpuri DJ songs',
    ],
    limit,
    offset
  );
}


// ---------------------------------------------
// Bhajan / Devotional Music
// ---------------------------------------------

export async function getBhajanTracks(
  limit = 10,
  offset = 0
): Promise<AudiusTrack[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(0, offset);

  // Fetch enough tracks to build the requested page.
  const requiredCount = Math.min(safeOffset + safeLimit, 100);

  const allTracks = await searchRegionalTracks(
    [
      'Hindi bhajan',
      'Odia bhajan',
      'Krishna bhajan',
      'Jagannath bhajan',
      'Shiva devotional',
      'Hindu devotional music',
      'Indian devotional songs',
    ],
    requiredCount,
    0
  );

  // Return only the requested page.
  return allTracks.slice(
    safeOffset,
    safeOffset + safeLimit
  );
}

export type KPopLanguage =
  | 'Korean'
  | 'Japanese'
  | 'Chinese'
  | 'Mandarin'
  | 'Cantonese'
  | 'Indonesian'
  | 'Thai'
  | 'Vietnamese'
  | 'Filipino'
  | 'Malay';

const KPOP_LANGUAGE_SEARCH_TERMS: Record<KPopLanguage, string[]> = {
  Korean: ['K-pop', 'Korean songs', 'Korean music'],
  Japanese: ['J-pop', 'Japanese songs', 'Japanese music'],
  Chinese: ['Chinese songs', 'Chinese music'],
  Mandarin: ['Mandarin songs', 'Mandarin music'],
  Cantonese: ['Cantonese songs', 'Cantonese music'],
  Indonesian: ['Indonesian songs', 'Indonesian music'],
  Thai: ['Thai songs', 'Thai music'],
  Vietnamese: ['Vietnamese songs', 'Vietnamese music'],
  Filipino: ['Filipino songs', 'OPM music'],
  Malay: ['Malay songs', 'Malay music'],
};


export async function getTracksByKPopLanguage(
  language: KPopLanguage,
  limit = 10,
  offset = 0
): Promise<AudiusTrack[]> {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(0, offset);

  // Fetch enough unique tracks from the beginning to build
  // a consistent page across all search terms.
  const requiredCount = Math.min(safeOffset + safeLimit, 100);

  const allTracks = await searchRegionalTracks(
    KPOP_LANGUAGE_SEARCH_TERMS[language],
    requiredCount,
    0
  );

  // Apply pagination after merging and removing duplicates.
  return allTracks.slice(
    safeOffset,
    safeOffset + safeLimit
  );
}

// ---------------------------------------------
// Audius Streaming URL
// ---------------------------------------------

export function getTrackStreamUrl(trackId: string): string {
  return `${AUDIUS_BASE_URL}/tracks/${encodeURIComponent(trackId)}/stream`;
}

// ---------------------------------------------
// Artwork URL
// ---------------------------------------------


const IMAGE_PROXY_URL =
  'https://sonexa-image-proxy.swainkunal164.workers.dev/';

export function getArtworkUrl(
  artwork?: AudiusArtwork | string | null
): string {
  if (!artwork) return '';

  const imageUrl =
    typeof artwork === 'string'
      ? artwork
      : artwork['480x480'] ||
        artwork['150x150'] ||
        artwork['1000x1000'] ||
        '';

  if (!imageUrl) return '';

  try {
    const image = new URL(imageUrl);

   

const isSupportedHost =
  image.hostname === 'c.saavncdn.com' ||
  image.hostname === 'audius.co' ||
  image.hostname.endsWith('.audius.co') ||
  image.hostname === 'figment.io' ||
  image.hostname.endsWith('.figment.io') ||
  image.hostname === 'open-audio-validator.com' ||
  image.hostname.endsWith('.open-audio-validator.com') ||
  image.hostname === 'monophonic.digital' ||
  image.hostname.endsWith('.monophonic.digital') ||
  /^audius-creator-\d+\.theblueprint\.xyz$/.test(image.hostname) ||
  /^audius-discovery-\d+\.altego\.net$/.test(image.hostname) ||
  image.hostname === 'validator.stuffisup.com' ||
  /^audius-\d{2}\.staked\.cloud$/.test(image.hostname) ||
  image.hostname === 'audius.rickyrombo.com';

    if (image.protocol !== 'https:' || !isSupportedHost) {
      return imageUrl;
    }

    return `${IMAGE_PROXY_URL}?url=${encodeURIComponent(imageUrl)}`;
  } catch {
    return imageUrl;
  }
}
