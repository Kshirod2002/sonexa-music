
import { useEffect, useRef, useState, type FormEvent } from 'react';

import {
    Search,
    Play,
    Music2,
    Disc3,
    Loader2,
    ListMusic,
    X,
    Pause,
    SquareArrowLeft,
} from 'lucide-react';

import type {
    AudiusPlaylist,
    AudiusTrack,
} from '../services/audius';

import {
    getTrendingPlaylists,
    getNewReleasePlaylists,
    searchPlaylists,
    getPlaylistTracks,
    getPlaylistArtworkUrl,
} from '../services/audius';

// ---------------------------------------------
// Types
// ---------------------------------------------

interface PlaylistSectionProps {
    onPlayTrack: (
        track: AudiusTrack,
        queue?: AudiusTrack[]
    ) => void;
    activeTrackId: string | null;
    isPlaying: boolean;
    onBackHome: () => void;
}

type LanguageCategory = {
    label: string;
    queries: string[];
};

type LanguageFilter = 'All' | keyof typeof LANGUAGE_CATEGORIES;

// ---------------------------------------------
// Language search categories
// ---------------------------------------------

const LANGUAGE_CATEGORIES = {
    English: {
        label: '🇬🇧 English',
        queries: ['English songs', 'English music', 'English hits'],
    },
    Hindi: {
        label: '🇮🇳 Hindi',
        queries: ['Hindi songs', 'Bollywood Hindi songs', 'Hindi music'],
    },
    Odia: {
        label: '🌸 Odia',
        queries: ['Odia songs', 'Odia music', 'Ollywood songs'],
    },
    Sambalpuri: {
        label: '💃 Sambalpuri',
        queries: [
            'Sambalpuri songs',
            'Sambalpuri music',
            'Western Odisha music',
        ],
    },
    Tamil: {
        label: '🎬 Tamil',
        queries: ['Tamil songs', 'Tamil music', 'Tamil hits'],
    },
    Telugu: {
        label: '🎵 Telugu',
        queries: ['Telugu songs', 'Telugu music', 'Tollywood songs'],
    },
    Kannada: {
        label: '🎧 Kannada',
        queries: ['Kannada songs', 'Kannada music', 'Sandalwood songs'],
    },
    Malayalam: {
        label: '🎼 Malayalam',
        queries: ['Malayalam songs', 'Malayalam music', 'Malayalam hits'],
    },
    Punjabi: {
        label: '🎤 Punjabi',
        queries: ['Punjabi songs', 'Punjabi music', 'Punjabi hits'],
    },
    Bengali: {
        label: '🎶 Bengali',
        queries: ['Bengali songs', 'Bangla music', 'Bengali hits'],
    },
    Marathi: {
        label: '🎵 Marathi',
        queries: ['Marathi songs', 'Marathi music', 'Marathi hits'],
    },
    Gujarati: {
        label: '🎶 Gujarati',
        queries: ['Gujarati songs', 'Gujarati music', 'Gujarati hits'],
    },
    Bhojpuri: {
        label: '🎧 Bhojpuri',
        queries: ['Bhojpuri songs', 'Bhojpuri music', 'Bhojpuri hits'],
    },
    Devotional: {
        label: '🙏 Devotional',
        queries: [
            'Hindi bhajan',
            'Odia bhajan',
            'Krishna bhajan',
            'Jagannath bhajan',
            'Shiva devotional songs',
        ],
    },
} satisfies Record<string, LanguageCategory>;

const LANGUAGE_FILTERS = Object.keys(
    LANGUAGE_CATEGORIES
) as (keyof typeof LANGUAGE_CATEGORIES)[];

// ---------------------------------------------
// Component
// ---------------------------------------------

export default function PlaylistSection({
    onPlayTrack,
    activeTrackId,
    isPlaying,
    onBackHome,
}: PlaylistSectionProps) {
    // Main playlists
    const [trendingPlaylists, setTrendingPlaylists] =
        useState<AudiusPlaylist[]>([]);

    const [newReleasePlaylists, setNewReleasePlaylists] =
        useState<AudiusPlaylist[]>([]);

    const [languagePlaylists, setLanguagePlaylists] =
        useState<AudiusPlaylist[]>([]);

    const [searchResults, setSearchResults] =
        useState<AudiusPlaylist[]>([]);

    // Selected language
    const [selectedLanguage, setSelectedLanguage] =
        useState<LanguageFilter>('All');

    // Loading
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingLanguage, setIsLoadingLanguage] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [isLoadingTracks, setIsLoadingTracks] = useState(false);

    // Search
    const [searchQuery, setSearchQuery] = useState('');
    const [searchError, setSearchError] = useState('');

    // Selected playlist
    const [selectedPlaylist, setSelectedPlaylist] =
        useState<AudiusPlaylist | null>(null);

    const [playlistTracks, setPlaylistTracks] =
        useState<AudiusTrack[]>([]);


    // Errors
    const [apiError, setApiError] = useState('');
    const [trackError, setTrackError] = useState('');

    // Avoid outdated requests replacing current results
    const languageRequestId = useRef(0);
    const playlistRequestId = useRef(0);

    // ---------------------------------------------
    // Load trending and new release playlists
    // ---------------------------------------------

    useEffect(() => {
        let active = true;

        const loadPlaylists = async () => {
            setIsLoading(true);
            setApiError('');

            try {
                const [trendingResult, releasesResult] =
                    await Promise.allSettled([
                        getTrendingPlaylists(20),
                        getNewReleasePlaylists(20),
                    ]);

                if (!active) return;

                if (trendingResult.status === 'fulfilled') {
                    setTrendingPlaylists(trendingResult.value);
                } else {
                    console.error(
                        'Trending playlists error:',
                        trendingResult.reason
                    );
                }

                if (releasesResult.status === 'fulfilled') {
                    setNewReleasePlaylists(releasesResult.value);
                } else {
                    console.error(
                        'New releases error:',
                        releasesResult.reason
                    );
                }

                if (
                    trendingResult.status === 'rejected' &&
                    releasesResult.status === 'rejected'
                ) {
                    setApiError(
                        'Unable to load playlists. Please try again.'
                    );
                }
            } catch (error) {
                console.error('Playlist loading error:', error);

                if (active) {
                    setApiError('Unable to load playlists.');
                }
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        };

        void loadPlaylists();

        return () => {
            active = false;
        };
    }, []);

    // ---------------------------------------------
    // Load playlists by selected language
    // ---------------------------------------------

    useEffect(() => {
        const requestId = ++languageRequestId.current;

        if (selectedLanguage === 'All') {
            setLanguagePlaylists([]);
            setIsLoadingLanguage(false);
            return;
        }

        let active = true;

        const loadLanguagePlaylists = async () => {
            setIsLoadingLanguage(true);
            setApiError('');
            setLanguagePlaylists([]);

            try {
                const category =
                    LANGUAGE_CATEGORIES[selectedLanguage];

                const results = await Promise.allSettled(
                    category.queries.map((query) =>
                        searchPlaylists(query, 20)
                    )
                );

                if (
                    !active ||
                    requestId !== languageRequestId.current
                ) {
                    return;
                }

                const uniquePlaylists = new Map<
                    string,
                    AudiusPlaylist
                >();

                results.forEach((result) => {
                    if (result.status === 'fulfilled') {
                        result.value.forEach((playlist) => {
                            if (playlist.id) {
                                uniquePlaylists.set(
                                    playlist.id,
                                    playlist
                                );
                            }
                        });
                    } else {
                        console.error(
                            'Language playlist search error:',
                            result.reason
                        );
                    }
                });

                const playlists = Array.from(
                    uniquePlaylists.values()
                );

                setLanguagePlaylists(playlists);

                if (playlists.length === 0) {
                    setApiError(
                        `No ${selectedLanguage} playlists found. Try another language or search.`
                    );
                }
            } catch (error) {
                console.error(
                    'Language playlist loading error:',
                    error
                );

                if (active) {
                    setApiError(
                        `Unable to load ${selectedLanguage} playlists.`
                    );
                }
            } finally {
                if (
                    active &&
                    requestId === languageRequestId.current
                ) {
                    setIsLoadingLanguage(false);
                }
            }
        };

        void loadLanguagePlaylists();

        return () => {
            active = false;
        };
    }, [selectedLanguage]);

    // ---------------------------------------------
    // Search playlists
    // ---------------------------------------------

    const handleSearch = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        const query = searchQuery.trim();

        if (!query) {
            setSearchResults([]);
            setSearchError('Please enter a playlist name.');
            return;
        }

        setIsSearching(true);
        setSearchError('');

        try {
            const results = await searchPlaylists(query, 30);

            setSearchResults(results);

            if (results.length === 0) {
                setSearchError('No playlists found.');
            }
        } catch (error) {
            console.error('Playlist search error:', error);

            setSearchResults([]);
            setSearchError(
                'Unable to search playlists. Please try again.'
            );
        } finally {
            setIsSearching(false);
        }
    };

    const handleClearSearch = () => {
        setSearchQuery('');
        setSearchResults([]);
        setSearchError('');
    };

    // ---------------------------------------------
    // Open playlist and load songs
    // ---------------------------------------------

    const handleSelectPlaylist = async (
        playlist: AudiusPlaylist
    ) => {
        const requestId = ++playlistRequestId.current;

        setSelectedPlaylist(playlist);
        setPlaylistTracks([]);
        setTrackError('');
        setIsLoadingTracks(true);

        try {
            const tracks = await getPlaylistTracks(
                playlist.id,
                100,
                0
            );

            if (requestId !== playlistRequestId.current) {
                return;
            }

            const validTracks = Array.isArray(tracks)
                ? tracks.filter(
                    (track) =>
                        track &&
                        typeof track.id === 'string' &&
                        typeof track.title === 'string'
                )
                : [];

            setPlaylistTracks(validTracks);

            if (validTracks.length === 0) {
                setTrackError(
                    'This playlist does not contain available tracks.'
                );
            }
        } catch (error) {
            if (requestId !== playlistRequestId.current) {
                return;
            }

            console.error('Playlist tracks error:', error);

            setTrackError(
                error instanceof Error
                    ? error.message
                    : 'Unable to load playlist songs.'
            );
        } finally {
            if (requestId === playlistRequestId.current) {
                setIsLoadingTracks(false);
            }
        }
    };

    // ---------------------------------------------
    // Play individual song and highlight it
    // ---------------------------------------------

    const handlePlayTrack = (track: AudiusTrack) => {
        if (!track?.id) return;

        onPlayTrack(track, playlistTracks);
    };

    // ---------------------------------------------
    // Play first song in playlist
    // ---------------------------------------------

    const handlePlayPlaylist = () => {
        if (playlistTracks.length === 0) return;

        handlePlayTrack(playlistTracks[0]);
    };

    // ---------------------------------------------
    // Close selected playlist
    // ---------------------------------------------

    const handleClosePlaylist = () => {
        playlistRequestId.current += 1;

        setSelectedPlaylist(null);
        setPlaylistTracks([]);
        setTrackError('');
        setIsLoadingTracks(false);
    };

    // ---------------------------------------------
    // Playlist card
    // ---------------------------------------------

    const renderPlaylistCard = (
        playlist: AudiusPlaylist
    ) => {
        const artwork = getPlaylistArtworkUrl(
            playlist.artwork
        );

        return (
            <button
                key={playlist.id}
                type="button"
                onClick={() => void handleSelectPlaylist(playlist)}
                className="group min-w-0 text-left"
                title={`Open ${playlist.playlist_name}`}
            >
                <div className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#201b30]">
                    {artwork ? (
                        <img
                            src={artwork}
                            alt={`${playlist.playlist_name} cover`}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <Disc3
                                size={42}
                                className="text-purple-400"
                            />
                        </div>
                    )}

                    <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white shadow-lg transition group-hover:bg-purple-500">
                        <Play
                            size={16}
                            fill="currentColor"
                        />
                    </span>
                </div>

                <span className="mt-2 block truncate text-sm font-bold text-gray-100">
                    {playlist.playlist_name || 'Untitled Playlist'}
                </span>

                <span className="mt-1 block truncate text-xs text-gray-400">
                    {playlist.user?.name || 'Audius Creator'}
                </span>

                <span className="mt-1 block text-[11px] text-gray-500">
                    {playlist.track_count ?? 0} songs
                </span>
            </button>
        );
    };

    // ---------------------------------------------
    // Playlist grid
    // ---------------------------------------------

    const renderPlaylistGrid = (
        title: string,
        playlists: AudiusPlaylist[]
    ) => (
        <section>
            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-white sm:text-xl">
                    {title}
                </h2>

                <span className="text-xs text-gray-400">
                    {playlists.length} playlists
                </span>
            </div>

            {playlists.length === 0 ? (
                <p className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4 text-sm text-gray-400">
                    No playlists available.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {playlists.map(renderPlaylistCard)}
                </div>
            )}
        </section>
    );

    // ---------------------------------------------
    // Selected playlist artwork
    // ---------------------------------------------

    const selectedArtwork = selectedPlaylist
        ? getPlaylistArtworkUrl(selectedPlaylist.artwork)
        : '';

    // ---------------------------------------------
    // Render
    // ---------------------------------------------

    return (
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden hide-scrollbar bg-[#090914] px-4 pb-16 pt-4 text-white sm:px-6">
            {/* Mobile Back to Home Button */}
            {!selectedPlaylist && (
                <button
                    type="button"
                    onClick={onBackHome}
                    aria-label="Back to Home"
                    className="fixed bottom-24 left-4 z-[999] flex h-12 w-12 items-center justify-center rounded-full border border-purple-300/30 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-[0_5px_25px_rgba(168,85,247,0.4)] backdrop-blur-xl transition hover:scale-105 active:scale-95 min-[701px]:hidden"
                >
                    <SquareArrowLeft size={20} strokeWidth={2.2} />
                </button>
            )}
            {/* Header */}
            <div className="mb-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/15">
                        <ListMusic
                            size={24}
                            className="text-purple-400"
                        />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold sm:text-3xl">
                            Explore Playlists
                        </h1>

                        <p className="mt-1 text-sm text-gray-400">
                            Discover music from different languages.
                        </p>
                    </div>
                </div>
            </div>

            {/* Search */}
            {!selectedPlaylist && (
                <section className="mb-7">
                    <form
                        onSubmit={handleSearch}
                        className="flex max-w-2xl items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] p-2 focus-within:border-purple-400/50"
                    >
                        <Search
                            size={20}
                            className="ml-2 shrink-0 text-gray-400"
                        />

                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(event) =>
                                setSearchQuery(event.target.value)
                            }
                            placeholder="Search playlists..."
                            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-gray-500"
                        />

                        {searchQuery && (
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                aria-label="Clear search"
                                className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
                            >
                                <X size={17} />
                            </button>
                        )}

                        <button
                            type="submit"
                            disabled={isSearching}
                            className="flex cursor-pointer shrink-0 items-center gap-2 rounded-lg bg-purple-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-purple-600 disabled:opacity-60"
                        >
                            {isSearching ? (
                                <Loader2
                                    size={15}
                                    className="animate-spin"
                                />
                            ) : (
                                <Search size={15} />
                            )}
                            Search
                        </button>
                    </form>

                    {searchError && (
                        <p
                            className="mt-3 text-sm text-gray-400"
                            role="status"
                        >
                            {searchError}
                        </p>
                    )}
                </section>
            )}

            {/* Language filters */}
            {!selectedPlaylist && (
                <section className="mb-8">
                    <h2 className="mb-3 text-lg font-bold">
                        Browse by Language
                    </h2>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setSelectedLanguage('All')}
                            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${selectedLanguage === 'All'
                                ? 'bg-purple-500 text-white'
                                : 'border border-white/10 bg-white/[0.04] text-gray-300 hover:bg-white/10'
                                }`}
                        >
                            🌍 All
                        </button>

                        {LANGUAGE_FILTERS.map((language) => (
                            <button
                                key={language}
                                type="button"
                                onClick={() =>
                                    setSelectedLanguage(language)
                                }
                                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${selectedLanguage === language
                                    ? 'bg-purple-500 text-white'
                                    : 'border border-white/10 bg-white/[0.04] text-gray-300 hover:bg-white/10'
                                    }`}
                            >
                                {LANGUAGE_CATEGORIES[language].label}
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {/* Search results */}
            {!selectedPlaylist && searchResults.length > 0 && (
                <div className="mb-8">
                    {renderPlaylistGrid(
                        '🔎 Search Results',
                        searchResults
                    )}
                </div>
            )}

            {/* API errors */}
            {apiError && !selectedPlaylist && (
                <div
                    className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
                    role="alert"
                >
                    {apiError}
                </div>
            )}

            {/* Initial loading */}
            {isLoading && selectedLanguage === 'All' && !selectedPlaylist && (
                <div className="flex items-center gap-3 py-8 text-sm text-gray-300">
                    <Loader2
                        size={20}
                        className="animate-spin text-purple-400"
                    />
                    Loading playlists...
                </div>
            )}

            {/* Language loading */}
            {isLoadingLanguage && !selectedPlaylist && (
                <div className="flex items-center gap-3 py-8 text-sm text-gray-300">
                    <Loader2
                        size={20}
                        className="animate-spin text-purple-400"
                    />
                    Finding {selectedLanguage} playlists...
                </div>
            )}

            {/* All playlists */}
            {!isLoading &&
                !isLoadingLanguage &&
                !selectedPlaylist &&
                selectedLanguage === 'All' && (
                    <>
                        {renderPlaylistGrid(
                            '🔥 Trending Playlists',
                            trendingPlaylists
                        )}

                        <div className="mt-9">
                            {renderPlaylistGrid(
                                '✨ New Releases',
                                newReleasePlaylists
                            )}
                        </div>
                    </>
                )}

            {/* Language playlist results */}
            {!isLoadingLanguage &&
                !selectedPlaylist &&
                selectedLanguage !== 'All' &&
                languagePlaylists.length > 0 && (
                    <div>
                        {renderPlaylistGrid(
                            `${LANGUAGE_CATEGORIES[selectedLanguage].label} Playlists`,
                            languagePlaylists
                        )}
                    </div>
                )}

            {/* Selected playlist */}
            {selectedPlaylist && (
                <section className="mt-2">

                    {/* Mobile Back to Playlists Button */}
                    <button
                        type="button"
                        onClick={handleClosePlaylist}
                        aria-label="Back to playlists"
                        className="fixed bottom-24 left-4 z-[999] flex h-12 w-12 items-center justify-center rounded-full border border-purple-300/30 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-[0_5px_25px_rgba(168,85,247,0.4)] backdrop-blur-xl transition hover:scale-105 active:scale-95 min-[701px]:hidden"
                    >
                        <SquareArrowLeft size={20} strokeWidth={2.2} />
                    </button>
                    {/* Playlist information */}
                    <div className="mb-7 flex flex-col gap-5 rounded-2xl border border-purple-400/15 bg-gradient-to-br from-[#211a36] to-[#11101d] p-4 sm:flex-row sm:items-end sm:p-6">

                        {selectedArtwork ? (
                            <img
                                src={selectedArtwork}
                                alt={`${selectedPlaylist.playlist_name} cover`}
                                className="h-40 w-40 rounded-xl object-cover shadow-xl sm:h-48 sm:w-48"
                            />
                        ) : (
                            <div className="flex h-40 w-40 items-center justify-center rounded-xl bg-purple-900/40 sm:h-48 sm:w-48">
                                <Disc3
                                    size={65}
                                    className="text-purple-300"
                                />
                            </div>
                        )}

                        <div className="min-w-0 flex-1">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-purple-400">
                                Audius Playlist
                            </p>

                            <h2 className="break-words text-2xl font-bold sm:text-3xl">
                                {selectedPlaylist.playlist_name}
                            </h2>

                            <p className="mt-2 text-sm text-gray-400">
                                {selectedPlaylist.user?.name || 'Audius Creator'}
                            </p>

                            {selectedPlaylist.description && (
                                <p className="mt-2 line-clamp-2 text-sm text-gray-400">
                                    {selectedPlaylist.description}
                                </p>
                            )}

                            <p className="mt-2 text-xs text-gray-500">
                                {playlistTracks.length > 0
                                    ? playlistTracks.length
                                    : selectedPlaylist.track_count ?? 0
                                } songs
                            </p>

                            <button
                                type="button"
                                disabled={
                                    isLoadingTracks ||
                                    playlistTracks.length === 0
                                }
                                onClick={handlePlayPlaylist}
                                className="mt-5 cursor-pointer inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-purple-500/20 transition hover:scale-105 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Play
                                    size={18}
                                    fill="currentColor"
                                />
                                Play Playlist
                            </button>
                        </div>
                    </div>

                    {/* Track loading */}
                    {isLoadingTracks && (
                        <div className="flex items-center gap-3 py-8 text-sm text-gray-400">
                            <Loader2
                                size={20}
                                className="animate-spin text-purple-400"
                            />
                            Loading playlist songs...
                        </div>
                    )}

                    {/* Track error */}
                    {!isLoadingTracks && trackError && (
                        <div
                            className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
                            role="alert"
                        >
                            {trackError}
                        </div>
                    )}

                    {/* Playlist songs */}
                    {!isLoadingTracks && playlistTracks.length > 0 && (
                        <div>
                            <div className="mb-4 flex items-center justify-between">
                                <h3 className="text-lg font-bold">
                                    Playlist Songs
                                </h3>

                                <span className="text-xs text-gray-400">
                                    {playlistTracks.length} tracks
                                </span>
                            </div>

                            <div className="flex flex-col gap-2">
                                {playlistTracks.map((track, index) => {
                                    const artwork =
                                        getPlaylistArtworkUrl(track.artwork);

                                    const isSelected = activeTrackId === track.id;
                                    const isActivePlaying = isSelected && isPlaying;

                                    return (
                                        <button
                                            key={`${track.id}-${index}`}
                                            type="button"
                                            onClick={() => handlePlayTrack(track)}
                                            aria-pressed={isSelected}
                                            className={`group flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 cursor-pointer ${isSelected
                                                ? 'border-purple-400 bg-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                                                : 'border-white/[0.06] bg-white/[0.03] hover:border-purple-400/30 hover:bg-white/[0.07]'
                                                }`}
                                        >
                                            <span className="w-5 shrink-0 text-center text-xs">
                                                {isSelected ? (
                                                    <span className="font-bold text-purple-400">
                                                        ♫
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-500">
                                                        {index + 1}
                                                    </span>
                                                )}
                                            </span>

                                            {artwork ? (
                                                <img
                                                    src={artwork}
                                                    alt={`${track.title} cover`}
                                                    loading="lazy"
                                                    className={`h-11 w-11 shrink-0 rounded-lg object-cover ${isSelected
                                                        ? 'ring-2 ring-purple-400'
                                                        : ''
                                                        }`}
                                                />
                                            ) : (
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-purple-900/50">
                                                    <Music2 size={19} />
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <p
                                                    className={`truncate text-sm font-semibold ${isSelected
                                                        ? 'text-purple-300'
                                                        : 'text-gray-100'
                                                        }`}
                                                >
                                                    {track.title}
                                                </p>

                                                <p className="mt-1 truncate text-xs text-gray-400">
                                                    {track.user?.name ||
                                                        track.user?.handle ||
                                                        'Audius Artist'}
                                                </p>
                                            </div>

                                            {isActivePlaying ? (
                                                <Pause
                                                    size={18}
                                                    fill="currentColor"
                                                    className="shrink-0 text-purple-400"
                                                />
                                            ) : (
                                                <Play
                                                    size={18}
                                                    fill="currentColor"
                                                    className={`shrink-0 transition ${isSelected
                                                        ? 'text-purple-400'
                                                        : 'text-gray-400 group-hover:text-purple-400'
                                                        }`}
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </section>
            )}
        </main>
    );
}
