
import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

interface UseAppNavigationProps {
  setAdminError: Dispatch<SetStateAction<string>>;
  setAdminMessage: Dispatch<SetStateAction<string>>;
  setShowAdminPanel: Dispatch<SetStateAction<boolean>>;
  fetchSupabaseSongs: () => Promise<void>;
}

export function useAppNavigation({
  setAdminError,
  setAdminMessage,
  setShowAdminPanel,
  fetchSupabaseSongs,
}: UseAppNavigationProps) {
  const [showLibrary, setShowLibrary] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLikedSongs, setShowLikedSongs] = useState(false);
  const [showArtists, setShowArtists] = useState(false);
  const [focusSearch, setFocusSearch] = useState(false);

  const handleHomeClick = () => {
    window.history.replaceState(
      null,
      '',
      window.location.pathname + window.location.search
    );

    window.location.reload();
  };

  const handleLibraryClick = async () => {
    setShowAdminPanel(false);
    setShowLibrary(true);
    setShowPlaylists(false);
    setShowArtists(false);
    setFocusSearch(false);

    await fetchSupabaseSongs();
  };

  const handleBackHome = () => {
    setShowLibrary(false);
    setShowPlaylists(false);
    setShowArtists(false);
    setShowLikedSongs(false);
    setShowAdminPanel(false);
    setFocusSearch(false);
    setIsMobileMenuOpen(false);
  };

  const handlePlaylistsClick = () => {
    setShowAdminPanel(false);
    setShowLibrary(false);
    setShowPlaylists(true);
    setShowArtists(false);
    setFocusSearch(false);
  };

  const handleAdminClick = () => {
    setShowAdminPanel(true);
    setShowLibrary(false);
    setShowPlaylists(false);
    setShowArtists(false);
    setFocusSearch(false);
    setAdminError('');
    setAdminMessage('');
  };

  const handleSearchClick = () => {
    setShowAdminPanel(false);
    setShowLibrary(false);
    setShowPlaylists(false);
    setShowArtists(false);
    setFocusSearch(true);
  };

  const handleArtistsClick = () => {
    setShowAdminPanel(false);
    setShowLibrary(false);
    setShowPlaylists(false);
    setShowArtists(true);
    setFocusSearch(false);
  };

  const handleLikedSongsClick = () => {
    setShowAdminPanel(false);
    setShowLibrary(false);
    setShowPlaylists(false);
    setShowArtists(false);
    setShowLikedSongs(true);
    setFocusSearch(false);
    setIsMobileMenuOpen(false);
  };

  return {
    showLibrary,
    setShowLibrary,
    showPlaylists,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    showLikedSongs,
    setShowLikedSongs,
    showArtists,
    setShowArtists,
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
  };
}
