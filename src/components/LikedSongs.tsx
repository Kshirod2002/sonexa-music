import { Play, Pause, Heart, SquareArrowLeft } from 'lucide-react';
import type { AudiusTrack } from '../services/audius';
import { getArtworkUrl } from '../services/audius';

type LikedSongsProps = {
    tracks: AudiusTrack[];
    onPlayTrack: (track: AudiusTrack, queue?: AudiusTrack[]) => void;
    onClose: () => void;
    activeTrackId: string | null;
    isPlaying: boolean;
};

export default function LikedSongs({
    tracks,
    onPlayTrack,
    onClose,
    activeTrackId,
    isPlaying,
}: LikedSongsProps) {
    return (
        <section className="min-h-full px-4 py-6 text-white sm:px-6">
            {/* Top-left Back Button */}
            <div className="">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Go back"
                    className="fixed bottom-24 left-4 z-[999] inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-gradient-to-r from-purple-600 to-fuchsia-600 px-3 py-3 text-sm font-semibold text-white shadow-[0_5px_25px_rgba(168,85,247,0.4)] backdrop-blur-xl transition hover:scale-105 active:scale-95 min-[701px]:hidden"
                >
                    <SquareArrowLeft size={20} strokeWidth={2.2} />
                </button>
                {/* Top Header */}
                <div className="relative">

                    {/* Centered Collection Design */}
                    <div className="flex flex-col items-center text-center">

                        {/* Heart Icon */}
                        <div className="flex h-15 w-15 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 shadow-lg shadow-purple-500/30">
                            <Heart size={25} fill="white" />
                        </div>

                        {/* Collection Text */}
                        <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.25em] text-purple-300">
                            Your collection
                        </p>

                        <h1 className="mt-2 text-2xl font-bold sm:text-4xl">
                            Liked Songs
                        </h1>

                        <p className="mt-2 text-sm text-gray-400">
                            {tracks.length} songs
                        </p>

                    </div>
                </div>
            </div>


            {tracks.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
                    <Heart size={36} className="mx-auto mb-3 text-gray-500" />
                    <h2 className="text-lg font-semibold">No liked songs yet</h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Tap the heart on a song to add it here.
                    </p>
                </div>
            ) : (
                <div className="space-y-2 mt-2">
                    {tracks.map((track, index) => {
                        const artwork = getArtworkUrl(track.artwork);

                        return (
                            <button
                                key={track.id}
                                type="button"
                                onClick={() => onPlayTrack(track, tracks)}
                                className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all duration-300 ${activeTrackId === track.id
                                    ? 'border-purple-500 bg-purple-500/10 shadow-[0_0_15px_rgba(168,85,247,0.18)]'
                                    : 'border-transparent hover:border-white/10 hover:bg-white/[0.07]'
                                    }`}
                            >
                                <span className="w-5 text-sm text-gray-500">
                                    {index + 1}
                                </span>

                                {artwork ? (
                                    <img
                                        src={artwork}
                                        alt={track.title}
                                        className="h-12 w-12 rounded-lg object-cover"
                                    />
                                ) : (
                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/10">
                                        <Heart size={18} />
                                    </div>
                                )}

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-white">
                                        {track.title}
                                    </p>
                                    <p className="truncate text-xs text-gray-400">
                                        {track.user?.name || track.user?.handle || 'Unknown Artist'}
                                    </p>
                                </div>

                                {activeTrackId === track.id && isPlaying ? (
                                    <Pause
                                        size={19}
                                        className="text-purple-300"
                                        fill="currentColor"
                                    />
                                ) : (
                                    <Play
                                        size={19}
                                        className="text-purple-300 opacity-70 transition group-hover:opacity-100"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
