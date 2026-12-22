import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  SquareArrowLeft,
  Mic2,
  Music2,
  Play,
  Pause,
  Search,
  Loader2,
} from 'lucide-react';

import type { AudiusTrack } from '../services/audius';
import {
  getArtworkUrl,
} from '../services/audius';

import {
  searchJioSaavnArtists,
  getJioSaavnArtistSongs,
  type JioSaavnArtist,
} from '../services/jiosaavn';

type ArtistsContentProps = {
  tracks: AudiusTrack[];
  onPlayTrack: (
    track: AudiusTrack,
    queue?: AudiusTrack[]
  ) => void;
  activeTrackId: string | null;
  isPlaying: boolean;
  onBackHome: () => void;
  onRegisterAndroidBackHandler?: (
    handler: (() => boolean) | null
  ) => void;
};

type ExtendedTrack = AudiusTrack & {
  artist?: string;
};

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '--:--';
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

function normalizeArtistName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function filterRelevantArtists(
  results: JioSaavnArtist[],
  query: string
): JioSaavnArtist[] {
  const normalizedQuery = normalizeArtistName(query);

  if (!normalizedQuery) return [];

  const relevant = results.filter((artist) => {
    const name = normalizeArtistName(artist.name);

    return (
      name === normalizedQuery ||
      name.startsWith(normalizedQuery) ||
      normalizedQuery.split(' ').every((word) =>
        name.split(' ').includes(word)
      )
    );
  });

  return Array.from(
    new Map(
      relevant.map((artist) => [artist.id, artist])
    ).values()
  ).sort((a, b) => {
    const aExact =
      normalizeArtistName(a.name) === normalizedQuery;

    const bExact =
      normalizeArtistName(b.name) === normalizedQuery;

    if (aExact !== bExact) {
      return aExact ? -1 : 1;
    }

    return a.name.localeCompare(b.name);
  });
}

const featuredSingerNames = [
  // Top singers from all categories (initial All section)
  'Arijit Singh',
  'Pawan Singh',
  'Humane Sagar',
  'Diljit Dosanjh',
  'Mantu Chhuria',
  'Shreya Ghoshal',
  'Khesari Lal Yadav',
  'Nil Sagar',
  'Anirudh Ravichander',
  'Swayam Padhi',
  'Karan Aujla',
  'Shilpi Raj',

  // More Bollywood
  'Armaan Malik',
  'Neha Kakkar',
  'A. R. Rahman',
  'Lata Mangeshkar',
  'Udit Narayan',
  'Sonu Nigam',
  'Sunidhi Chauhan',
  'Kumar Sanu',
  'Alka Yagnik',
  'Mohit Chauhan',
  'Atif Aslam',
  'Jubin Nautiyal',
  'Vishal Mishra',
  'Darshan Raval',
  'Shankar Mahadevan',
  'Shaan',
  'KK',
  'Palak Muchhal',

  // More Punjabi
  'Guru Randhawa',
  'Badshah',
  'AP Dhillon',
  'Sidhu Moose Wala',
  'B Praak',
  'Jass Manak',
  'Gurdas Maan',
  'Ammy Virk',

  // More South Indian
  'Sid Sriram',
  'S. P. Balasubrahmanyam',
  'K. S. Chithra',
  'Vijay Yesudas',
  'Chinmayi',

  // More Odia
  'Kuldeep Pattanaik',
  'Satyajeet Pradhan',
  'Rituraj Mohanty',
  'Abinash Dash',
  'Somesh Satpathy',
  'Antara Chakraborty',
  'Ira Mohanty',
  'Aseema Panda',
  'Ananya Sritam Nanda',
  'Diptirekha Padhi',

  // More Sambalpuri
  'Bijay Anand Sahu',
  'Nimai Majhi',
  'Jogesh Jojo',
  'Ankit Raaj',
  'Binod Majhi',
  'Raju Nanda',
  'Amar Dash',
  'Jitendra Haripal',
  'Krishna Patel',

  // More Bhojpuri
  'Dinesh Lal Yadav',
  'Ritesh Pandey',
  'Arvind Akela Kallu',
  'Pradeep Pandey',
  'Kalpana Patowary',
  'Antra Singh Priyanka',
  'Priyanka Singh',
  'Akshara Singh',
  'Neelkamal Singh',
  'Ankush Raja',
  'Samar Singh',
];
const featuredSingerCategories: Record<string, string[]> = {
  Bollywood: [
    'Arijit Singh',
    'Shreya Ghoshal',
    'Armaan Malik',
    'Neha Kakkar',
    'A. R. Rahman',
    'Lata Mangeshkar',
    'Udit Narayan',
    'Sonu Nigam',
    'Sunidhi Chauhan',
    'Kumar Sanu',
    'Alka Yagnik',
    'Mohit Chauhan',
    'Atif Aslam',
    'Jubin Nautiyal',
    'Vishal Mishra',
    'Darshan Raval',
    'Shankar Mahadevan',
    'Shaan',
    'KK',
    'Palak Muchhal',
  ],

  Punjabi: [
    'Guru Randhawa',
    'Badshah',
    'Diljit Dosanjh',
    'AP Dhillon',
    'Karan Aujla',
    'Sidhu Moose Wala',
    'B Praak',
    'Jass Manak',
    'Gurdas Maan',
    'Ammy Virk',
  ],

  'South Indian': [
    'Anirudh Ravichander',
    'Sid Sriram',
    'Shreya Ghoshal',
    'S. P. Balasubrahmanyam',
    'K. S. Chithra',
    'Vijay Yesudas',
    'Chinmayi',
    'Armaan Malik',
  ],

  Odia: [
    'Humane Sagar',
    'Swayam Padhi',
    'Kuldeep Pattanaik',
    'Mantu Chhuria',
    'Satyajeet Pradhan',
    'Rituraj Mohanty',
    'Abinash Dash',
    'Somesh Satpathy',
    'Asit Tripathy',
    'Bibhu Kishore',
    'Ashutosh Mohanty',
    'Biswajit Mohapatra',
    'Sourin Bhatt',
    'Pratham Kumbhar',
    'Prafulla Kar',
    'Akshaya Mohanty',
    'Kumar Bapi',
    'Goodly Rath',
    'Gaurav Anand',
    'Jitendra Haripal',
    'Bhikari Bal',
    'Antara Chakraborty',
    'Ira Mohanty',
    'Aseema Panda',
    'Ananya Sritam Nanda',
    'Diptirekha Padhi',
    'Arpita Choudhury',
    'Namita Agrawal',
    'Archana Padhi',
    'Sohini Mishra',
    'Tapu Mishra',
    'Pragyan Hota',
    'Ayushi Pani',
    'Jyotirmayee Nayak',
    'Sivani Sangita',
    'Ipseeta Panda',
  ],
  Sambalpuri: [
    'Mantu Chhuria',
    'Nil Sagar',
    'Bijay Anand Sahu',
    'Nimai Majhi',
    'Jogesh Jojo',
    'Ankit Raaj',
    'Binod Majhi',
    'Raju Nanda',
    'Amar Dash',
    'Prakash Jal',
    'Trilochan Sabar',
    'Sarbeswar Bhoi',
    'Krishna Patel',
    'Jitendra Haripal',
    'Dukhisyam Tripathy',
    'Minati Panigrahi',
    'Abhipsa Nayak',
    'Aparupa Mohanty',
    'Nupur Mallik',
    'Suryamani Sahu',
    'Sanjay Kumbhar',
    'Rohit Kumar Gartia',
    'Sudhanshu Jal',
    'Sasank Sekhar Dubey',
  ],
  Bhojpuri: [
    'Pawan Singh',
    'Khesari Lal Yadav',
    'Dinesh Lal Yadav',
    'Ritesh Pandey',
    'Arvind Akela Kallu',
    'Pradeep Pandey',
    'Shilpi Raj',
    'Kalpana Patowary',
    'Antra Singh Priyanka',
    'Priyanka Singh',
    'Akshara Singh',
    'Nisha Upadhyay',
    'Mohan Rathore',
    'Alok Kumar',
    'Neelkamal Singh',
    'Ankush Raja',
    'Samar Singh',
  ],
};

const artistCategories = [
  'All',
  'Bollywood',
  'Punjabi',
  'South Indian',
  'Odia',
  'Sambalpuri',
  'Bhojpuri',
];
async function fetchFeaturedBatch(
  names: string[]
): Promise<JioSaavnArtist[]> {
  const results = await Promise.all(
    names.map(async (name) => {
      try {
        // const matches = await searchJioSaavnArtists(name, 5);

        const matches = await searchJioSaavnArtists(name, 10);

        // Debug artists that don't have an exact name match
        if (
          !matches.some(
            (artist) =>
              normalizeArtistName(artist.name) ===
              normalizeArtistName(name)
          )
        ) {
          console.log(
            `Artist not matched: ${name}`,
            matches.map((artist) => ({
              name: artist.name,
              id: artist.id,
            }))
          );
        }

        return (
          matches.find(
            (artist) =>
              normalizeArtistName(artist.name) ===
              normalizeArtistName(name)
          ) ?? null
        );

        return (
          matches.find(
            (artist) =>
              normalizeArtistName(artist.name) ===
              normalizeArtistName(name)
          ) ?? null
        );
      } catch (error) {
        console.error(`Failed to load ${name}:`, error);
        return null;
      }
    })
  );

  return Array.from(
    new Map(
      results
        .filter(
          (artist): artist is JioSaavnArtist => artist !== null
        )
        .map((artist) => [artist.id, artist])
    ).values()
  );
}
export default function ArtistsContent({
  tracks,
  onPlayTrack,
  activeTrackId,
  isPlaying,
  onBackHome,
  onRegisterAndroidBackHandler,
}: ArtistsContentProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categoryArtists, setCategoryArtists] = useState<JioSaavnArtist[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [artists, setArtists] = useState<JioSaavnArtist[]>([]);

  const [featuredArtists, setFeaturedArtists] =
    useState<JioSaavnArtist[]>([]);

  const [featuredLoading, setFeaturedLoading] =
    useState(false);

  const [visibleFeaturedCount, setVisibleFeaturedCount] =
    useState(12);

  const [loadMoreFeaturedLoading, setLoadMoreFeaturedLoading] =
    useState(false);

  const [featuredNextIndex, setFeaturedNextIndex] = useState(0);
  const [selectedArtist, setSelectedArtist] =
    useState<JioSaavnArtist | null>(null);

  const selectedArtistIdRef = useRef<string | null>(null);

  const [artistTracks, setArtistTracks] = useState<AudiusTrack[]>([]);

  const [artistPage, setArtistPage] = useState(0);
  const [artistHasMore, setArtistHasMore] = useState(false);
  const [loadMoreArtistLoading, setLoadMoreArtistLoading] = useState(false);
  const [loadMoreArtistError, setLoadMoreArtistError] = useState('');

  const [searchLoading, setSearchLoading] = useState(false);
  const [loadMoreSearchLoading, setLoadMoreSearchLoading] = useState(false);
  const [searchPage, setSearchPage] = useState(1);
  const [hasMoreSearchResults, setHasMoreSearchResults] = useState(false);

  const [tracksLoading, setTracksLoading] = useState(false);

  const [searchError, setSearchError] = useState('');
  const [tracksError, setTracksError] = useState('');

  // Search artists through JioSaavn with pagination.
  useEffect(() => {
    const query = searchTerm.trim();
    let active = true;

    setSearchPage(1);
    setHasMoreSearchResults(false);

    if (query.length < 2) {
      setArtists([]);
      setSearchError('');
      setSearchLoading(false);
      return;
    }

    setArtists([]);
    setSearchError('');
    setSearchLoading(true);

    const timer = setTimeout(async () => {
      try {
        const results = await searchJioSaavnArtists(query, 20, 0);

        if (active) {
          setArtists(filterRelevantArtists(results, query));
          setHasMoreSearchResults(results.length === 20);
        }
      } catch (error) {
        if (active) {
          setArtists([]);
          setSearchError(
            error instanceof Error
              ? error.message
              : 'Unable to search artists.'
          );
        }
      } finally {
        if (active) {
          setSearchLoading(false);
        }
      }
    }, 700);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  // Load the first 12 featured singers.
  useEffect(() => {
    let active = true;

    async function loadFeaturedArtists() {
      const cacheKey = 'sonexa_featured_artists_jiosaavn_v3';

      try {
        setFeaturedLoading(true);

        const cached = sessionStorage.getItem(cacheKey);

        if (cached) {
          try {
            const parsed = JSON.parse(cached);

            if (
              Array.isArray(parsed.artists) &&
              typeof parsed.nextIndex === 'number'
            ) {
              setFeaturedArtists(parsed.artists);
              setFeaturedNextIndex(parsed.nextIndex);
              setVisibleFeaturedCount(
                Math.min(12, parsed.artists.length)
              );
              return;
            }
          } catch {
            sessionStorage.removeItem(cacheKey);
          }
        }

        const names = featuredSingerNames.slice(0, 12);
        const results = await fetchFeaturedBatch(names);

        if (!active) return;

        setFeaturedArtists(results);
        setFeaturedNextIndex(names.length);
        setVisibleFeaturedCount(12);

        sessionStorage.setItem(
          cacheKey,
          JSON.stringify({
            artists: results,
            nextIndex: names.length,
          })
        );
      } catch (error) {
        console.error('Featured artists loading failed:', error);
      } finally {
        if (active) {
          setFeaturedLoading(false);
        }
      }
    }

    void loadFeaturedArtists();

    return () => {
      active = false;
    };
  }, []);

  // Load singers when a category is selected.
  useEffect(() => {
    if (selectedCategory === 'All') {
      setCategoryArtists([]);
      return;
    }

    let active = true;

    async function loadCategoryArtists() {
      try {
        setCategoryLoading(true);
        setCategoryArtists([]);

        const names = featuredSingerCategories[selectedCategory] ?? [];
        const results = await fetchFeaturedBatch(names);

        if (active) {
          setCategoryArtists(results);
        }
      } catch (error) {
        console.error('Unable to load category artists:', error);

        if (active) {
          setCategoryArtists([]);
        }
      } finally {
        if (active) {
          setCategoryLoading(false);
        }
      }
    }

    void loadCategoryArtists();

    return () => {
      active = false;
    };
  }, [selectedCategory]);

  // Load the first 10 JioSaavn songs for the selected artist.
  useEffect(() => {
    if (!selectedArtist) {
      setArtistTracks([]);
      setArtistPage(0);
      return;
    }

    const artist = selectedArtist;
    let active = true;

    async function loadArtistTracks() {
      try {
        setTracksLoading(true);
        setTracksError('');
        // Reset previous artist pagination states
        setArtistHasMore(false);
        setLoadMoreArtistError('');
        setLoadMoreArtistLoading(false);
        setArtistTracks([]);
        setArtistPage(0);

        const result = await getJioSaavnArtistSongs(
          artist.id,
          10,
          0
        );

        if (!active) return;

        const uploadedSongs = tracks.filter((track) => {
          const extendedTrack = track as ExtendedTrack;

          return (
            track.id.startsWith('supabase-') &&
            extendedTrack.artist?.trim().toLowerCase() ===
            artist.name.trim().toLowerCase()
          );
        });

        const combinedTracks = [
          ...result.songs,
          ...uploadedSongs,
        ];

        const uniqueTracks = Array.from(
          new Map(
            combinedTracks.map((track) => [track.id, track])
          ).values()
        );

        setArtistTracks(uniqueTracks);
        setArtistHasMore(result.hasMore);
      } catch (error) {
        if (active) {
          setTracksError(
            error instanceof Error
              ? error.message
              : 'Unable to load songs.'
          );
        }
      } finally {
        if (active) {
          setTracksLoading(false);
        }
      }
    }

    void loadArtistTracks();

    return () => {
      active = false;
    };
  }, [selectedArtist, tracks]);

  const handleLoadMoreSearch = async () => {
    if (loadMoreSearchLoading || !hasMoreSearchResults) return;

    const query = searchTerm.trim();

    try {
      setLoadMoreSearchLoading(true);
      setSearchError('');

      const results = await searchJioSaavnArtists(
        query,
        20,
        searchPage
      );

      const relevantArtists = filterRelevantArtists(results, query);

      setArtists((previous) => {
        const combined = [...previous, ...relevantArtists];

        return Array.from(
          new Map(combined.map((artist) => [artist.id, artist])).values()
        );
      });

      setSearchPage((previous) => previous + 1);
      setHasMoreSearchResults(results.length === 20);
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : 'Unable to load more artists.'
      );
    } finally {
      setLoadMoreSearchLoading(false);
    }
  };

  const handleLoadMoreArtistSongs = async () => {
    if (
      !selectedArtist ||
      loadMoreArtistLoading ||
      !artistHasMore
    ) {
      return;
    }

    const artistId = selectedArtist.id;

    try {
      setLoadMoreArtistLoading(true);
      setLoadMoreArtistError('');

      const nextPage = artistPage + 1;

      const result = await getJioSaavnArtistSongs(
        artistId,
        10,
        nextPage
      );

      // Ignore results belonging to a previously selected artist.
      if (selectedArtistIdRef.current !== artistId) return;

      setArtistTracks((previous) => {
        const combined = [...previous, ...result.songs];

        return Array.from(
          new Map(
            combined.map((track) => [track.id, track])
          ).values()
        );
      });

      setArtistPage(nextPage);
      setArtistHasMore(result.hasMore);
    } catch (error) {
      if (selectedArtistIdRef.current === artistId) {
        setLoadMoreArtistError(
          error instanceof Error
            ? error.message
            : 'Unable to load more songs.'
        );
      }
    } finally {
      if (selectedArtistIdRef.current === artistId) {
        setLoadMoreArtistLoading(false);
      }
    }
  };

  const handleLoadMoreFeatured = async () => {
    // Reveal already-cached singers before fetching more.
    if (visibleFeaturedCount < featuredArtists.length) {
      setVisibleFeaturedCount((previous) =>
        Math.min(previous + 12, featuredArtists.length)
      );
      return;
    }
    if (
      loadMoreFeaturedLoading ||
      featuredNextIndex >= featuredSingerNames.length
    ) {
      return;
    }

    try {
      setLoadMoreFeaturedLoading(true);

      const nextNames = featuredSingerNames.slice(
        featuredNextIndex,
        featuredNextIndex + 12
      );

      const newArtists = await fetchFeaturedBatch(nextNames);

      setFeaturedArtists((previous) => {
        const combined = [...previous, ...newArtists];

        const unique = Array.from(
          new Map(combined.map((artist) => [artist.id, artist])).values()
        );

        sessionStorage.setItem(
          'sonexa_featured_artists_jiosaavn_v3',
          JSON.stringify({
            artists: unique,
            nextIndex: featuredNextIndex + nextNames.length,
          })
        );

        return unique;
      });

      setFeaturedNextIndex((previous) => previous + nextNames.length);
      setVisibleFeaturedCount((previous) => previous + 12);
    } catch (error) {
      console.error('Unable to load more featured artists:', error);
    } finally {
      setLoadMoreFeaturedLoading(false);
    }
  };

  const handleArtistClick = (artist: JioSaavnArtist) => {
    selectedArtistIdRef.current = artist.id;
    setSelectedArtist(artist);
  };

  const handleBack = useCallback(() => {
    selectedArtistIdRef.current = null;
    setSelectedArtist(null);
    setArtistTracks([]);
    setArtistPage(0);
    setArtistHasMore(false);
    setLoadMoreArtistError('');
    setTracksError('');
  }, []);

  useEffect(() => {
    const androidBackHandler = () => {
      if (!selectedArtist) return false;

      handleBack();
      return true;
    };

    onRegisterAndroidBackHandler?.(androidBackHandler);

    return () => {
      onRegisterAndroidBackHandler?.(null);
    };
  }, [
    selectedArtist,
    handleBack,
    onRegisterAndroidBackHandler,
  ]);

  const artistArtwork = artistTracks
    .map((track) => getArtworkUrl(track.artwork))
    .find(Boolean);

  return (
    <main className="flex min-h-0 flex-1 flex-col pb-16 overflow-y-auto bg-[#090914] px-5 py-6 text-white md:px-8">

      {selectedArtist ? (
        <>
          <button
            type="button"
            onClick={handleBack}
            className="mb-6 hidden w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-gray-400 transition hover:text-white min-[701px]:flex"
          >
            <ArrowLeft size={18} />
            All Artists
          </button>

          <button
            type="button"
            onClick={handleBack}
            aria-label="Back to All Artists"
            className="fixed bottom-24 left-4 z-[999] inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-gradient-to-r from-purple-600 to-fuchsia-600 px-3 py-3 text-sm font-semibold text-white shadow-[0_5px_25px_rgba(168,85,247,0.4)] backdrop-blur-xl transition hover:scale-105 active:scale-95 min-[701px]:hidden"
          >
            <SquareArrowLeft size={20} strokeWidth={2.2} />
          </button>

          <section className="mb-8 flex flex-col items-center gap-5 rounded-2xl border border-purple-400/15 bg-gradient-to-br from-[#21133b] via-[#171329] to-[#11101d] p-6 sm:flex-row sm:items-end">

            <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-purple-400/30 bg-purple-900/40 shadow-[0_0_35px_rgba(168,85,247,0.2)]">
              {artistArtwork ? (
                <img
                  src={artistArtwork}
                  alt={`${selectedArtist.name} music artwork`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Mic2 size={48} className="text-purple-300" />
              )}
            </div>

            <div className="min-w-0 text-center sm:text-left">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-purple-300">
                Artist
              </p>

              <h1 className="break-words text-3xl font-extrabold md:text-4xl">
                {selectedArtist.name}
              </h1>

              <p className="mt-2 text-sm text-gray-400">
                {selectedArtist.role || selectedArtist.type || 'Artist'}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                JioSaavn artist profile
              </p>
            </div>
          </section>

          <h2 className="mb-4 text-xl font-bold">
            Songs
          </h2>

          {tracksLoading ? (
            <div className="flex flex-col items-center py-14 text-gray-400">
              <Loader2 className="mb-3 animate-spin text-purple-400" size={32} />
              <p>Finding songs on JioSaavn...</p>
            </div>
          ) : tracksError ? (
            <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-6 text-center">
              <p className="text-sm text-red-300">{tracksError}</p>
            </div>
          ) : artistTracks.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-14 text-center">
              <Music2 size={42} className="mx-auto mb-4 text-purple-400" />

              <h2 className="text-lg font-bold">
                No songs found
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                No matching JioSaavn tracks or uploaded songs were found for this artist.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {artistTracks.map((track, index) => {
                const artwork = getArtworkUrl(track.artwork);
                const isUploaded = track.id.startsWith('supabase-');
                const isActive = activeTrackId === track.id;
                const isActivePlaying = isActive && isPlaying;

                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onPlayTrack(track, artistTracks)}
                    className={`group cursor-pointer flex min-w-0 items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all duration-200 ${isActive
                      ? 'border-purple-500/70 bg-purple-500/10 shadow-[0_0_18px_rgba(168,85,247,0.15)]'
                      : 'border-transparent hover:border-purple-400/20 hover:bg-white/[0.05]'
                      }`}
                  >
                    <span className="w-6 shrink-0 text-center text-sm text-gray-500">
                      {index + 1}
                    </span>

                    {artwork ? (
                      <img
                        src={artwork}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-purple-900/50">
                        <Music2 size={20} />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {track.title}
                      </p>

                      <p className="mt-1 truncate text-xs text-gray-400">
                        {isUploaded ? 'Your uploaded song' : 'JioSaavn track'}
                      </p>
                    </div>

                    <span className="text-xs text-gray-500">
                      {formatDuration(track.duration || 0)}
                    </span>

                    <span
                      className={`ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-600 text-white transition ${isActive
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                        }`}
                    >
                      {isActivePlaying ? (
                        <Pause size={15} fill="currentColor" />
                      ) : (
                        <Play size={15} fill="currentColor" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {loadMoreArtistError && (
            <p className="mt-4 text-center text-sm text-red-300">
              {loadMoreArtistError}
            </p>
          )}
          {artistHasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={handleLoadMoreArtistSongs}
                disabled={loadMoreArtistLoading}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-purple-400/30 bg-purple-600/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-600/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadMoreArtistLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Loading Songs...
                  </>
                ) : (
                  'View More'
                )}
              </button>
            </div>
          )}
          <p className="mt-4 text-xs text-gray-500">
            Songs provided by JioSaavn for this artist.
          </p>
        </>
      ) : (
        <>
          <div className="mb-7">
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Back to Home"
              className="fixed bottom-24 left-4 z-[999] inline-flex items-center justify-center rounded-full border border-purple-300/30 bg-gradient-to-r from-purple-600 to-fuchsia-600 p-3 text-white shadow-[0_5px_25px_rgba(168,85,247,0.4)] backdrop-blur-xl transition hover:scale-105 active:scale-95 min-[701px]:hidden"
            >
              <SquareArrowLeft size={20} strokeWidth={2.2} />
            </button>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-purple-400">
              Discover music
            </p>

            <h1 className="text-3xl font-extrabold md:text-4xl">
              Artists
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Discover your favourite artists and explore their music on Sonexa with JioSaavn.
            </p>
          </div>

          <div className="mb-7 flex max-w-xl items-center gap-3 rounded-xl border border-purple-400/20 bg-[#191729] px-4 py-3 focus-within:border-purple-400/60">
            <Search size={19} className="shrink-0 text-gray-400" />

            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search singers, e.g. Arijit Singh..."
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
            />

            {searchLoading && (
              <Loader2 size={19} className="shrink-0 animate-spin text-purple-400" />
            )}
          </div>
          <div
            className="relative z-50 mb-2 flex w-full items-center gap-3 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[701px]:justify-start"
            style={{ minHeight: '46px' }}
          >
            {artistCategories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-sm font-bold transition-all ${selectedCategory === category
                  ? 'border-purple-400 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white'
                  : 'border-white/10 bg-[#191729] text-gray-300 hover:border-purple-400'
                  }`}
              >
                {category}
              </button>
            ))}
          </div>
          {searchError ? (
            <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-6 text-center">
              <p className="text-sm text-red-300">{searchError}</p>
            </div>
          ) : searchTerm.trim().length >= 2 && searchLoading ? (
            <div className="flex flex-col items-center py-14 text-gray-400">
              <Loader2
                className="mb-3 animate-spin text-purple-400"
                size={32}
              />
              <p>Searching artists...</p>
            </div>
          ) : searchTerm.trim().length >= 2 && artists.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-14 text-center">
              <Mic2 size={42} className="mx-auto mb-4 text-purple-400" />
              <h2 className="text-lg font-bold">No artists found</h2>
              <p className="mt-2 text-sm text-gray-400">
                Try another artist name.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-bold">
                  {searchTerm.trim().length >= 2
                    ? 'Search Results'
                    : 'Featured Singers'}
                </h2>

                <span className="text-xs text-gray-500 ">
                  {searchTerm.trim().length >= 2
                    ? `${artists.length} artists`
                    : `${selectedCategory === 'All'
                      ? featuredArtists.length
                      : categoryArtists.length} singers`}
                </span>
              </div>

              {searchTerm.trim().length < 2 &&
                (selectedCategory === 'All'
                  ? featuredLoading
                  : categoryLoading) ? (
                <div className="flex flex-col items-center py-14 text-gray-400">
                  <Loader2
                    className="mb-3 animate-spin text-purple-400"
                    size={32}
                  />
                  <p>Loading featured singers...</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {(searchTerm.trim().length >= 2
                    ? artists
                    : selectedCategory === 'All'
                      ? featuredArtists.slice(0, visibleFeaturedCount)
                      : categoryArtists
                  ).map((artist) => (
                    <button
                      key={artist.id}
                      type="button"
                      onClick={() => handleArtistClick(artist)}
                      className="group cursor-pointer min-w-0 rounded-xl border border-transparent p-3 text-center transition hover:border-purple-400/20 hover:bg-white/[0.05]"
                    >
                      <div className="relative mx-auto mb-4 flex aspect-square w-full max-w-[160px] items-center justify-center overflow-hidden rounded-full border-2 border-purple-400/20 bg-gradient-to-br from-purple-700/50 to-fuchsia-900/50 shadow-lg transition group-hover:border-purple-400 group-hover:shadow-[0_0_25px_rgba(168,85,247,0.25)]">
                        <Mic2 size={42} className="text-purple-200" />

                        <span className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-purple-600 text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                          <Play size={17} fill="currentColor" />
                        </span>
                      </div>

                      <p className="truncate text-sm font-bold text-white">
                        {artist.name}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {artist.role || artist.type || 'Artist'}
                      </p>
                    </button>
                  ))}
                </div>
              )}
              {searchTerm.trim().length < 2 &&
                selectedCategory === 'All' &&
                (
                  visibleFeaturedCount < featuredArtists.length ||
                  featuredNextIndex < featuredSingerNames.length
                ) && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={handleLoadMoreFeatured}
                      disabled={loadMoreFeaturedLoading}
                      className="flex cursor-pointer items-center gap-2 rounded-full border border-purple-400/30 bg-purple-600/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-600/40 disabled:opacity-50"
                    >
                      {loadMoreFeaturedLoading ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Loading singers...
                        </>
                      ) : (
                        'View More'
                      )}
                    </button>
                  </div>
                )}
              {searchTerm.trim().length >= 2 &&
                hasMoreSearchResults && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={handleLoadMoreSearch}
                      disabled={loadMoreSearchLoading}
                      className="flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-600/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-purple-600/40 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loadMoreSearchLoading ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Loading artists...
                        </>
                      ) : (
                        'Load More Artists'
                      )}
                    </button>
                  </div>
                )}
            </>
          )}
        </>
      )}
    </main>
  );
}
