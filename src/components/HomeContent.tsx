import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
    TrendingLanguage,
    KPopLanguage,
} from '../services/audius';
import TopBar from './TopBar';
import FeaturedCarousel from './FeaturedCarousel';
import type { MusicCardData, MusicSectionData } from '../data';
import type { RegionalCategory } from '../types/music';
import type { AudiusTrack } from '../services/audius';
import type { JioSaavnTrack } from '../services/jiosaavn';
import { getArtworkUrl } from '../services/audius';
import { searchJioSaavnSongs } from '../services/jiosaavn';
import { Play, Heart, Flame, Music2, CirclePlus, ArrowDown, Headphones, ChevronDown, ChevronUp, Sparkles, } from 'lucide-react';

type HomeContentProps = {
    isLoading: boolean;
    isPlaying: boolean;
    apiError: string | null;
    updatedMusicSections: MusicSectionData[];
    selectedTrack: AudiusTrack | null;
    activePlaybackQueue: AudiusTrack[];
    trendingTracks: AudiusTrack[];
    isLoadingMoreTrending: boolean;
    hasMoreTrending: boolean;
    trendingLoadError: string | null;
    onLoadMoreTrending: () => void;
    onOpenMobilePlayer: () => void;
    // K-Pop Zone
    selectedKPopLanguage: KPopLanguage;
    kPopTracks: AudiusTrack[];
    isLoadingKPop: boolean;
    isLoadingMoreKPop: boolean;
    hasMoreKPop: boolean;
    onSelectKPopLanguage: (language: KPopLanguage) => void;
    onLoadMoreKPop: () => Promise<void>;
    // Regional music
    bollywoodTracks: AudiusTrack[];
    hindiTracks: AudiusTrack[];
    southIndianTracks: AudiusTrack[];
    punjabiTracks: AudiusTrack[];
    ollywoodTracks: AudiusTrack[];
    sambalpuriTracks: AudiusTrack[];
    bhojpuriTracks: AudiusTrack[];
    bhajanTracks: AudiusTrack[];
    // Recent Releases
    recentReleaseTracks: JioSaavnTrack[];
    isLoadingRecentReleases: boolean;

    // Track selection
    onSelectCard: (card: MusicCardData) => void;
    onPlayTrack: (
        track: AudiusTrack,
        queue?: AudiusTrack[]
    ) => void;

    // Search
    focusSearch: boolean;
    voiceSearchQuery: string;
    onSearchFocused: () => void;
    onOpenLikedSongs: () => void;

    // Voice Assistant
    isVoiceListening: boolean;
    isVoiceSupported: boolean;
    onStartVoice: () => void;
    onStopVoice: () => void;

    // Liked songs
    likedTracks: AudiusTrack[];
    onToggleLike: (track: AudiusTrack) => void;

    // Regional loading
    loadingCategory: RegionalCategory | null;
    loadedMoreCategories: RegionalCategory[];
    hasMoreCategory: Record<RegionalCategory, boolean>;
    onLoadMoreCategory: (category: RegionalCategory) => Promise<number>;

    selectedTrendingLanguage: TrendingLanguage | 'All';
    languageTrendingTracks: AudiusTrack[];
    loadingLanguageTracks: boolean;
    onSelectTrendingLanguage: (
        language: TrendingLanguage | 'All'
    ) => void;
};

function formatTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0) {
        return '0:00';
    }

    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60);

    return `${minutes}:${remaining.toString().padStart(2, '0')}`;
}

export default function HomeContent({
    isLoading,
    isPlaying,
    apiError,
    updatedMusicSections,
    selectedTrack,
    activePlaybackQueue,
    trendingTracks,
    isLoadingMoreTrending,
    hasMoreTrending,
    trendingLoadError,
    onLoadMoreTrending,
    // K-Pop Zone
    selectedKPopLanguage,
    kPopTracks,
    isLoadingKPop,
    isLoadingMoreKPop,
    hasMoreKPop,
    onSelectKPopLanguage,
    onLoadMoreKPop,
    bollywoodTracks,
    hindiTracks,
    southIndianTracks,
    punjabiTracks,
    ollywoodTracks,
    sambalpuriTracks,
    bhojpuriTracks,
    bhajanTracks,

    recentReleaseTracks,
    isLoadingRecentReleases,

    onSelectCard,
    onPlayTrack,

    focusSearch,
    voiceSearchQuery,
    onSearchFocused,
    onOpenLikedSongs,

    isVoiceListening,
    isVoiceSupported,
    onStartVoice,
    onStopVoice,

    likedTracks,
    onToggleLike,

    loadingCategory,
    hasMoreCategory,
    onLoadMoreCategory,

    selectedTrendingLanguage,
    languageTrendingTracks,
    loadingLanguageTracks,
    onSelectTrendingLanguage,
    onOpenMobilePlayer,
}: HomeContentProps) {
    const [showAllTrending, setShowAllTrending] = useState(false);
    const [showRecentReleases, setShowRecentReleases] = useState(false);
    const [visibleRecentReleaseCount, setVisibleRecentReleaseCount] =
        useState(10);
    const visibleRecentReleaseTracks = recentReleaseTracks.slice(
        0,
        visibleRecentReleaseCount
    );
    const [showKPopLanguages, setShowKPopLanguages] = useState(false);
    const [visibleLanguageCount, setVisibleLanguageCount] = useState(10);
    // Search states
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<JioSaavnTrack[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    const categoryScrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = categoryScrollRef.current;
        const ring = container?.querySelector<HTMLElement>(
            '.mobile-category-ring'
        );

        if (!container || !ring) return;

        const duration = 24000;
        let isDragging = false;
        let startX = 0;
        let startRotation = 0;
        let currentRotation = 0;
        let hasMoved = false;

        const getRotation = () => {
            const animation = ring.getAnimations()[0];

            if (animation) {
                animation.pause();

                const matrix = new DOMMatrixReadOnly(
                    getComputedStyle(ring).transform
                );

                const angle = Math.atan2(matrix.m13, matrix.m11) * (180 / Math.PI);

                return ((angle % 360) + 360) % 360;
            }

            return currentRotation;
        };

        const handlePointerDown = (event: PointerEvent) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;

            isDragging = true;
            hasMoved = false;
            startX = event.clientX;
            startRotation = getRotation();
            currentRotation = startRotation;

            ring.style.animation = 'none';
            ring.style.transform = `rotateY(${currentRotation}deg)`;

            container.setPointerCapture(event.pointerId);
        };

        const handlePointerMove = (event: PointerEvent) => {
            if (!isDragging) return;

            const deltaX = event.clientX - startX;

            if (Math.abs(deltaX) > 3) hasMoved = true;

            const swipeSpeed = Math.abs(deltaX);

            const sensitivity =
                swipeSpeed > 150 ? 1.2 :
                    swipeSpeed > 60 ? 0.9 :
                        0.5;

            currentRotation = startRotation + deltaX * sensitivity;
            ring.style.transform = `rotateY(${currentRotation}deg)`;
        };

        const handlePointerUp = () => {
            if (!isDragging) return;

            isDragging = false;

            const normalizedRotation =
                ((currentRotation % 360) + 360) % 360;

            ring.style.transform = '';
            ring.style.animation = 'mobileCategoryRingRotate 24s linear infinite';
            ring.style.animationDelay =
                `${-(normalizedRotation / 360) * (duration / 1000)}s`;
        };

        const handleClick = (event: MouseEvent) => {
            if (hasMoved) {
                event.preventDefault();
                event.stopPropagation();
                hasMoved = false;
            }
        };

        container.addEventListener('pointerdown', handlePointerDown);
        container.addEventListener('pointermove', handlePointerMove);
        container.addEventListener('pointerup', handlePointerUp);
        container.addEventListener('pointercancel', handlePointerUp);
        container.addEventListener('click', handleClick, true);

        return () => {
            container.removeEventListener('pointerdown', handlePointerDown);
            container.removeEventListener('pointermove', handlePointerMove);
            container.removeEventListener('pointerup', handlePointerUp);
            container.removeEventListener('pointercancel', handlePointerUp);
            container.removeEventListener('click', handleClick, true);
        };
    }, []);


    const [visibleCategoryCounts, setVisibleCategoryCounts] =
        useState<Record<RegionalCategory, number>>({
            bollywood: 10,
            hindi: 10,
            southIndian: 10,
            punjabi: 10,
            ollywood: 10,
            sambalpuri: 10,
            bhojpuri: 10,
            bhajan: 10,
            kpop: 10,
        });

    // Track the category whose View More button was last clicked
    const [activeMoreCategory, setActiveMoreCategory] =
        useState<RegionalCategory | null>(null);

    const [pendingScrollTarget, setPendingScrollTarget] = useState<{
        category: RegionalCategory;
        index: number;
    } | null>(null);

    // Track scrolling inside the Sonexa dashboard
    const [isCategoryScrolled, setIsCategoryScrolled] = useState(false);

    useEffect(() => {
        const scrollArea = document.querySelector<HTMLElement>(
            '.sonexa-scroll-area'
        );

        if (!scrollArea) return;

        const handleScroll = () => {
            setIsCategoryScrolled(scrollArea.scrollTop > 200);
        };

        scrollArea.addEventListener('scroll', handleScroll, { passive: true });

        handleScroll();

        return () => {
            scrollArea.removeEventListener('scroll', handleScroll);
        };
    }, []);


    useEffect(() => {
        if (!pendingScrollTarget) return;

        const { category, index } = pendingScrollTarget;

        let attempts = 0;
        let scrollTimer: number;

        const tryScrollToNewSong = () => {
            const scrollArea = document.querySelector<HTMLElement>(
                '.sonexa-scroll-area'
            );

            const newSong = document.querySelector<HTMLElement>(
                `[data-regional-category="${category}"][data-track-index="${index}"]`
            );

            if (scrollArea && newSong) {
                const targetTop =
                    newSong.getBoundingClientRect().top -
                    scrollArea.getBoundingClientRect().top +
                    scrollArea.scrollTop;

                scrollArea.scrollTo({
                    top: targetTop - 16,
                    behavior: 'smooth',
                });

                setPendingScrollTarget(null);
                return;
            }

            attempts++;

            if (attempts < 20) {
                scrollTimer = window.setTimeout(tryScrollToNewSong, 150);
            } else {
                setPendingScrollTarget(null);
            }
        };

        scrollTimer = window.setTimeout(tryScrollToNewSong, 250);

        return () => window.clearTimeout(scrollTimer);
    }, [
        pendingScrollTarget,
        visibleCategoryCounts,
        kPopTracks.length,
        hindiTracks.length,
        punjabiTracks.length,
        ollywoodTracks.length,
        sambalpuriTracks.length,
        bhojpuriTracks.length,
        bhajanTracks.length,
    ]);


    // Get trending section data
    const trendingSection = updatedMusicSections.find(
        (section) => section.title === 'Trending now near you'
    );

    const trendingCards = trendingSection?.cards || [];

    const languageFilteredTracks =
        selectedTrendingLanguage === 'All'
            ? trendingTracks
            : languageTrendingTracks;

    // Use only the currently selected trending language queue
    const upNextSource =
        activePlaybackQueue.length > 0
            ? activePlaybackQueue
            : languageFilteredTracks;

    const currentTrackIndex = upNextSource.findIndex(
        (track) => track.id === selectedTrack?.id
    );

    const nextTracks =
        currentTrackIndex >= 0
            ? upNextSource.slice(currentTrackIndex + 1, currentTrackIndex + 4)
            : upNextSource.slice(0, 3);

    const visibleTrendingTracks =
        selectedTrendingLanguage === 'All'
            ? languageFilteredTracks
            : languageFilteredTracks.slice(0, visibleLanguageCount);

    // Search handler
    const handleSearch = (query: string) => {
        setSearchQuery(query);
    };
    useEffect(() => {
        const query = voiceSearchQuery.trim();

        if (!query) return;

        setSearchQuery(query);
        onSearchFocused();
    }, [voiceSearchQuery, onSearchFocused]);
    
    // Search Audius tracks with a small debounce
    useEffect(() => {
        const query = searchQuery.trim();

        if (!query) {
            setSearchResults([]);
            setSearchError(null);
            setSearchLoading(false);
            return;
        }

        let cancelled = false;

        const timer = window.setTimeout(async () => {
            setSearchLoading(true);
            setSearchError(null);

            try {
                const results = await searchJioSaavnSongs(query, 30);

                if (!cancelled) {
                    setSearchResults(results);
                }
            } catch (error) {
                if (!cancelled) {
                    setSearchError('Unable to search music. Please try again.');
                    setSearchResults([]);
                }

                console.error('JioSaavn search error:', error);
            } finally {
                if (!cancelled) {
                    setSearchLoading(false);
                }
            }
        }, 350);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [searchQuery]);


    const handleRegionalViewMore = async (
        category: RegionalCategory,
        tracks: AudiusTrack[]
    ) => {
        // K-Pop Zone: Use its existing Audius pagination
        if (category === 'kpop') {
            if (isLoadingMoreKPop || !hasMoreKPop) return;

            try {
                await onLoadMoreKPop();

                setVisibleCategoryCounts((previous) => ({
                    ...previous,
                    kpop: previous.kpop + 10,
                }));

                setPendingScrollTarget({
                    category: 'kpop',
                    index: kPopTracks.length,
                });
            } catch (error) {
                console.error('Unable to load more K-Pop songs:', error);
            }

            return;
        }

        // Fetch the next songs immediately on the first View More click.
        // Fetch the next songs immediately on the first View More click.
        if (
            category === 'hindi' ||
            category === 'punjabi' ||
            category === 'sambalpuri' ||
            category === 'bhojpuri' ||
            category === 'ollywood' ||
            category === 'bhajan'
        ) {
            if (loadingCategory !== null) return;

            try {
                // Bhajan reveals the next 10 visible songs.
                const nextSongIndex =
                    category === 'bhajan'
                        ? visibleCategoryCounts.bhajan
                        : tracks.length;

                await onLoadMoreCategory(category);

                setVisibleCategoryCounts((previous) => ({
                    ...previous,
                    [category]:
                        category === 'bhajan'
                            ? previous.bhajan + 10
                            : Math.max(previous[category], nextSongIndex + 10),
                }));

                setPendingScrollTarget({
                    category,
                    index: nextSongIndex,
                });
            } catch (error) {
                console.error(`Unable to load more ${category} songs:`, error);
            }

            return;
        }

        // Other regional categories: Keep their existing behavior.
        if (loadingCategory !== null) return;

        try {
            const nextSongIndex = tracks.length;

            await onLoadMoreCategory(category);

            setVisibleCategoryCounts((previous) => ({
                ...previous,
                [category]: previous[category] + 10,
            }));

            setPendingScrollTarget({
                category,
                index: nextSongIndex,
            });
        } catch (error) {
            console.error('Unable to load more songs:', error);
        }
    };
    // Reusable regional music section
    const renderRegionalSection = (
        title: string,
        category: RegionalCategory,
        tracks: AudiusTrack[]
    ) => {

        const hasMoreFromApi =
            category === 'kpop'
                ? hasMoreKPop
                : hasMoreCategory[category];

        const isLoadingThisCategory =
            category === 'kpop'
                ? isLoadingMoreKPop
                : loadingCategory === category;

        const isAnyCategoryLoading =
            isLoadingMoreKPop || loadingCategory !== null;

        const visibleCount = visibleCategoryCounts[category];
        const visibleTracks = tracks.slice(0, visibleCount);
        const hasMoreToShow = visibleCount < tracks.length;

        return (
            <section
                id={`${category}-section`}
                className="scroll-mt-5"
            >
                <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 sm:flex sm:items-center sm:justify-between">

                    {/* Left side: Category title */}
                    <div>
                        <h2 className="text-lg font-bold sm:text-xl">
                            {title}
                        </h2>
                    </div>

                    {/* Right side: Song count and View More */}
                    <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">

                        <span className="whitespace-nowrap text-xs text-gray-400">
                            {visibleTracks.length} of {tracks.length} songs
                        </span>


                        {(hasMoreToShow || hasMoreFromApi) &&
                            (activeMoreCategory === category && isCategoryScrolled
                                ? createPortal(
                                    <button
                                        type="button"
                                        disabled={isAnyCategoryLoading}
                                        onClick={() => {
                                            setActiveMoreCategory(category);
                                            void handleRegionalViewMore(category, tracks);
                                        }}
                                        className="fixed bottom-24 right-5 z-[10] rounded-full border border-purple-400/30 bg-[#211637] px-3 py-2.5 text-xs font-semibold text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.45)] transition hover:bg-purple-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isLoadingThisCategory ? (
                                            'Loading...'
                                        ) : (
                                            <span className="inline-flex items-center gap-2 cursor-pointer">
                                                View More
                                                <ArrowDown
                                                    size={18}
                                                    className="animate-[bounce_1.2s_ease-in-out_infinite]"
                                                />
                                            </span>
                                        )}
                                    </button>,
                                    document.body
                                )
                                : (
                                    <button
                                        type="button"
                                        disabled={isAnyCategoryLoading}
                                        onClick={() => {
                                            setActiveMoreCategory(category);
                                            void handleRegionalViewMore(category, tracks);
                                        }}
                                        className="rounded-full cursor-pointer border border-purple-400/30 bg-purple-500/10 px-4 py-2 text-xs font-semibold text-purple-300 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isLoadingThisCategory ? 'Loading...' : 'View More '}
                                    </button>
                                ))}

                    </div>

                </div>

                {category === 'kpop' && (
                    <div className="mt-5 mb-5">

                        {/* Asian Music Dropdown */}
                        <button
                            type="button"
                            onClick={() => setShowKPopLanguages((previous) => !previous)}
                            className="cursor-pointer flex items-center gap-2 rounded-full border border-fuchsia-400/70 bg-gradient-to-r from-purple-700 to-fuchsia-700 px-2 py-1.5 text-[12px] sm:text-[14px] font-bold text-white shadow-[0_0_20px_rgba(192,38,211,0.65)] transition hover:scale-[1.02]"
                        >
                            <Headphones size={18} />
                            Asian Music
                            {showKPopLanguages ? (
                                <ChevronUp size={18} />
                            ) : (
                                <ChevronDown size={18} />
                            )}
                        </button>

                        {/* Language Selection Panel */}
                        {showKPopLanguages && (
                            <div className="mt-2 rounded-[20px] border border-fuchsia-400/60 bg-gradient-to-br from-[#21102f]/95 via-[#171126]/95 to-[#251033]/95 p-2 shadow-[0_0_25px_rgba(192,38,211,0.28)] sm:p-4">

                                <h3 className="mb-2 flex items-center gap-2 text-[14px] font-bold text-white sm:text-[16px]">
                                    <Sparkles size={17} className="text-fuchsia-400" />
                                    Select Language
                                </h3>

                                <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                    {([
                                        { name: 'Korean' },
                                        { name: 'Japanese' },
                                        { name: 'Chinese' },
                                        { name: 'Mandarin' },
                                        { name: 'Cantonese' },
                                        { name: 'Indonesian' },
                                        { name: 'Thai' },
                                        { name: 'Vietnamese' },
                                        { name: 'Filipino' },
                                        { name: 'Malay' },
                                    ] as { name: KPopLanguage; }[]).map((language) => (
                                        <button
                                            key={language.name}
                                            type="button"
                                            onClick={() => {
                                                setVisibleCategoryCounts((previous) => ({
                                                    ...previous,
                                                    kpop: 10,
                                                }));

                                                setPendingScrollTarget(null);
                                                onSelectKPopLanguage(language.name);
                                            }}
                                            disabled={isLoadingKPop}
                                            className={`flex min-w-[80px] cursor-pointer shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-bold transition duration-300 sm:min-w-[85px] sm:py-1.5 sm:text-sm ${selectedKPopLanguage === language.name
                                                ? 'border-fuchsia-400 bg-gradient-to-br from-purple-600 to-fuchsia-600 text-white shadow-[0_0_22px_rgba(192,38,211,0.75)]'
                                                : 'border-white/10 bg-white/[0.035] text-gray-200 hover:border-fuchsia-400/60 hover:bg-purple-500/20'
                                                }`}
                                        >
                                            <span>{language.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
                {tracks.length === 0 ? (
                    <div className="mt-2 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4 text-sm text-gray-400">
                        No songs available in this category yet.
                    </div>
                ) : (
                    <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {visibleTracks.map((track, index) => {
                            const artwork = getArtworkUrl(track.artwork);

                            return (
                                <button
                                    key={track.id}
                                    data-regional-category={category}
                                    data-track-index={index}
                                    type="button"
                                    onClick={() => onPlayTrack(track, tracks)}
                                    className="group min-w-0 text-left"
                                    title={`Play ${track.title}`}
                                >
                                    <div className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#201b30]">
                                        {artwork ? (
                                            <img
                                                src={artwork}
                                                alt={`${track.title} cover`}
                                                loading="lazy"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    onPlayTrack(track, tracks);
                                                    onOpenMobilePlayer();
                                                }}
                                                className="h-full w-full cursor-pointer object-cover transition duration-500 group-hover:scale-110"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center">
                                                <Music2
                                                    size={35}
                                                    className="text-purple-400"
                                                />
                                            </div>
                                        )}

                                        <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white shadow-lg transition group-hover:bg-purple-500">
                                            <Play
                                                size={15}
                                                fill="currentColor"
                                            />
                                        </span>
                                    </div>

                                    <span className="mt-2 block truncate text-xs font-bold text-gray-100">
                                        {track.title}
                                    </span>

                                    <span className="mt-1 block truncate text-[11px] text-gray-400">
                                        {track.user?.name ||
                                            track.user?.handle ||
                                            'Audius Artist'}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )
                }
            </section >
        );
    };

    return (
        <main className="flex min-w-0 min-h-0 flex-1 flex-col overflow-hidden">

            {/* Top navigation */}
            <div className="shrink-0 mt-1.5">
                <TopBar
                    onSearch={handleSearch}
                    focusSearch={focusSearch}
                    onSearchFocused={onSearchFocused}
                    onOpenLikedSongs={onOpenLikedSongs}
                    // Voice Assistant
                    isVoiceListening={isVoiceListening}
                    isVoiceSupported={isVoiceSupported}
                    onStartVoice={onStartVoice}
                    onStopVoice={onStopVoice}
                />
            </div>
            {/* Scrollable dashboard */}
            <div className="sonexa-scroll-area min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-16 pt-1 sm:px-5">
                {/* Search Results */}
                {searchQuery.trim() && (
                    <section className="mb-6">
                        <h2 className="mb-5 text-xl font-bold">
                            Search results for "{searchQuery}"
                        </h2>

                        {searchLoading ? (
                            <div className="py-10 text-center text-gray-400">
                                Searching music...
                            </div>
                        ) : searchError ? (
                            <div className="py-10 text-center text-red-400">
                                {searchError}
                            </div>
                        ) : searchResults.length === 0 ? (
                            <div className="py-10 text-center text-gray-400">
                                No songs found. Try another song or artist.
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {searchResults.map((track) => {
                                    const artwork = getArtworkUrl(track.artwork);

                                    const liked = likedTracks.some(
                                        (item) => item.id === track.id
                                    );

                                    return (
                                        <div
                                            key={track.id}
                                            className={`flex items-center gap-3 rounded-xl border p-3 transition ${selectedTrack?.id === track.id
                                                ? 'border-fuchsia-400 bg-purple-500/15 shadow-[0_0_15px_rgba(217,70,239,0.25)]'
                                                : 'border-white/5 bg-white/[0.03] hover:border-purple-400/40 hover:bg-purple-500/10'
                                                }`}
                                        >
                                            <button
                                                type="button"
                                                // onClick={() => onPlayTrack(track)}
                                                onClick={() => onPlayTrack(track, searchResults)}
                                                className="flex cursor-pointer min-w-0 flex-1 items-center gap-3 text-left"
                                            >
                                                {artwork ? (
                                                    <img
                                                        src={artwork}
                                                        alt=""
                                                        className="h-12 w-12 rounded-lg object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-900">
                                                        <Music2 size={22} />
                                                    </div>
                                                )}

                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-white">
                                                        {track.title}
                                                    </p>

                                                    <p className="truncate text-xs text-gray-400">
                                                        {track.artist ||
                                                            track.user?.name ||
                                                            track.user?.handle ||
                                                            'Unknown Artist'}
                                                    </p>
                                                </div>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onToggleLike(track)}
                                                aria-label={
                                                    liked
                                                        ? 'Remove from Liked Songs'
                                                        : 'Add to Liked Songs'
                                                }
                                                className="rounded-full cursor-pointer p-2 transition hover:scale-110"
                                            >
                                                <Heart
                                                    size={19}
                                                    fill={liked ? '#d946ef' : 'none'}
                                                    className={
                                                        liked
                                                            ? 'text-fuchsia-400'
                                                            : 'text-gray-400 hover:text-fuchsia-400'
                                                    }
                                                />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {/* Main dashboard columns */}
                <div className={`${searchQuery.trim() ? 'hidden' : 'flex'} min-w-0 gap-4`}>

                    {/* Center content */}
                    <div className="flex min-w-0 flex-1 flex-col gap-2 mt-3 sm:gap-5 sm:mt-4">

                        {/* Featured carousel */}
                        <FeaturedCarousel
                            cards={trendingCards}
                            onSelectCard={onSelectCard}
                            selectedTrack={selectedTrack}
                            isPlaying={isPlaying}
                        />

                        {/* Mobile Recent Releases Button */}
                        <button
                            type="button"
                            onClick={() => setShowRecentReleases((previous) => !previous)}
                            className="xl:hidden mt-3 flex w-full items-center justify-between rounded-2xl border border-fuchsia-400/30 bg-gradient-to-r from-purple-600/30 to-fuchsia-600/20 p-4 text-left transition hover:border-fuchsia-400"
                        >
                            <div>
                                <span className="block text-sm font-bold text-white">
                                    ✨ Recent Releases
                                </span>
                                <span className="mt-1 block text-xs text-gray-300">
                                    Latest songs from all languages
                                </span>
                            </div>
                            <span className="text-lg text-fuchsia-300">↗</span>
                        </button>

                        {/* Mobile Recent Releases Songs */}
                        {showRecentReleases && (
                            <div className="xl:hidden mt-2 ">
                                {isLoadingRecentReleases ? (
                                    <p className="py-4 text-center text-xs text-gray-400">
                                        Loading recent releases...
                                    </p>
                                ) : visibleRecentReleaseTracks.length === 0 ? (
                                    <p className="py-4 text-center text-xs text-gray-400">
                                        No recent releases available.
                                    </p>
                                ) : (
                                    <>
                                        <div
                                            className="w-full min-w-0 flex gap-3 overflow-x-auto overflow-y-hidden pt-6 pb-6 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                                        >
                                            {visibleRecentReleaseTracks.map((track) => {
                                                const artwork = getArtworkUrl(track.artwork);

                                                return (
                                                    <button
                                                        key={track.id}
                                                        type="button"
                                                        onClick={() =>
                                                            onPlayTrack(track, recentReleaseTracks)
                                                        }
                                                        className="w-[110px] shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-2 text-left"
                                                    >
                                                        <div className="aspect-square overflow-hidden rounded-lg bg-[#201b30]">
                                                            {artwork ? (
                                                                <img
                                                                    src={artwork}
                                                                    alt={`${track.title} cover`}
                                                                    loading="lazy"
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full items-center justify-center">
                                                                    <Music2 size={28} className="text-purple-400" />
                                                                </div>
                                                            )}
                                                        </div>

                                                        <p className="mt-2 truncate text-xs font-bold text-white">
                                                            {track.title}
                                                        </p>

                                                        <p className="mt-1 truncate text-[10px] text-gray-400">
                                                            {track.artist || 'Unknown Artist'}
                                                        </p>
                                                    </button>
                                                );
                                            })}
                                            {visibleRecentReleaseCount < recentReleaseTracks.length && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setVisibleRecentReleaseCount((previous) => previous + 10)
                                                    }
                                                    aria-label="Load more songs"
                                                    className="text-purple-300 animate-[softZoom_1.5s_ease-in-out_infinite]"
                                                >
                                                    <CirclePlus
                                                        size={24}
                                                        className="animate-[softZoom_1.5s_ease-in-out_infinite] text-purple-300"
                                                    />
                                                </button>
                                            )}
                                        </div>


                                    </>
                                )}
                            </div>
                        )}

                        {/* Mobile 3D Circular Music Categories */}
                        <div className="xl:hidden mt-5">
                            <div
                                ref={categoryScrollRef}
                                className="mobile-category-carousel"
                            >
                                <div className="mobile-category-ring">
                                    {[
                                        {
                                            name: 'Bollywood',
                                            sub: 'Hindi Hits',
                                            id: 'bollywood-section',
                                            color: 'from-purple-700 to-fuchsia-800'
                                        },

                                        {
                                            name: 'Hindi Music',
                                            sub: 'Hindi Songs',
                                            id: 'hindi-section',
                                            color: 'from-amber-700 to-orange-800'
                                        },

                                        {
                                            name: 'K-Pop Zone',
                                            sub: 'Asian Music',
                                            id: 'kpop-section',
                                            color: 'from-fuchsia-700 to-pink-800'
                                        },
                                        {
                                            name: 'Ollywood',
                                            sub: 'Odia Hits',
                                            id: 'ollywood-section',
                                            color: 'from-emerald-700 to-teal-800'
                                        },
                                        {
                                            name: 'SouthIndian',
                                            sub: 'South Indian Hits',
                                            id: 'southIndian-section',
                                            color: 'from-blue-700 to-indigo-800'
                                        },
                                        {
                                            name: 'Punjabi',
                                            sub: 'Punjabi Beats',
                                            id: 'punjabi-section',
                                            color: 'from-orange-700 to-amber-800'
                                        },
                                        {
                                            name: 'Sambalpuri',
                                            sub: 'Folk Music',
                                            id: 'sambalpuri-section',
                                            color: 'from-pink-700 to-rose-800'
                                        },
                                        {
                                            name: 'Bhojpuri',
                                            sub: 'Bhojpuri Hits',
                                            id: 'bhojpuri-section',
                                            color: 'from-blue-700 to-red-800'
                                        },
                                        {
                                            name: 'Devotional',
                                            sub: 'Bhajan',
                                            id: 'bhajan-section',
                                            color: 'from-cyan-700 to-blue-800'
                                        },
                                    ].map((category, index) => (
                                        <a
                                            key={category.id}
                                            data-category-card
                                            data-category-index={index}
                                            onClick={(event) => {
                                                event.preventDefault();

                                                const scrollArea = document.querySelector('.sonexa-scroll-area');
                                                const target = document.getElementById(category.id);

                                                if (scrollArea && target) {
                                                    const top =
                                                        target.getBoundingClientRect().top -
                                                        scrollArea.getBoundingClientRect().top +
                                                        scrollArea.scrollTop;

                                                    scrollArea.scrollTo({
                                                        top: top - 20,
                                                        behavior: 'smooth',
                                                    });
                                                }
                                            }}
                                            className={`mobile-category-ring-card group flex flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br ${category.color} p-5`}
                                        >
                                            <span className="text-[16px] font-bold text-white text-center">
                                                {category.name}
                                            </span>

                                            <span className="relative flex items-center justify-center text-[13px] text-gray-300 text-center">
                                                {category.sub}
                                                <span className="absolute right-0 text-fuchsia-300">↗</span>
                                            </span>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Loading state */}
                        {isLoading && (
                            <div className="flex items-center gap-3 rounded-xl border border-purple-400/10 bg-white/[0.03] p-4 text-sm text-gray-300">
                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-purple-400 border-t-transparent" />
                                Loading trending music...
                            </div>
                        )}

                        {/* API error */}
                        {apiError && (
                            <div
                                className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
                                role="alert"
                            >
                                {apiError}
                            </div>
                        )}
                        {/* Hindi Music - JioSaavn */}
                        {renderRegionalSection(
                            '🎵 Hindi Music',
                            'hindi',
                            hindiTracks
                        )}
                        {/* Bhajan Music */}
                        {renderRegionalSection(
                            '🙏 Bhajan & Devotional',
                            'bhajan',
                            bhajanTracks
                        )}
                        {/* Ollywood Music */}
                        {renderRegionalSection(
                            '🎬 Ollywood Hits',
                            'ollywood',
                            ollywoodTracks
                        )}
                        {/* Sambalpuri Music */}
                        {renderRegionalSection(
                            '💃 Sambalpuri Hits',
                            'sambalpuri',
                            sambalpuriTracks
                        )}
                        {/* Bhojpuri Music */}
                        {renderRegionalSection(
                            '🎵 Bhojpuri Hits',
                            'bhojpuri',
                            bhojpuriTracks
                        )}
                        {/* Punjabi Music */}
                        {renderRegionalSection(
                            '🎧 Punjabi Hits',
                            'punjabi',
                            punjabiTracks
                        )}
                        {/* Bollywood Music */}
                        {renderRegionalSection(
                            '🇮🇳 Bollywood Hits',
                            'bollywood',
                            bollywoodTracks
                        )}
                        {/* South Indian Music */}
                        {renderRegionalSection(
                            '🎬 South Indian Hits',
                            'southIndian',
                            southIndianTracks
                        )}
                        {/* K-Pop Zone - Existing Regional Music Renderer */}
                        {renderRegionalSection(
                            `🌏K-Pop Zone - ${selectedKPopLanguage}`,
                            'kpop',
                            kPopTracks
                        )}
                        {/* Trending Section  */}
                        <section className="sonexa-book-page sonexa-trending-section">
                            {!showAllTrending ? (
                                <>
                                    {/* Trending for you heading */}
                                    <div className="mb-3 flex items-center justify-between">
                                        <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
                                            <Flame
                                                className="text-fuchsia-400"
                                                size={23}
                                            />
                                            Trending for you
                                        </h2>

                                        <button
                                            type="button"
                                            onClick={() => setShowAllTrending(true)}
                                            className="cursor-pointer text-xs font-semibold text-gray-400 transition hover:text-fuchsia-400"
                                        >
                                            See All ›
                                        </button>
                                    </div>

                                    {/* Featured trending cards */}
                                    {trendingCards.length > 0 ? (
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                                            {trendingCards.map((card) => (
                                                <button
                                                    key={card.id}
                                                    type="button"
                                                    onClick={() => onSelectCard(card)}
                                                    className="group min-w-0 text-left"
                                                >
                                                    <div className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#201b30]">
                                                        <img
                                                            src={card.image}
                                                            alt={`${card.title} cover`}
                                                            loading="lazy"
                                                            onClick={(event) => {
                                                                event.stopPropagation();
                                                                onSelectCard(card);
                                                                onOpenMobilePlayer();
                                                            }}
                                                            className="h-full w-full cursor-pointer object-cover transition duration-500 group-hover:scale-110"
                                                        />

                                                        <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white shadow-lg transition group-hover:bg-purple-500">
                                                            <Play
                                                                size={15}
                                                                fill="currentColor"
                                                            />
                                                        </span>
                                                    </div>

                                                    <span className="mt-2 block truncate text-xs font-bold text-gray-100">
                                                        {card.title}
                                                    </span>

                                                    <span className="mt-1 block truncate text-[11px] text-gray-400">
                                                        {card.description}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4 text-sm text-gray-400">
                                            {isLoading
                                                ? 'Loading trending songs...'
                                                : 'No featured trending cards available.'}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <>
                                    {/* All Trending Songs */}
                                    <div className="mb-5 flex items-center justify-between">
                                        <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
                                            <Flame
                                                className="text-fuchsia-400"
                                                size={23}
                                            />
                                            All Trending Songs
                                        </h2>

                                        <button
                                            type="button"
                                            onClick={() => setShowAllTrending(false)}
                                            className="text-xs cursor-pointer font-semibold text-gray-400 transition hover:text-fuchsia-400"
                                        >
                                            Show Less ↑
                                        </button>
                                    </div>

                                    {/* Language filters */}
                                    <div className="mb-5 flex flex-wrap gap-4">
                                        {(
                                            [
                                                'All',
                                                'English',
                                                'Hindi',
                                                'Tamil',
                                                'Telugu',
                                                'Malayalam',
                                                'Kannada',
                                                'Punjabi',
                                                'Odia',
                                                'Sambalpuri',
                                            ] as const
                                        ).map((language) => (
                                            <button
                                                key={language}
                                                type="button"
                                                onClick={() => {
                                                    setVisibleLanguageCount(10);
                                                    onSelectTrendingLanguage(language);
                                                }}
                                                className={`rounded-full cursor-pointer border px-3 py-2  text-xs font-semibold transition ${selectedTrendingLanguage === language
                                                    ? 'border-purple-400 bg-purple-600 text-white'
                                                    : 'border-white/10 bg-white/[0.04] text-gray-300 hover:border-purple-400/50 hover:text-white'
                                                    }`}
                                            >
                                                {language}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Loading */}
                                    {loadingLanguageTracks ? (
                                        <div className="rounded-xl bg-white/[0.04] p-5 text-center text-sm text-gray-400">
                                            Loading {selectedTrendingLanguage} songs...
                                        </div>
                                    ) : visibleTrendingTracks.length === 0 ? (
                                        <div className="rounded-xl bg-white/[0.04] p-5 text-center text-sm text-gray-400">
                                            {selectedTrendingLanguage === 'All'
                                                ? 'No trending songs available yet.'
                                                : `No ${selectedTrendingLanguage} songs found. Try another language.`}
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                                            {visibleTrendingTracks.map((track) => {
                                                const artwork = getArtworkUrl(track.artwork);

                                                return (
                                                    <button
                                                        key={track.id}
                                                        type="button"
                                                        // onClick={() => onPlayTrack(track)}
                                                        onClick={() => onPlayTrack(track, languageFilteredTracks)}
                                                        className="group min-w-0 text-left cursor-pointer"
                                                        title={`Play ${track.title}`}
                                                    >
                                                        <div className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-[#201b30]">
                                                            {artwork ? (
                                                                <img
                                                                    src={artwork}
                                                                    alt={`${track.title} cover`}
                                                                    loading="lazy"
                                                                    onClick={(event) => {
                                                                        event.stopPropagation();
                                                                        onPlayTrack(track, languageFilteredTracks);
                                                                        onOpenMobilePlayer();
                                                                    }}
                                                                    className="h-full w-full cursor-pointer object-cover transition duration-300 group-hover:scale-105"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full items-center justify-center">
                                                                    <Music2
                                                                        size={35}
                                                                        className="text-purple-400"
                                                                    />
                                                                </div>
                                                            )}

                                                            <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-purple-600 text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                                                                <Play
                                                                    size={16}
                                                                    fill="currentColor"
                                                                />
                                                            </span>
                                                        </div>

                                                        <p className="mt-2 truncate text-xs font-bold text-white">
                                                            {track.title}
                                                        </p>

                                                        <p className="mt-1 truncate text-[11px] text-gray-400">
                                                            {track.user?.name ||
                                                                track.user?.handle ||
                                                                'Audius Artist'}
                                                        </p>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Error */}
                                    {trendingLoadError && (
                                        <p
                                            className="mt-4 text-sm text-red-300"
                                            role="alert"
                                        >
                                            {trendingLoadError}
                                        </p>
                                    )}

                                    {/* Load More */}
                                    <div className="mt-6 flex justify-center">
                                        {selectedTrendingLanguage === 'All' ? (
                                            hasMoreTrending ? (
                                                <button
                                                    type="button"
                                                    onClick={onLoadMoreTrending}
                                                    disabled={isLoadingMoreTrending}
                                                    className="rounded-full cursor-pointer border border-purple-400/30 bg-purple-500/15 px-6 py-2.5 text-sm font-semibold text-purple-200 transition hover:bg-purple-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {isLoadingMoreTrending
                                                        ? 'Loading...'
                                                        : 'Load More Songs'}
                                                </button>
                                            ) : (
                                                <p className="text-xs text-gray-500">
                                                    You've reached the end of trending songs.
                                                </p>
                                            )
                                        ) : (
                                            visibleLanguageCount < languageFilteredTracks.length && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setVisibleLanguageCount(
                                                            (previous) => previous + 10
                                                        )
                                                    }
                                                    className="rounded-full cursor-pointer border border-purple-400/30 bg-purple-500/15 px-6 py-2.5 text-sm font-semibold text-purple-200 transition hover:bg-purple-500/25"
                                                >
                                                    Load More Songs
                                                </button>
                                            )
                                        )}
                                    </div>
                                </>
                            )}
                        </section>
                    </div>

                    {/* Right Music Discovery Panel */}
                    <aside className="hidden mt-2 w-[245px] shrink-0 flex-col self-start rounded-2xl border border-purple-300/15 bg-gradient-to-b from-[#171525] to-[#12111e] p-4 xl:flex">

                        {/* Music Categories */}
                        <div className="mb-4">
                            <div className="mb-1 flex items-center justify-between">
                                <h2 className="flex items-center gap-2 text-base font-bold">
                                    <Music2 size={19} className="text-fuchsia-400" />
                                    Explore Music
                                </h2>
                                <Flame size={17} className="text-fuchsia-400" />
                            </div>

                            <p className="mb-4 text-[11px] text-gray-400">
                                Discover music from different industries
                            </p>
                            <button
                                type="button"
                                onClick={() => setShowRecentReleases((previous) => !previous)}
                                className="mb-3 cursor-pointer flex w-full items-center justify-between rounded-xl border border-fuchsia-400/30 bg-gradient-to-r from-purple-600/30 to-fuchsia-600/20 p-3 text-left transition hover:border-fuchsia-400 hover:shadow-[0_0_15px_rgba(217,70,239,0.2)]"
                            >
                                <div>
                                    <span className="block text-sm font-bold text-white">
                                        ✨ Recent Releases
                                    </span>
                                    <span className="text-[10px] text-gray-300">
                                        Latest songs from all languages
                                    </span>
                                </div>
                                <span className="text-fuchsia-300">↗</span>
                            </button>

                            {/* Recent Releases Song List */}
                            {showRecentReleases && (
                                <div className="mb-4 max-h-[200px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden rounded-xl border border-fuchsia-400/20 bg-black/20 p-2">

                                    {isLoadingRecentReleases ? (
                                        <p className="py-5 text-center text-xs text-gray-400">
                                            Loading recent releases...
                                        </p>
                                    ) : visibleRecentReleaseTracks.length === 0 ? (
                                        <p className="py-5 text-center text-xs text-gray-400">
                                            No recent releases available.
                                        </p>
                                    ) : (
                                        <div className="flex flex-col gap-2">
                                            {visibleRecentReleaseTracks.map((track) => {
                                                const artwork = getArtworkUrl(track.artwork);

                                                return (
                                                    <button
                                                        key={track.id}
                                                        type="button"
                                                        onClick={() =>
                                                            onPlayTrack(track, recentReleaseTracks)
                                                        }
                                                        className="flex cursor-pointer min-w-0 items-center gap-2 rounded-lg p-2 text-left transition hover:bg-purple-500/15"
                                                    >
                                                        {artwork ? (
                                                            <img
                                                                src={artwork}
                                                                alt=""
                                                                className="h-10 w-10 shrink-0 rounded-md object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-purple-900">
                                                                <Music2 size={16} />
                                                            </div>
                                                        )}

                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-[11px] font-semibold text-white">
                                                                {track.title}
                                                            </p>
                                                            <p className="truncate text-[10px] text-gray-400">
                                                                {track.artist || 'Unknown Artist'}
                                                            </p>
                                                        </div>

                                                        <Play size={14} className="shrink-0 text-fuchsia-400" />
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {visibleRecentReleaseCount < recentReleaseTracks.length && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setVisibleRecentReleaseCount((previous) => previous + 10)
                                            }
                                            className="mt-2 w-full cursor-pointer rounded-lg border border-fuchsia-400/30 bg-purple-500/10 px-3 py-2 text-xs font-semibold text-purple-300 shadow-[0_0_8px_rgba(217,70,239,0.15)] transition-all duration-300 animate-pulse hover:scale-[1.03] hover:border-fuchsia-400/70 hover:bg-purple-500/20 hover:shadow-[0_0_18px_rgba(217,70,239,0.45)] active:scale-95"
                                        >
                                            Load More Songs
                                        </button>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-2">
                                {[
                                    { name: 'Hindi Music', sub: 'Hindi Songs', id: 'hindi-section', color: 'from-amber-600/30 to-orange-600/10' },
                                    { name: 'Devotional', sub: 'Bhajan', id: 'bhajan-section', color: 'from-cyan-600/30 to-blue-600/10' },
                                    { name: 'Ollywood', sub: 'Odia Hits', id: 'ollywood-section', color: 'from-emerald-600/30 to-teal-600/10' },
                                    { name: 'Sambalpuri', sub: 'Folk Music', id: 'sambalpuri-section', color: 'from-pink-600/30 to-rose-600/10' },
                                    { name: 'Bhojpuri', sub: 'Bhojpuri Hits', id: 'bhojpuri-section', color: 'from-blue-600/30 to-red-600/10' },
                                    { name: 'Punjabi', sub: 'Punjabi Beats', id: 'punjabi-section', color: 'from-orange-600/30 to-amber-600/10' },
                                    { name: 'Bollywood', sub: 'Hindi Hits', id: 'bollywood-section', color: 'from-purple-600/30 to-fuchsia-600/10' },
                                    { name: 'SouthIndian', sub: 'South Indian Hits', id: 'southIndian-section', color: 'from-blue-600/30 to-indigo-600/10' },
                                    { name: 'K-Pop Zone', sub: 'Asian Music', id: 'kpop-section', color: 'from-fuchsia-600/30 to-pink-600/10' },
                                ].map((category) => (
                                    <a
                                        key={category.id}
                                        href={`#${category.id}`}
                                        className={`group flex min-h-[75px] flex-col justify-between rounded-xl border border-white/10 bg-gradient-to-br ${category.color} p-2.5 transition duration-300 hover:-translate-y-1 hover:border-fuchsia-400/50 hover:shadow-[0_0_15px_rgba(217,70,239,0.15)]`}
                                    >
                                        <span className="text-xs font-bold text-white">
                                            {category.name}
                                        </span>
                                        <span className="flex items-center justify-between text-[9px] text-gray-300">
                                            {category.sub}
                                            <span className="text-fuchsia-300">↗</span>
                                        </span>
                                    </a>
                                ))}
                            </div>
                        </div>

                        {/* Up Next */}
                        <div className="border-t border-white/10 pt-4">
                            <div className="mb-3 flex items-center justify-between">
                                <h3 className="text-sm font-bold">Up Next</h3>
                                <span className="text-[10px] text-purple-300">
                                    {nextTracks.length} tracks
                                </span>
                            </div>

                            <div className="flex flex-col gap-3">
                                {nextTracks.map((track) => {
                                    const artwork = getArtworkUrl(track.artwork);

                                    return (
                                        <button
                                            key={track.id}
                                            type="button"
                                            onClick={() => onPlayTrack(track, upNextSource)}
                                            className="flex cursor-pointer min-w-0 items-center gap-2 text-left transition hover:text-fuchsia-400"
                                        >
                                            {artwork ? (
                                                <img
                                                    src={artwork}
                                                    alt=""
                                                    className="h-9 w-9 shrink-0 rounded-md object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-purple-900">
                                                    <Music2 size={15} />
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-[11px] font-semibold">
                                                    {track.title}
                                                </p>
                                                <p className="truncate text-[10px] text-gray-400">
                                                    {track.user?.name ||
                                                        track.user?.handle ||
                                                        'Audius Artist'}
                                                </p>
                                            </div>

                                            <span className="text-[10px] text-gray-400">
                                                {formatTime(track.duration || 0)}
                                            </span>
                                        </button>
                                    );
                                })}

                                {nextTracks.length === 0 && (
                                    <p className="text-xs text-gray-400">
                                        Play a song to discover what's next.
                                    </p>
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </main>
    );
}