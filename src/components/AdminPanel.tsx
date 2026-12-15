
import {
  Music2,
  Upload,
  LogOut,
  Trash2,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  Eye,
  EyeOff,
  SquareArrowLeft,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useState, useEffect } from "react";
import type { FormEvent } from 'react';

export type AdminSong = {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  genre: string | null;
  audio_url: string;
  artwork_url: string | null;
  duration: number | null;
  audio_size_bytes: number | null;
  is_published: boolean;
  created_at: string;
};

type AdminPanelProps = {
  authChecking: boolean;
  isAdmin: boolean;
  isLoggedIn: boolean;
  adminLoading: boolean;
  adminMessage: string;
  adminError: string;

  email: string;
  password: string;
  songTitle: string;
  songArtist: string;
  songAlbum: string;
  songGenre: string;
  compressionProgress: number | null;
  audioFile: File | null;
  coverFile: File | null;

  songs: AdminSong[];

  storageFileCount?: number;
  storageUsedBytes?: number;

  audioFileCount?: number;
  coverFileCount?: number;
  audioStorageBytes?: number;
  coverStorageBytes?: number;

  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSongTitleChange: (value: string) => void;
  onSongArtistChange: (value: string) => void;
  onSongAlbumChange: (value: string) => void;
  onSongGenreChange: (value: string) => void;
  onAudioFileChange: (file: File | null) => void;
  onCoverFileChange: (file: File | null) => void;

  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  onUpload: (event: FormEvent<HTMLFormElement>) => void;
  onLogout: () => void;
  onRefresh: () => void;
  onDelete: (song: AdminSong) => void;
  onPlay: (song: AdminSong) => void;
  onBackHome: () => void;
};

function formatStorage(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

export default function AdminPanel({
  authChecking,
  isAdmin,
  isLoggedIn,
  adminLoading,
  adminMessage,
  adminError,
  email,
  password,
  songTitle,
  songArtist,
  songAlbum,
  songGenre,
  audioFile,
  coverFile,
  compressionProgress,
  songs,
  storageFileCount = 0,
  storageUsedBytes = 0,
  audioFileCount = 0,
  coverFileCount = 0,
  audioStorageBytes = 0,
  coverStorageBytes = 0,
  onEmailChange,
  onPasswordChange,
  onSongTitleChange,
  onSongArtistChange,
  onSongAlbumChange,
  onSongGenreChange,
  onAudioFileChange,
  onCoverFileChange,
  onLogin,
  onUpload,
  onLogout,
  onRefresh,
  onDelete,
  onPlay,
  onBackHome,
}: AdminPanelProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [successModal, setSuccessModal] = useState<{
    type: 'upload' | 'delete';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (adminMessage === 'Music uploaded successfully!') {
      setSuccessModal({
        type: 'upload',
        message: adminMessage,
      });
    } else if (adminMessage === 'Song deleted successfully.') {
      setSuccessModal({
        type: 'delete',
        message: adminMessage,
      });
    }
  }, [adminMessage]);
  // Checking authentication
  if (authChecking) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center bg-[#0b0a14] text-white">
        Checking admin access...
      </main>
    );
  }

  // Admin login screen
  if (!isLoggedIn || !isAdmin) {
    return (
      <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto bg-[#0b0a14] p-5 text-white">
        <form
          onSubmit={onLogin}
          className="w-full max-w-md space-y-5 rounded-2xl border border-purple-300/15 bg-[#151321] p-7 shadow-2xl"
        >
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600">
              <ShieldCheck size={30} />
            </div>

            <h1 className="text-2xl font-bold">
              Sonexa Admin
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Sign in to manage your music library
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Admin Email
            </label>

            <input
              type="email"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              required
              autoComplete="username"
              placeholder="Enter admin email"
              className="w-full rounded-lg border border-white/10 bg-[#0b0a14] p-3 outline-none transition focus:border-purple-500"
            />
          </div>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              className="w-full rounded-lg border border-white/10 bg-[#0b0a14] p-3 pr-12 text-white outline-none transition focus:border-purple-500"
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-white"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {adminError && (
            <p role="alert" className="text-sm text-red-400">
              {adminError}
            </p>
          )}

          <button
            type="submit"
            disabled={adminLoading}
            className="w-full rounded-lg bg-gradient-to-r from-purple-600 to-fuchsia-600 p-3 font-semibold transition hover:brightness-110 disabled:opacity-50"
          >
            {adminLoading ? 'Signing in...' : 'Admin Login'}
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="flex w-full items-center justify-center gap-2 text-sm text-gray-400 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Sonexa Home
          </button>
        </form>
      </main>
    );
  }

  // Supabase Free Plan Storage Limit
  const STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB

  const remainingStorageBytes = Math.max(
    0,
    STORAGE_LIMIT_BYTES - storageUsedBytes
  );

  const storageUsagePercentage = Math.min(
    100,
    (storageUsedBytes / STORAGE_LIMIT_BYTES) * 100
  );

  // Admin dashboard
  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-[#0b0a14] px-5 pb-16 pt-4 text-white sm:px-8 sm:pb-8 sm:pt-3">
      {/* Mobile Back to Home Button */}
      <button
        type="button"
        onClick={onBackHome}
        aria-label="Back to Sonexa Home"
        className="fixed bottom-24 left-4 z-[999] flex h-12 w-12 items-center justify-center rounded-full border border-purple-300/30 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-[0_5px_25px_rgba(168,85,247,0.4)] backdrop-blur-xl transition hover:scale-105 active:scale-95 min-[701px]:hidden"
      >
        <SquareArrowLeft size={20} strokeWidth={2.2} />
      </button>
      <div className="mx-auto w-full max-w-6xl min-w-0 space-y-7 overflow-x-hidden">

        {/* Dashboard Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-purple-400" size={25} />

              <h1 className="text-2xl font-bold sm:text-3xl">
                Music Management
              </h1>
            </div>

            <p className="mt-2 text-sm text-gray-400">
              Upload and manage your Sonexa music library
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/10"
          >
            <LogOut size={17} />
            Sign Out
          </button>
        </header>

        {/* Success Message */}
        {adminMessage &&
          adminMessage !== 'Music uploaded successfully!' &&
          adminMessage !== 'Song deleted successfully.' && (
            <div
              role="status"
              className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400"
            >
              {adminMessage}
            </div>
          )}

        {/* Error Message */}
        {adminError && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
          >
            {adminError}
          </div>
        )}

        {/* Storage Overview */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-purple-300/15 bg-[#151321] p-5">
            <p className="text-sm text-gray-400">Total Storage Used</p>
            <h2 className="mt-2 text-2xl font-bold text-purple-300">
              {formatStorage(storageUsedBytes)}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Audio and artwork files
            </p>
          </div>

          <div className="rounded-2xl border border-purple-300/15 bg-[#151321] p-5">
            <p className="text-sm text-gray-400">Total Storage Files</p>
            <h2 className="mt-2 text-2xl font-bold text-fuchsia-400">
              {storageFileCount}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Files stored in Supabase
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Audio Storage */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-gray-400">Audio Files</p>
            <h3 className="text-2xl font-bold mt-2">
              {audioFileCount}
            </h3>
            <p className="text-sm text-gray-400 mt-1">
              {formatStorage(audioStorageBytes)} used
            </p>
          </div>

          {/* Cover Storage */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-gray-400">Cover Images</p>
            <h3 className="text-2xl font-bold mt-2">
              {coverFileCount}
            </h3>
            <p className="text-sm text-gray-400 mt-1">
              {formatStorage(coverStorageBytes)} used
            </p>
          </div>
        </div>


        {/* Storage Capacity */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-5 mt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">Storage Capacity</h3>
            <span className="text-sm text-gray-400">Free Plan</span>
          </div>

          <div className="flex items-end justify-between mb-2">
            <div>
              <p className="text-2xl font-bold">
                {formatStorage(storageUsedBytes)}
              </p>
              <p className="text-xs text-gray-400">
                of {formatStorage(STORAGE_LIMIT_BYTES)} used
              </p>
            </div>

            <p className="text-sm font-semibold">
              {storageUsagePercentage.toFixed(2)}%
            </p>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-purple-500 transition-all duration-500"
              style={{ width: `${storageUsagePercentage}%` }}
            />
          </div>

          <div className="flex justify-between mt-3 text-sm">
            <span className="text-green-400">
              {formatStorage(remainingStorageBytes)} remaining
            </span>
            <span className="text-gray-400">1 GB total</span>
          </div>
        </div>


        {/* Storage Warning Alerts */}
        {storageUsagePercentage >= 95 ? (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
            <div className="flex items-center gap-2 text-red-400 font-semibold">
              <span>🚨</span>
              Storage Almost Full!
            </div>
            <p className="text-sm text-red-300 mt-2">
              Your Supabase storage is almost full.
              Delete unused files or upgrade your plan.
            </p>
          </div>
        ) : storageUsagePercentage >= 90 ? (
          <div className="mt-4 rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
            <div className="font-semibold text-orange-400">
              ⚠️ Critical Storage Warning
            </div>
            <p className="text-sm text-orange-300 mt-2">
              You have used at least 90% of your storage.
              Consider freeing up space.
            </p>
          </div>
        ) : storageUsagePercentage >= 80 ? (
          <div className="mt-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
            <div className="font-semibold text-yellow-400">
              ⚠️ Storage Getting Full
            </div>
            <p className="text-sm text-yellow-300 mt-2">
              You have used at least 80% of your storage.
              Keep an eye on your remaining space.
            </p>
          </div>
        ) : null}


        {/* Audio Compression Progress */}
        {compressionProgress !== null && (
          <div className="rounded-xl border border-purple-300/20 bg-[#151321] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music2 size={17} className="text-purple-400" />
                <span className="text-sm font-medium text-white">
                  Compressing audio...
                </span>
              </div>

              <span className="text-sm font-bold tabular-nums text-purple-300">
                {compressionProgress}%
              </span>
            </div>

            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Audio compression progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={compressionProgress}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-400 transition-all duration-200"
                style={{ width: `${compressionProgress}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-gray-400">
              Please wait while Sonexa optimizes your audio.
            </p>
          </div>
        )}

        {/* Upload Music Form */}
        <form
          onSubmit={onUpload}
          className="space-y-5 rounded-2xl border border-purple-300/15 bg-[#151321] p-5 sm:p-7"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-600/20 text-purple-300">
              <Upload size={23} />
            </div>

            <div>
              <h2 className="text-xl font-bold">
                Upload New Music
              </h2>

              <p className="text-xs text-gray-400">
                Add songs to your Sonexa library
              </p>
            </div>
          </div>

          {/* Song Information */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Song Title *
              </label>

              <input
                value={songTitle}
                onChange={(event) => onSongTitleChange(event.target.value)}
                required
                placeholder="Enter song title"
                className="w-full rounded-lg border border-white/10 bg-[#0b0a14] p-3 outline-none transition focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Artist *
              </label>

              <input
                value={songArtist}
                onChange={(event) => onSongArtistChange(event.target.value)}
                required
                placeholder="Enter artist name"
                className="w-full rounded-lg border border-white/10 bg-[#0b0a14] p-3 outline-none transition focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Album
              </label>

              <input
                value={songAlbum}
                onChange={(event) => onSongAlbumChange(event.target.value)}
                placeholder="Album name"
                className="w-full rounded-lg border border-white/10 bg-[#0b0a14] p-3 outline-none transition focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Genre
              </label>

              <input
                value={songGenre}
                onChange={(event) => onSongGenreChange(event.target.value)}
                placeholder="Bollywood, Odia, Punjabi..."
                className="w-full rounded-lg border border-white/10 bg-[#0b0a14] p-3 outline-none transition focus:border-purple-500"
              />
            </div>
          </div>

          {/* File Uploads */}
          <div className="grid min-w-0 gap-5 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-2 block text-sm text-gray-300">
                Audio File *
              </label>

              <input
                type="file"
                accept="audio/*"
                required
                onChange={(event) =>
                  onAudioFileChange(event.target.files?.[0] ?? null)
                }
                className="block w-full min-w-0 max-w-full overflow-hidden rounded-lg border border-white/10 bg-[#0b0a14] p-3 text-sm text-gray-300"
              />

              {audioFile && (
                <p className="mt-2 truncate text-xs text-purple-300">
                  {audioFile.name}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-2 block text-sm text-gray-300">
                Album Cover
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={(event) =>
                  onCoverFileChange(event.target.files?.[0] ?? null)
                }
                className="block w-full min-w-0 max-w-full overflow-hidden rounded-lg border border-white/10 bg-[#0b0a14] p-3 text-sm text-gray-300"
              />

              {coverFile && (
                <p className="mt-2 truncate text-xs text-purple-300">
                  {coverFile.name}
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-gray-500">
            Maximum audio file size: 50 MB. Only upload music you own
            or have permission to distribute.
          </p>

          <button
            type="submit"
            disabled={adminLoading}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-fuchsia-600 px-7 py-3 font-semibold transition hover:brightness-110 disabled:opacity-50"
          >
            <Upload size={18} />
            {adminLoading ? 'Uploading...' : 'Upload Music'}
          </button>
        </form>

        {/* Uploaded Songs */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                Uploaded Songs ({songs.length})
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                Music stored in your Supabase library
              </p>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={adminLoading}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          {songs.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-8 text-center">
              <Music2
                size={35}
                className="mx-auto mb-3 text-purple-400"
              />

              <p className="font-semibold">
                No uploaded songs yet
              </p>

              <p className="mt-1 text-sm text-gray-400">
                Upload your first song using the form above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {songs.map((song) => (
                <div
                  key={song.id}
                  className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#151321] p-3"
                >
                  {song.artwork_url ? (
                    <img
                      src={song.artwork_url}
                      alt={song.title}
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-purple-900">
                      <Music2 size={21} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {song.title}
                    </p>

                    <p className="truncate text-xs text-gray-400">
                      {song.artist}
                      {song.genre ? ` · ${song.genre}` : ''}
                      {song.audio_size_bytes != null && (
                        <span className="ml-2 text-purple-300 font-medium">
                          · {formatStorage(song.audio_size_bytes)}
                        </span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPlay(song)}
                    title="Play song"
                    className="rounded-full cursor-pointer p-2 text-purple-300 transition hover:bg-purple-500/10 hover:text-white"
                  >
                    <Music2 size={19} />
                  </button>

                  <button
                    type="button"
                    disabled={adminLoading}
                    onClick={() => onDelete(song)}
                    title="Delete song"
                    className="rounded-full cursor-pointer p-2 text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      {/* SUCCESS MODAL */}
      {successModal && (
        <div
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
          onClick={() => setSuccessModal(null)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-fuchsia-400/30 bg-[#130b20] p-8 text-center shadow-[0_0_60px_rgba(168,85,247,0.35)] animate-in zoom-in-90 duration-300"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Purple lighting effects */}
            <div className="pointer-events-none absolute -left-20 -top-20 h-48 w-48 rounded-full bg-purple-600/30 blur-[70px]" />

            <div className="pointer-events-none absolute -bottom-20 -right-20 h-48 w-48 rounded-full bg-fuchsia-500/30 blur-[70px]" />

            {/* Glowing success icon */}
            <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-fuchsia-500/30 blur-xl animate-pulse" />

              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-fuchsia-300/50 bg-gradient-to-br from-purple-500 to-fuchsia-700 shadow-[0_0_35px_rgba(217,70,239,0.6)]">
                {successModal.type === 'upload' ? (
                  <CheckCircle2 size={42} className="text-white" />
                ) : (
                  <Trash2 size={38} className="text-white" />
                )}
              </div>

              <Sparkles
                size={22}
                className="absolute -right-3 top-0 text-fuchsia-300 animate-pulse"
              />

              <Sparkles
                size={18}
                className="absolute -bottom-1 -left-3 text-purple-300 animate-pulse"
              />
            </div>

            {/* Success message */}
            <h2 className="relative text-2xl font-bold text-white sm:text-3xl">
              {successModal.type === 'upload'
                ? 'Upload Successful!'
                : 'Song Deleted!'}
            </h2>

            <p className="relative mt-3 text-sm leading-6 text-purple-200">
              {successModal.type === 'upload'
                ? 'Your music has been successfully added to the Sonexa library.'
                : 'Your song has been successfully removed from the Sonexa library.'}
            </p>

            {/* Glowing divider */}
            <div className="mx-auto my-6 h-px w-32 bg-gradient-to-r from-transparent via-fuchsia-400 to-transparent shadow-[0_0_12px_rgba(217,70,239,0.8)]" />

            {/* Done button */}
            <button
              type="button"
              onClick={() => setSuccessModal(null)}
              className="relative cursor-pointer w-full rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-[0_0_25px_rgba(168,85,247,0.35)] transition duration-300 hover:scale-[1.02] hover:brightness-125 active:scale-95"
            >
              Continue
            </button>

            <p className="relative mt-4 text-xs tracking-widest text-purple-400">
              ✦ SONEXA MUSIC ✦
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
