import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import Sidebar from './components/Sidebar';
import HomeContent from './components/HomeContent';
import YourLibrary from './components/YourLibrary';
import LikedSongs from './components/LikedSongs';
import AdminPanel from './components/AdminPanel';
import PlaylistSection from './components/PlaylistSection';
import MusicPlayer from './components/MusicPlayer';
import ArtistsContent from './components/ArtistsContent';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, WifiOff } from 'lucide-react';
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
import {
  searchJioSaavnSongs,
  searchJioSaavnArtists,
  getJioSaavnArtistSongs,
} from './services/jiosaavn';
import { useMusicData } from './hooks/useMusicData';
import { useMusicPlayback } from './hooks/useMusicPlayback';

export default function App() {
  const androidArtistBackHandlerRef = useRef<
    (() => boolean) | null
  >(null);
  const androidPlaylistBackHandlerRef = useRef<
    (() => boolean) | null
  >(null);

  const androidBackPressTimeRef = useRef(0);
  const [showAndroidExitHint, setShowAndroidExitHint] =
    useState(false);
    // Monitor internet connection status.
const [isOffline, setIsOffline] = useState(!navigator.onLine);

useEffect(() => {
  const handleOnline = () => {
    setIsOffline(false);
  };

  const handleOffline = () => {
    setIsOffline(true);
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}, []);
  // Automatically hide Android exit hint after 2 seconds.
  useEffect(() => {
    if (!showAndroidExitHint) return;

    const timeoutId = window.setTimeout(() => {
      setShowAndroidExitHint(false);
    }, 2000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [showAndroidExitHint]);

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
  } = useMusicPlayer();

  const {
    likedTracks,
    toggleLike,
    isLiked,
  } = useLikedSongs();

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [voiceSearchQuery, setVoiceSearchQuery] = useState('');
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
      ...kPopTracks,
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
    kPopTracks,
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
  const speakVoiceResponseRef = useRef<
    (message: string) => Promise<void>
  >(async () => { });

  const speakVoiceResponse = (message: string) => {
    void speakVoiceResponseRef.current(message);
  };

  const handleVoiceCommand = async (command: string) => {
    try {
      const cleanedCommand = command
        .trim()
        .replace(/^hello[\s,.!?]+sonexa[\s,.!?]*/i, '')
        .replace(/^hello[\s,.!?]*/i, '')
        .trim();

      if (!cleanedCommand) {
        speakVoiceResponse('What music would you like to play, Master?');
        return;
      }

      const normalizedCommand = cleanedCommand
        .toLowerCase()
        .replace(/[.!?,]+$/g, '')
        .trim();

      // Play / Resume
      if (/^(please\s+)?(play|resume|continue)(\s+music)?$/.test(normalizedCommand)) {
        if (!selectedTrack) {
          speakVoiceResponse('Please select a song first, Master.');
          return;
        }

        setPlaybackAction((previous) => ({
          id: (previous?.id ?? 0) + 1,
          action: 'play',
        }));

        speakVoiceResponse('Playing music, Master.');
        return;
      }

      // Pause
      if (/^(please\s+)?pause(\s+music)?$/.test(normalizedCommand)) {
        if (selectedTrack) {
          setPlaybackAction((previous) => ({
            id: (previous?.id ?? 0) + 1,
            action: 'pause',
          }));
        }
        speakVoiceResponse('Music paused, Master.');
        return;
      }

      // Next song
      if (/^(please\s+)?(next|next song|skip|skip song)$/.test(normalizedCommand)) {
        handleNextTrack(false);
        speakVoiceResponse('Playing the next song, Master.');
        return;
      }

      // Previous song
      if (/^(please\s+)?(previous|previous song|last song|go back)$/.test(normalizedCommand)) {
        handlePreviousTrack();
        speakVoiceResponse('Playing the previous song, Master.');
        return;
      }

      // Stop music
      if (/^(please\s+)?(stop|stop music|stop playing)$/.test(normalizedCommand)) {
        if (selectedTrack) {
          setPlaybackAction((previous) => ({
            id: (previous?.id ?? 0) + 1,
            action: 'stop',
          }));
        }

        speakVoiceResponse('Music stopped, Master.');
        return;
      }

      // Existing artist search
      const artistMatch = cleanedCommand.match(
        /^(?:please\s+)?(?:play\s+)?(?:all\s+)?(?:songs?|music)\s+by\s+(.+)$/i
      );

      const query = artistMatch
        ? artistMatch[1].trim()
        : cleanedCommand
          .replace(/^(please\s+)?(can you\s+)?(play|search for|search|find)\s+/i, '')
          .replace(/\s+(music|songs?)$/i, '')
          .trim();

      if (!query) {
        speakVoiceResponse('What music would you like to search, Master?');
        return;
      }

      setVoiceSearchQuery(query);

      let results;

      if (artistMatch) {
        const artists = await searchJioSaavnArtists(query, 5);

        if (artists.length === 0) {
          speakVoiceResponse(`I couldn't find ${query}, Master.`);
          return;
        }

        const artistSongs = await getJioSaavnArtistSongs(
          artists[0].id,
          30,
          0
        );

        results = artistSongs.songs;
      } else {
        results = await searchJioSaavnSongs(query, 30, 0);
      }

      if (!results.length) {
        speakVoiceResponse(`Sorry, Master. No songs found for ${query}.`);
        return;
      }

      playTrack(results[0], results);

      speakVoiceResponse(
        `Playing ${results[0].title || query}, Master.`
      );
    } catch (error) {
      console.error('Sonexa voice command error:', error);
      speakVoiceResponse('Sorry, Master. Unable to process that command right now.');
    }
  };

  // Initialize Sonexa voice assistant
  const {
    isListening,
    isSupported,
    startListening,
    stopListening,
    speak,
  } = useVoiceAssistant({ onCommand: handleVoiceCommand });
  speakVoiceResponseRef.current = speak;

  // Tracks displayed on the left and right of the mobile carousel.
  const playerQueue = playbackQueue?.length
    ? playbackQueue
    : allTracks;
  const handleNativeTrackChanged = (mediaId: string) => {
    const changedTrack = playerQueue.find(
      (item) => item.id === mediaId
    );

    if (!changedTrack || changedTrack.id === selectedTrack?.id) {
      return;
    }

    setSelectedTrack(changedTrack);

    setPlayHistory((previous) => {
      const updatedHistory = previous.slice(0, historyIndex + 1);

      if (updatedHistory[updatedHistory.length - 1] === mediaId) {
        return previous;
      }

      return [...updatedHistory, mediaId];
    });

    setHistoryIndex((previous) => previous + 1);
  };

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

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isActive = true;
    let backButtonListener:
      | { remove: () => Promise<void> }
      | undefined;

    const registerBackButtonListener = async () => {
      const listener = await CapacitorApp.addListener(
        'backButton',
        () => {
          // 1. Close the mobile menu first.
          if (isMobileMenuOpen) {
            androidBackPressTimeRef.current = 0;
            setIsMobileMenuOpen(false);
            return;
          }

          // 2. Close the full-screen player.
          if (isMobilePlayerOpen) {
            androidBackPressTimeRef.current = 0;
            setIsMobilePlayerOpen(false);
            return;
          }

          // 3. Return from Artist Details to Artists list.
          if (
            showArtists &&
            androidArtistBackHandlerRef.current?.()
          ) {
            androidBackPressTimeRef.current = 0;
            return;
          }

          // 4. Return from an open playlist to the playlist list.
          if (
            showPlaylists &&
            androidPlaylistBackHandlerRef.current?.()
          ) {
            androidBackPressTimeRef.current = 0;
            return;
          }

          // 5. Return from other sections to Home.
          const isOnSubPage =
            showLibrary ||
            showPlaylists ||
            showLikedSongs ||
            showArtists ||
            showAdminPanel ||
            focusSearch;

          if (isOnSubPage) {
            androidBackPressTimeRef.current = 0;
            handleBackHome();
            return;
          }

          // 6. On Home, require two Back presses to exit.
          const now = Date.now();

          if (now - androidBackPressTimeRef.current < 2000) {
            void CapacitorApp.exitApp();
            return;
          }

          androidBackPressTimeRef.current = now;
          setShowAndroidExitHint(true);
        }
      );

      if (!isActive) {
        void listener.remove();
        return;
      }

      backButtonListener = listener;
    };

    void registerBackButtonListener();

    return () => {
      isActive = false;

      if (backButtonListener) {
        void backButtonListener.remove();
      }
    };
  }, [
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isMobilePlayerOpen,
    setIsMobilePlayerOpen,
    showArtists,
    showLibrary,
    showPlaylists,
    showLikedSongs,
    showAdminPanel,
    focusSearch,
    handleBackHome,
  ]);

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
              onRegisterAndroidBackHandler={(handler) => {
                androidArtistBackHandlerRef.current = handler;
              }}
            />
          ) : showPlaylists ? (
            /* Playlist Section */
            <PlaylistSection
              onPlayTrack={playTrack}
              activeTrackId={selectedTrack?.id ?? null}
              isPlaying={isPlaying}
              onBackHome={handleBackHome}
              onRegisterAndroidBackHandler={(handler) => {
                androidPlaylistBackHandlerRef.current = handler;
              }}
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
              voiceSearchQuery={voiceSearchQuery}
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
            playbackQueue={playbackQueue?.length ? playbackQueue : allTracks}
            playbackCommand={playbackCommand}
            playbackAction={playbackAction}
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
            onNativeTrackChanged={handleNativeTrackChanged}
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

      {/* Android double-back exit hint */}
      <AnimatePresence>
        {showAndroidExitHint && Capacitor.isNativePlatform() && (
          <motion.div
            initial={{ opacity: 0, y: 30, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed bottom-24 left-1/2 z-[9999] flex w-max max-w-[90vw] items-center gap-3 rounded-2xl border border-purple-300/20 bg-gradient-to-r from-[#21133b] via-[#302052] to-[#21133b] px-4 py-3 shadow-[0_8px_35px_rgba(139,92,246,0.3)] backdrop-blur-xl"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/25 text-purple-300">
              <LogOut size={20} strokeWidth={2.2} />
            </div>

            <div className="min-w-0">
              <p className="whitespace-nowrap text-[12px] font-bold text-white">
                Press back again to exit
              </p>

              <p className="mt-0.5 text-[8px] text-purple-200/75">
                Sonexa Music · Tap back once more
              </p>
            </div>

          <div className="ml-1 h-2 w-2 shrink-0 rounded-full bg-purple-400 shadow-[0_0_10px_rgba(192,132,252,0.8)]" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>

    {/* Full-screen offline page */}
    {isOffline && (
      <div className="fixed inset-0 z-[99999] flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090914] px-6 text-center text-white">
        <div className="mb-8 flex h-28 w-28 items-center justify-center rounded-full border border-purple-400/20 bg-purple-500/10 shadow-[0_0_60px_rgba(139,92,246,0.15)]">
          <WifiOff size={52} className="text-purple-400" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          You're Offline
        </h1>

        <p className="mt-4 max-w-sm text-sm leading-6 text-gray-400">
          No internet connection. Please check your network
          and try again.
        </p>

        <div className="mt-8 flex items-center gap-2 rounded-full border border-red-400/20 bg-red-500/10 px-5 py-3">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
          <span className="text-xs font-semibold text-red-300">
            No Internet Connection
          </span>
        </div>

        <p className="mt-8 text-xs text-gray-500">
          Sonexa Music · Waiting for connection...
        </p>
      </div>
    )}
  </>
);
}