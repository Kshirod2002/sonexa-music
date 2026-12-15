
import {
  Music2,
  Play,
  Pause,
  RefreshCw,
  Library,
  SquareArrowLeft,
} from 'lucide-react';

import type { AudiusTrack } from '../services/audius';
import { getArtworkUrl } from '../services/audius';

type SonexaTrack = AudiusTrack & {
  audio_url?: string;
  artist?: string;
  genre?: string | null;
};

type YourLibraryProps = {
  tracks: SonexaTrack[];
  selectedTrack: SonexaTrack | null;
  isPlaying: boolean;
  libraryLoading: boolean;
  onRefresh: () => void;
  onPlayTrack: (track: SonexaTrack) => void;
  onTrackEnded: () => void;
  onAdminClick: () => void;
  onBackHome: () => void;
};

export default function YourLibrary({
  tracks,
  selectedTrack,
  isPlaying,
  libraryLoading,
  onRefresh,
  onPlayTrack,
  onAdminClick,
  onBackHome,
}: YourLibraryProps) {
  // Remove duplicate songs using their IDs.
  const uniqueTracks = Array.from(
    new Map(tracks.map((track) => [track.id, track])).values()
  );
  return (
    <main className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto bg-[#090914] pb-16">

      {/* Background glow */}
      <div className="pointer-events-none absolute -right-20 top-0 h-80 w-80 rounded-full bg-purple-700/15 blur-[110px]" />

      <div className="relative mx-auto w-full max-w-[1500px] px-4 pb-32 pt-6 sm:px-6 sm:pt-8 md:px-8 md:pb-36 lg:px-10 lg:pt-10">

        <button
          type="button"
          onClick={onBackHome}
          className="fixed bottom-24 left-4 z-[999] inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-gradient-to-r from-purple-600 to-fuchsia-600 px-3 py-3 text-sm font-semibold text-white shadow-[0_5px_25px_rgba(168,85,247,0.4)] backdrop-blur-xl transition hover:scale-105 active:scale-95 min-[701px]:hidden"
        >
          <SquareArrowLeft size={20} strokeWidth={2.2} />
        </button>
        {/* Library Header */}
        <div className="flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-between">

          <div className="w-full md:w-auto">
            <div className="mt-2 flex items-center justify-center gap-3 md:justify-start">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 shadow-lg shadow-purple-900/30">
                <Library size={24} />
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-[3px] text-purple-300">
                  Sonexa Collection
                </p>

                <h1 className="text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                  Your Library
                </h1>
              </div>

            </div>

            <p className="mt-1 text-center text-xs text-gray-400 md:text-left md:text-sm">
              Discover and play all your music in one place.
            </p>
          </div>

          {/* Refresh */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={libraryLoading}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-purple-400/20 bg-purple-500/10 px-3 py-2 text-sm font-semibold text-purple-200 transition hover:bg-purple-500/20 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={libraryLoading ? 'animate-spin' : ''}
            />
            Refresh
          </button>

        </div>

        {/* Song Count */}
        <div className="mb-3 flex items-center gap-2 text-sm text-gray-400">
          <Music2 size={17} className="text-purple-400" />
          {uniqueTracks.length} {uniqueTracks.length === 1 ? 'song' : 'songs'}
        </div>

        {/* Loading */}
        {libraryLoading && uniqueTracks.length === 0 ? (
          <div className="flex min-h-[250px] items-center justify-center">
            <div className="text-center">
              <RefreshCw
                size={30}
                className="mx-auto mb-3 animate-spin text-purple-400"
              />

              <p className="text-sm text-gray-400">
                Loading your music...
              </p>
            </div>
          </div>
        ) : uniqueTracks.length === 0 ? (

          /* Empty Library */
          <div className="flex min-h-[330px] flex-col items-center justify-center rounded-3xl border border-dashed border-purple-400/20 bg-white/[0.025] px-6 text-center">

            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-purple-500/10">
              <Music2 size={35} className="text-purple-400" />
            </div>

            <h2 className="mb-2 text-xl font-bold text-white">
              Your library is empty
            </h2>

            <p className="max-w-md text-sm leading-6 text-gray-400">
              Music will appear here when it becomes available.
              You can also upload new songs from the Admin Panel.
            </p>

            <button
              type="button"
              onClick={onAdminClick}
              className="mt-6 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-900/30 transition hover:scale-[1.02]"
            >
              Open Admin Panel
            </button>

          </div>

        ) : (

          /* All Music Grid */
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">

            {uniqueTracks.map((track) => {
              const artwork = getArtworkUrl(track.artwork);
              const isSelected = selectedTrack?.id === track.id;
              const isActivePlaying = isSelected && isPlaying;

              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  aria-pressed={isSelected}
                  className={`group min-w-0 rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-1 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${isSelected
                    ? 'border-purple-500/60 bg-purple-500/10'
                    : 'border-white/[0.06] bg-white/[0.035]'
                    }`}
                >

                  {/* Artwork */}
                  <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-purple-900 to-[#20112f]">

                    {artwork ? (
                      <img
                        src={artwork}
                        alt={track.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Music2
                          size={42}
                          className="text-purple-300"
                        />
                      </div>
                    )}

                    {/* Hover Play Overlay */}
                    <div
                      className={`cursor-pointer pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/0 transition-all duration-300 group-hover:bg-black/40 group-focus-visible:bg-black/40 ${isSelected ? 'bg-black/30' : ''
                        }`}
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white shadow-[0_5px_25px_rgba(168,85,247,0.5)] transition-all duration-300 ${isSelected
                          ? 'translate-y-0 scale-100 opacity-100 '
                          : 'translate-y-3 scale-75 opacity-0 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100'
                          }`}
                      >
                        {isActivePlaying ? (
                          <Pause
                            size={18}
                            fill="currentColor"
                          />
                        ) : (
                          <Play
                            size={18}
                            fill="currentColor"
                            className="ml-1"
                          />
                        )}
                      </span>
                    </div>

                    {/* Selected Label */}
                    {isSelected && (
                      <span className="absolute bottom-0.5 left-7 z-20 rounded-md bg-purple-600 px-2 py-1 text-[10px] font-bold text-white shadow-lg">
                        SELECTED
                      </span>
                    )}

                  </div>

                  {/* Song Information */}
                  <h3 className="truncate text-center text-sm font-bold text-white">
                    {track.title}
                  </h3>

                  <p className="truncate text-center text-xs text-gray-400">
                    {track.artist ||
                      track.user?.name ||
                      track.user?.handle ||
                      'Unknown Artist'}
                  </p>

                  {track.genre && (
                    <p className="truncate text-center text-[10px] text-purple-300">
                      {track.genre}
                    </p>
                  )}

                </button>
              );
            })}

          </div>
        )}

      </div>
    </main>
  );
}
