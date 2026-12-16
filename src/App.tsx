import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import Sidebar from './components/Sidebar';
import HomeContent from './components/HomeContent';
import YourLibrary from './components/YourLibrary';
import LikedSongs from './components/LikedSongs';
import AdminPanel from './components/AdminPanel';
import PlaylistSection from './components/PlaylistSection';
import MusicPlayer from './components/MusicPlayer';
import ArtistsContent from './components/ArtistsContent';
import SplashScreen from './components/SplashScreen';

import {
  useSupabaseMusic,
  toSonexaTrack,
} from './hooks/useSupabaseMusic';
import { useAdminAuth } from './hooks/useAdminAuth';
import { useAppNavigation } from './hooks/useAppNavigation';
import { musicSections, type MusicCardData } from './data';

import {
  getArtworkUrl,
  type AudiusTrack,
} from './services/audius';

import { useMusicPlayer } from './hooks/useMusicPlayer';

import { useLikedSongs } from './hooks/useLikedSongs';
import { useVoiceAssistant } from './hooks/useVoiceAssistant';
import { useMusicData } from './hooks/useMusicData';
import { useMusicPlayback } from './hooks/useMusicPlayback';

export default function App() {
  
// Sonexa startup splash screen - once per browser session
const [showSplash, setShowSplash] = useState(() => {
    try {
        return sessionStorage.getItem('sonexa_splash_shown') !== 'true';
    } catch {
        return true;
    }
});

const handleSplashComplete = useCallback(() => {
    try {
        sessionStorage.setItem('sonexa_splash_shown', 'true');
    } catch {
        // Continue even if session storage is unavailable.
    }

    setShowSplash(false);
}, []);

  // Music data and API management
  const {
    trendingTracks,
    isLoadingMoreTrending,
    hasMoreTrending,
    trendingLoadError,
    // K-Pop Zone
    selectedKPopLanguage,
    kPopTracks,
    isLoadingKPop,
    isLoadingMoreKPop,
    hasMoreKPop,
    handleSelectKPopLanguage,
    handleLoadMoreKPop,
    bollywoodTracks,
    hindiTracks,
    hasMoreHindi,
    hasMorePunjabi,
    southIndianTracks,
    punjabiTracks,
    ollywoodTracks,
    sambalpuriTracks,
    bhojpuriTracks,
    bhajanTracks,
    selectedTrendingLanguage,
    languageTrendingTracks,
    loadingLanguageTracks,
    handleSelectTrendingLanguage,
    loadingCategory,
    loadedMoreCategories,
    hasMoreRegional,
    hasMoreOdia,
    hasMoreSambalpuri,
    hasMoreBhojpuri,
    hasMoreBhajan,
    handleLoadMoreCategory,
    recentReleaseTracks,
    isLoadingRecentReleases,
    isLoading,
    apiError,
    handleLoadMoreTrending,
  } = useMusicData();

  const {
    isPlaying,
    setIsPlaying,
    playbackCommand,
    setPlaybackCommand,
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
  } = useMusicPlayer();

  const {
    likedTracks,
    toggleLike,
    isLiked,
  } = useLikedSongs();

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminMessage, setAdminMessage] = useState('');
  const [adminError, setAdminError] = useState('');

  const {
    user,
    isAdmin,
    authChecking,
    email,
    password,
    setEmail,
    setPassword,
    handleAdminLogin,
    handleAdminLogout,
  } = useAdminAuth({
    setAdminLoading,
    setAdminMessage,
    setAdminError,
    setShowAdminPanel,
  });
 
  const {
    supabaseSongs,
    libraryLoading,
    compressionProgress,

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
  } = useSupabaseMusic({
    isAdmin,
    selectedTrack,
    setSelectedTrack,
    setAdminLoading,
    setAdminMessage,
    setAdminError,
  });
 // Calculate startup progress from actual initialization states.
  const startupTasks = [
    !isLoading,
    !libraryLoading,
    !authChecking,
  ];

  const completedStartupTasks = startupTasks.filter(
    Boolean
  ).length;

  const loadingProgress = Math.round(
    (completedStartupTasks / startupTasks.length) * 100
  );

  const isAppReady = startupTasks.every(Boolean);
  const {
    showLibrary,
    showPlaylists,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    showLikedSongs,
    setShowLikedSongs,
    showArtists,
    focusSearch,
    setFocusSearch,
    handleHomeClick,
    handleLibraryClick,
    handleBackHome,
    handlePlaylistsClick,
    handleAdminClick,
    handleSearchClick,
    handleArtistsClick,
    handleLikedSongsClick,
  } = useAppNavigation({
    setAdminError,
    setAdminMessage,
    setShowAdminPanel,
    fetchSupabaseSongs,
  });
  // Published songs converted into player-compatible tracks.
  const uploadedTracks = useMemo(
    () =>
      supabaseSongs
        .filter((song) => song.is_published)
        .map(toSonexaTrack),
    [supabaseSongs]
  );

  // Combine all available tracks for next/previous playback.
  const allTracks = useMemo(() => {
    const combined: AudiusTrack[] = [
      ...trendingTracks,
      ...bollywoodTracks,
      ...hindiTracks,
      ...southIndianTracks,
      ...punjabiTracks,
      ...ollywoodTracks,
      ...sambalpuriTracks,
      ...bhojpuriTracks,
      ...bhajanTracks,
      ...uploadedTracks,
    ];

    return Array.from(
      new Map(combined.map((track) => [track.id, track])).values()
    );
  }, [
    trendingTracks,
    bollywoodTracks,
    hindiTracks,
    southIndianTracks,
    punjabiTracks,
    ollywoodTracks,
    sambalpuriTracks,
    bhojpuriTracks,
    bhajanTracks,
    uploadedTracks,
  ]);

  const {
    playTrack,
    handleNextTrack,
    handleTrackEnded,
    handlePreviousTrack,
  } = useMusicPlayback({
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
  });

  // Sonexa voice response

  const speakVoiceResponse = (message: string) => {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();

    const femaleVoice = voices.find((voice) =>
      /female|zira|samantha|susan|karen|aria/i.test(voice.name)
    );

    if (femaleVoice) {
      utterance.voice = femaleVoice;
    }

    window.speechSynthesis.speak(utterance);
  };

  const handleVoiceCommand = (command: string) => {
    try {
      const query = command
        .trim()
        .replace(/^hello[\s,.!?]+sonexa[\s,.!?]*/i, '')
        .replace(/^hello[\s,.!?]*/i, '')
        .replace(
          /^(please\s+)?(can you\s+)?(play|search for|search|find)\s+/i,
          ''
        )
        .replace(/\s+(music|songs?)$/i, '')
        .trim();
      if (!query) {
        speakVoiceResponse('What music would you like to search, Master?');
        return;
      }

      console.log('Sonexa voice command:', command);
      console.log('JioSaavn search query:', query);

      const jioSaavnSearchUrl =
        `https://www.jiosaavn.com/search/song/${encodeURIComponent(query)}`;

      window.open(
        jioSaavnSearchUrl,
        '_blank',
        'noopener,noreferrer'
      );

      speakVoiceResponse(`Opening ${query} on JioSaavn, Master.`);
    } catch (error) {
      console.error('JioSaavn voice search error:', error);
      speakVoiceResponse('Sorry, Master. Unable to open JioSaavn.');
    }
  };


  // Initialize Sonexa voice assistant
  const {
    isListening,
    isSupported,
    startListening,
    stopListening,
  } = useVoiceAssistant({
    onCommand: (command) => {
      void handleVoiceCommand(command);
    },
  });

  // Tracks displayed on the left and right of the mobile carousel.
  const playerQueue = playbackQueue?.length
    ? playbackQueue
    : allTracks;

  const currentQueueIndex = playerQueue.findIndex(
    (item) => item.id === selectedTrack?.id
  );

  const previousCarouselTrack =
    currentQueueIndex >= 0 && playerQueue.length > 1
      ? playerQueue[
      (currentQueueIndex - 1 + playerQueue.length) %
      playerQueue.length
      ]
      : null;

  const nextCarouselTrack =
    currentQueueIndex >= 0 && playerQueue.length > 1
      ? playerQueue[
      (currentQueueIndex + 1) % playerQueue.length
      ]
      : null;

  useEffect(() => {
    if (showAdminPanel && isAdmin) {
      void fetchStorageUsage();
    }
  }, [showAdminPanel, isAdmin, fetchStorageUsage]);

  // Load Supabase songs when the app starts.
  useEffect(() => {
    void fetchSupabaseSongs();
  }, [fetchSupabaseSongs]);

  // Keep only the first 10 songs in the featured section.
  const audiusCards: MusicCardData[] = trendingTracks
    .slice(0, 10)
    .map((track, index) => ({
      id: index + 1,
      title: track.title,
      image:
        getArtworkUrl(track.artwork) ||
        '/assets/card1img.jpeg',
      description:
        track.user?.name ||
        track.user?.handle ||
        'Audius Artist',
      audiusTrackId: track.id,
    }));
  // Update the existing music sections with Audius trending cards.
  const updatedMusicSections = musicSections.map((section) =>
    section.title === 'Trending now near you'
      ? {
        ...section,
        cards: audiusCards,
      }
      : section
  );

  // Select a featured card.
  const handleSelectCard = (card: MusicCardData) => {

    if (card.audiusTrackId) {
      const track = allTracks.find(
        (item) => item.id === card.audiusTrackId
      );

      if (track) {
        playTrack(track);
      }
    }
  };

  // Main application layout.
  return (
    <>
    <div
      id="home"
      className="flex h-screen min-h-0 w-full overflow-hidden bg-[#090914] text-white"
    >
      <Sidebar
        onSearchClick={handleSearchClick}
        onAdminClick={handleAdminClick}
        onHomeClick={handleHomeClick}
        onLibraryClick={handleLibraryClick}
        onPlaylistsClick={handlePlaylistsClick}
        onArtistsClick={handleArtistsClick}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        likedTracks={likedTracks}
        onPlayLikedTrack={playTrack}
        activePage={
          showLibrary
            ? 'Your Library'
            : showArtists
              ? 'Artists'
              : showPlaylists
                ? 'Playlists'
                : showAdminPanel
                  ? 'Admin'
                  : focusSearch
                    ? 'Search'
                    : 'Home'
        }
      />

      {/* Main content area with a persistent music player */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden max-[700px]:pb-[68px]">

        {/* Active page */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {showAdminPanel ? (
            <AdminPanel
              authChecking={authChecking}
              compressionProgress={compressionProgress}
              isAdmin={isAdmin}
              isLoggedIn={!!user}
              adminLoading={adminLoading}
              adminMessage={adminMessage}
              adminError={adminError}
              email={email}
              password={password}
              songTitle={songTitle}
              songArtist={songArtist}
              songAlbum={songAlbum}
              songGenre={songGenre}
              audioFile={audioFile}
              coverFile={coverFile}
              songs={supabaseSongs}
              storageFileCount={storageFileCount}
              storageUsedBytes={storageUsedBytes}
              audioFileCount={audioFileCount}
              coverFileCount={coverFileCount}
              audioStorageBytes={audioStorageBytes}
              coverStorageBytes={coverStorageBytes}
              onEmailChange={setEmail}
              onPasswordChange={setPassword}
              onSongTitleChange={setSongTitle}
              onSongArtistChange={setSongArtist}
              onSongAlbumChange={setSongAlbum}
              onSongGenreChange={setSongGenre}
              onAudioFileChange={setAudioFile}
              onCoverFileChange={setCoverFile}
              onLogin={handleAdminLogin}
              onUpload={handleMusicUpload}
              onLogout={handleAdminLogout}
              onRefresh={() => {
                void fetchSupabaseSongs();
                void fetchStorageUsage();
              }}
              onDelete={(song) => void handleDeleteSong(song)}
              onPlay={(song) => playTrack(toSonexaTrack(song))}
              onBackHome={handleHomeClick}
            />
          ) : showArtists ? (
            <ArtistsContent
              tracks={allTracks}
              onPlayTrack={playTrack}
              activeTrackId={selectedTrack?.id ?? null}
              isPlaying={isPlaying}
              onBackHome={handleBackHome}
            />
          ) : showPlaylists ? (
            /* Playlist Section */
            <PlaylistSection
              onPlayTrack={playTrack}
              activeTrackId={selectedTrack?.id ?? null}
              isPlaying={isPlaying}
              onBackHome={handleBackHome}
            />
          ) : showLikedSongs ? (
            <LikedSongs
              tracks={likedTracks}
              onPlayTrack={playTrack}
              onClose={() => setShowLikedSongs(false)}
              activeTrackId={selectedTrack?.id ?? null}
              isPlaying={isPlaying}
            />
          ) : showLibrary ? (
            /* Your Library */
            <YourLibrary
              tracks={uploadedTracks}
              selectedTrack={selectedTrack}
              isPlaying={isPlaying}
              libraryLoading={libraryLoading}
              onRefresh={() => void fetchSupabaseSongs()}
              onPlayTrack={playTrack}
              onTrackEnded={handleTrackEnded}
              onAdminClick={handleAdminClick}
              onBackHome={handleBackHome}
            />
          ) : (
            /* Homepage */
            <HomeContent
              isLoading={isLoading}
              isPlaying={isPlaying}
              apiError={apiError}
              updatedMusicSections={updatedMusicSections}
              selectedTrack={selectedTrack}
              activePlaybackQueue={playbackQueue ?? []}
              trendingTracks={trendingTracks}
              selectedTrendingLanguage={selectedTrendingLanguage}
              languageTrendingTracks={languageTrendingTracks}
              loadingLanguageTracks={loadingLanguageTracks}
              onSelectTrendingLanguage={handleSelectTrendingLanguage}
              isLoadingMoreTrending={isLoadingMoreTrending}
              hasMoreTrending={hasMoreTrending}
              trendingLoadError={trendingLoadError}
              // K-Pop Zone
              selectedKPopLanguage={selectedKPopLanguage}
              kPopTracks={kPopTracks}
              isLoadingKPop={isLoadingKPop}
              isLoadingMoreKPop={isLoadingMoreKPop}
              hasMoreKPop={hasMoreKPop}
              onSelectKPopLanguage={handleSelectKPopLanguage}
              onLoadMoreKPop={handleLoadMoreKPop}
              onLoadMoreTrending={handleLoadMoreTrending}
              bollywoodTracks={bollywoodTracks}
              hindiTracks={hindiTracks}
              southIndianTracks={southIndianTracks}
              punjabiTracks={punjabiTracks}
              ollywoodTracks={ollywoodTracks}
              sambalpuriTracks={sambalpuriTracks}
              bhojpuriTracks={bhojpuriTracks}
              bhajanTracks={bhajanTracks}
              recentReleaseTracks={recentReleaseTracks}
              isLoadingRecentReleases={isLoadingRecentReleases}
              onSelectCard={handleSelectCard}
              onPlayTrack={playTrack}
              focusSearch={focusSearch}
              onSearchFocused={() => setFocusSearch(false)}
              onOpenLikedSongs={handleLikedSongsClick}
              isVoiceListening={isListening}
              isVoiceSupported={isSupported}
              onStartVoice={startListening}
              onStopVoice={stopListening}
              likedTracks={likedTracks}
              onToggleLike={toggleLike}
              loadingCategory={loadingCategory}
              loadedMoreCategories={loadedMoreCategories}
              hasMoreCategory={{
                ...hasMoreRegional,
                hindi: hasMoreHindi,
                punjabi: hasMorePunjabi,
                ollywood: hasMoreOdia,
                sambalpuri: hasMoreSambalpuri,
                bhojpuri: hasMoreBhojpuri,
                bhajan: hasMoreRegional.bhajan || hasMoreBhajan,
              }}
              onLoadMoreCategory={handleLoadMoreCategory}
              onOpenMobilePlayer={() => setIsMobilePlayerOpen(true)}
            />
          )}
        </div>

        {/* Persistent bottom music player */}
        <div className="relative z-50 shrink-0 px-2 pb-2 pt-2">
          <MusicPlayer
            track={selectedTrack}
            playbackCommand={playbackCommand}
            previousTrack={previousCarouselTrack}
            nextTrack={nextCarouselTrack}
            isMobilePlayerOpen={isMobilePlayerOpen}
            setIsMobilePlayerOpen={setIsMobilePlayerOpen}
            isMobileMenuOpen={isMobileMenuOpen}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
            isShuffle={isShuffle}
            onToggleShuffle={() =>
              setIsShuffle((previous) => !previous)
            }
            onNext={() => handleNextTrack(false)}
            onPrevious={handlePreviousTrack}
            isRepeat={isRepeat}
            onToggleRepeat={() =>
              setIsRepeat((previous) => !previous)
            }
            onTrackEnded={handleTrackEnded}
            onPlaybackStateChange={setIsPlaying}
            isLiked={selectedTrack ? isLiked(selectedTrack.id) : false}
            onToggleLike={() => {
              if (selectedTrack) {
                toggleLike(selectedTrack);
              }
            }}
          />
        </div>
      </div>
    </div>
    {/* Sonexa animated splash screen */}
    {showSplash && (
        <SplashScreen
            onComplete={handleSplashComplete}
            progress={loadingProgress}
            isAppReady={isAppReady}
        />
    )}
    </>
  );
}