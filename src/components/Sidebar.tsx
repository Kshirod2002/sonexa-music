
import { useState } from 'react';
import {
  House,
  Search,
  Library,
  Heart,
  ShieldCheck,
  Music2,
  Mic2,
  X,
} from 'lucide-react';

import type { AudiusTrack } from '../services/audius';
import { getArtworkUrl } from '../services/audius';
import { createPortal } from 'react-dom';

type SidebarProps = {
  onSearchClick: () => void;
  onAdminClick: () => void;
  onHomeClick: () => void;
  onLibraryClick: () => void;
  onPlaylistsClick: () => void;
  onArtistsClick: () => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (isOpen: boolean) => void;
  likedTracks: AudiusTrack[];
  onPlayLikedTrack: (track: AudiusTrack) => void;
  activePage: string;
};

export default function Sidebar({
  onSearchClick,
  onAdminClick,
  onHomeClick,
  onLibraryClick,
  onPlaylistsClick,
  onArtistsClick,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  likedTracks,
  onPlayLikedTrack,
  activePage,
}: SidebarProps) {
  const [activeNav, setActiveNav] = useState('Home');
  // const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigationItems = [
    { label: 'Home', icon: House },
    { label: 'Search', icon: Search },
    { label: 'Artists', icon: Mic2 },
    { label: 'Your Library', icon: Library },
    { label: 'Playlists', icon: Music2 },
  ];

  const handleNavigation = (label: string) => {
    setActiveNav(label);

    if (label === 'Search') onSearchClick();
    if (label === 'Home') onHomeClick();
    if (label === 'Artists') onArtistsClick();
    if (label === 'Your Library') onLibraryClick();
    if (label === 'Playlists') onPlaylistsClick();
  };

  return (
    <>
      <aside className="relative flex h-full w-[290px] min-w-[290px] flex-col overflow-hidden border-r border-purple-400/10 bg-gradient-to-b from-[#111023] via-[#100e20] to-[#171027] max-[1000px]:w-[250px] max-[1000px]:min-w-[250px] max-[700px]:hidden">

        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-purple-700/15 blur-[90px]" />

        {/* Sonexa Logo */}
       
{/* Sonexa 3D Logo */}
<div className="relative flex h-[90px] min-h-[90px] items-center justify-center px-4">
  <img
    src="/assets/Logo_img.png"
    alt="Sonexa"
    className="h-[66px] w-full max-w-[245px] object-contain"
  />
</div>


        {/* Main Navigation */}
        <nav
          className="relative flex flex-col gap-[7px] px-[10px] max-[700px]:gap-2 max-[700px]:px-[7px]"
          aria-label="Main navigation"
        >
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.label;

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavigation(item.label)}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
                className={`flex min-h-[48px] w-full cursor-pointer items-center gap-[17px] rounded-[13px] px-5 text-left text-[15px] font-semibold transition-all duration-200 max-[700px]:justify-center max-[700px]:gap-0 max-[700px]:px-0 ${isActive
                  ? 'bg-gradient-to-r from-[#5521ec] via-[#7625d0] to-[#a02d91] text-white shadow-[0_4px_18px_rgba(120,40,230,0.3)]'
                  : 'text-[#e2e0ed] hover:bg-white/[0.07] hover:text-white'
                  }`}
              >
                <Icon size={21} strokeWidth={2.1} />

                <span className="max-[700px]:hidden">
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Admin Navigation */}
          <button
            type="button"
            onClick={() => {
              setActiveNav('Admin');
              onAdminClick();
            }}
            aria-current={activeNav === 'Admin' ? 'page' : undefined}
            title="Admin"
            className={`mt-2 cursor-pointer flex min-h-[48px] w-full items-center gap-[17px] rounded-[13px] border border-purple-400/20 px-5 text-left text-[15px] font-semibold transition-all duration-200 max-[700px]:justify-center max-[700px]:gap-0 max-[700px]:px-0 ${activeNav === 'Admin'
              ? 'bg-gradient-to-r from-[#5521ec] via-[#7625d0] to-[#a02d91] text-white shadow-[0_4px_18px_rgba(120,40,230,0.3)]'
              : 'text-purple-300 hover:bg-purple-500/10 hover:text-white'
              }`}
          >
            <ShieldCheck size={21} strokeWidth={2.1} />

            <span className="max-[700px]:hidden">
              Admin
            </span>
          </button>
        </nav>

        <div className="relative mx-[10px] mt-[15px] h-px shrink-0 bg-purple-200/20 max-[700px]:mx-2" />

        {/* Liked Songs */}
        <div className="relative flex min-h-0 flex-1 flex-col px-[21px] pt-5 max-[700px]:hidden">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-pink-500 to-fuchsia-600 shadow-md">
              <Heart size={19} fill="white" className="text-white" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate text-[13px] font-semibold text-white">
                Liked Songs
              </h3>

              <p className="text-[11px] text-gray-400">
                {likedTracks.length} songs
              </p>
            </div>
          </div>

          <div className="relative z-10 flex max-h-[96px] min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain pb-2 scrollbar-thin scrollbar-thumb-purple-500 scrollbar-track-transparent">
            {likedTracks.length === 0 ? (
              <p className="px-1 text-xs leading-relaxed text-gray-500">
                Songs you like will appear here.
              </p>
            ) : (
              likedTracks.map((track) => {
                const artwork = getArtworkUrl(track.artwork);

                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onPlayLikedTrack(track)}
                    title={`Play ${track.title}`}
                    className="group cursor-pointer flex w-full min-w-0 items-center gap-3 rounded-lg p-1 text-left transition hover:bg-white/[0.06]"
                  >
                    {artwork ? (
                      <img
                        src={artwork}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded-md object-cover shadow-md"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-purple-900">
                        <Heart size={17} className="text-white" />
                      </div>
                    )}

                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[12px] font-semibold text-gray-100 transition group-hover:text-purple-300">
                        {track.title}
                      </span>

                      <span className="truncate text-[10px] text-gray-400">
                        {track.user?.name ||
                          track.user?.handle ||
                          'Audius Artist'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* 3D Floating Music Notes - Sonexa */}
          <div className="sonexa-floating-music absolute bottom-0 left-0 z-0 h-[210px] w-full overflow-hidden pointer-events-none">

            {/* Background glow */}
            <div className="sonexa-music-glow absolute inset-0" />

            <svg
              viewBox="0 0 290 210"
              preserveAspectRatio="xMidYMax slice"
              className="absolute bottom-0 h-full w-full"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="sonexa-note-gradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#67e8f9" />
                  <stop offset="45%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>

                <linearGradient id="sonexa-wave-gradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>

                <filter id="sonexa-neon-glow">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <filter id="sonexa-soft-glow">
                  <feGaussianBlur stdDeviation="12" />
                </filter>
              </defs>

              {/* Background light */}
              <ellipse
                cx="145"
                cy="175"
                rx="135"
                ry="55"
                fill="#8b5cf6"
                opacity=".17"
                filter="url(#sonexa-soft-glow)"
              />

              {/* Floating music notes */}
              <g filter="url(#sonexa-neon-glow)">
                <g className="sonexa-note note-one">
                  <text x="28" y="85" fontSize="48" fill="url(#sonexa-note-gradient)">♫</text>
                </g>

                <g className="sonexa-note note-two">
                  <text x="205" y="76" fontSize="42" fill="#e879f9">♪</text>
                </g>

                <g className="sonexa-note note-three">
                  <text x="145" y="125" fontSize="35" fill="#22d3ee">♫</text>
                </g>

                <g className="sonexa-note note-four">
                  <text x="245" y="125" fontSize="28" fill="#a78bfa">♪</text>
                </g>
              </g>

              {/* Floating particles */}
              {Array.from({ length: 28 }).map((_, i) => (
                <circle
                  key={i}
                  cx={(i * 47 + 13) % 290}
                  cy={65 + ((i * 29) % 100)}
                  r={i % 3 === 0 ? 2 : 1}
                  fill={i % 2 === 0 ? "#22d3ee" : "#e879f9"}
                  className="sonexa-sparkle"
                  style={{ animationDelay: `${i * 0.18}s` }}
                />
              ))}

              {/* Equalizer bars */}
              <g filter="url(#sonexa-neon-glow)">
                {Array.from({ length: 13 }).map((_, i) => (
                  <rect
                    key={i}
                    x={12 + i * 5}
                    y={150 - ((i * 17) % 32)}
                    width="2.5"
                    height={12 + ((i * 17) % 32)}
                    rx="1.5"
                    fill="#a855f7"
                    className="sonexa-equalizer"
                    style={{ animationDelay: `${i * 0.1}s` }}
                  />
                ))}

                {Array.from({ length: 13 }).map((_, i) => (
                  <rect
                    key={i}
                    x={210 + i * 5}
                    y={155 - ((i * 13) % 35)}
                    width="2.5"
                    height={10 + ((i * 13) % 35)}
                    rx="1.5"
                    fill="#22d3ee"
                    className="sonexa-equalizer"
                    style={{ animationDelay: `${i * 0.13}s` }}
                  />
                ))}
              </g>

              {/* Flowing neon ribbons */}
              <g fill="none" filter="url(#sonexa-neon-glow)">
                <path
                  d="M-20 160 C35 105 75 180 125 145 S225 105 310 140"
                  stroke="url(#sonexa-wave-gradient)"
                  strokeWidth="3"
                />

                <path
                  d="M-20 175 C35 125 75 195 125 160 S225 120 310 155"
                  stroke="#a855f7"
                  strokeWidth="1.5"
                  opacity=".8"
                />

                <path
                  d="M-20 188 C35 140 75 205 125 175 S225 140 310 170"
                  stroke="#ec4899"
                  strokeWidth="1.5"
                  opacity=".7"
                />
              </g>

              {/* 3D floating platform */}
              <g filter="url(#sonexa-neon-glow)">
                <ellipse
                  cx="145"
                  cy="192"
                  rx="85"
                  ry="11"
                  fill="#7c3aed"
                  opacity=".25"
                />

                <ellipse
                  cx="145"
                  cy="184"
                  rx="85"
                  ry="10"
                  fill="#17102c"
                  stroke="url(#sonexa-note-gradient)"
                  strokeWidth="2"
                />

                <ellipse
                  cx="145"
                  cy="181"
                  rx="72"
                  ry="6"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="1.5"
                />
              </g>
            </svg>
          </div>

        </div>
      </aside>

      {/* Mobile Bottom Circular Navigation */}
      {createPortal(
        <>
          {/* Circular radial menu */}
          <div
            className={`fixed bottom-0 left-1/2 z-[9998] h-[310px] w-[360px] max-w-full -translate-x-1/2 transition-all duration-500 min-[701px]:hidden ${isMobileMenuOpen
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-12 opacity-0'
              }`}
          >
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 360 310"
              fill="none"
            >
              <defs>
                <linearGradient id="sonexa-bottom-border" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#d946ef" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
                <filter id="sonexa-bottom-glow">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Circular background */}
              <path
                d="M12 310 A168 168 0 0 1 348 310 Z"
                fill="#160e28"
                fillOpacity="0.97"
              />

              {/* Animated arc border: left to right */}
              <path
                d="M12 310 A168 168 0 0 1 348 310"
                pathLength="1"
                fill="none"
                stroke="url(#sonexa-bottom-border)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="1"
                strokeDashoffset={isMobileMenuOpen ? 0 : 1}
                filter="url(#sonexa-bottom-glow)"
                style={{
                  transition: isMobileMenuOpen
                    ? 'stroke-dashoffset 900ms cubic-bezier(0.4, 0, 0.2, 1)'
                    : 'stroke-dashoffset 200ms ease',
                }}
              />
              <path
                d="M25 310 A155 155 0 0 1 335 310"
                stroke="#a855f7"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            </svg>

            {/* Navigation icons around the circle */}
            {[
              { label: 'Home', icon: House, left: 35, bottom: 0 },
              { label: 'Search', icon: Search, left: 60, bottom: 50 },
              { label: 'Artists', icon: Mic2, left: 105, bottom: 87, },
              { label: 'Your Library', icon: Library, left: 210, bottom: 87 },
              { label: 'Playlists', icon: Music2, left: 250, bottom: 50 },
              { label: 'Admin', icon: ShieldCheck, left: 275, bottom: 0 },
            ].map((item, index) => {
              const Icon = item.icon;
              const isActive = activePage === item.label;

              return (
                <button
                  key={item.label}
                  type="button"
                  aria-label={item.label}
                  onClick={() => {
                    if (item.label === 'Admin') {
                      setActiveNav('Admin');
                      onAdminClick();
                    } else {
                      handleNavigation(item.label);
                    }
                    setIsMobileMenuOpen(false);
                  }}
                  style={{
                    left: item.left,
                    bottom: item.bottom,
                    opacity: isMobileMenuOpen ? 1 : 0,
                    pointerEvents: isMobileMenuOpen ? 'auto' : 'none',
                    transform: isMobileMenuOpen
                      ? 'scale(1) rotate(0deg)'
                      : 'scale(0.2) rotate(-90deg)',
                    transition: `opacity 300ms ease ${index * 70}ms, transform 450ms cubic-bezier(0.16, 1, 0.3, 1) ${index * 70}ms`,
                  }}
                  className={`pointer-events-auto absolute z-30 flex h-12 w-12 touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-full ${isActive
                    ? 'text-fuchsia-300'
                    : 'text-purple-200 hover:text-white'
                    }`}
                >
                  <Icon size={18} strokeWidth={2} />
                  <span className="max-w-[72px] truncate text-[8px] font-medium uppercase tracking-wide">
                    {item.label === 'Your Library'
                      ? 'Library'
                      : item.label === 'Playlists'
                        ? 'Music'
                        : item.label}
                  </span>
                </button>
              );
            })}

            {/* Center Close Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="pointer-events-auto absolute left-1/2 top-[125px] z-20 flex h-[38px] w-[38px] -translate-x-1/2 items-center justify-center rounded-full border border-fuchsia-300/60 bg-gradient-to-br from-fuchsia-500 to-purple-800 text-white shadow-[0_0_28px_rgba(217,70,239,0.7)] transition-transform duration-500 hover:scale-110"
            >
              <X
                size={20}
                className={`transition-transform duration-700 ease-in-out ${isMobileMenuOpen ? 'rotate-180' : 'rotate-0'
                  }`}
              />
            </button>
          </div>
            </>,
        document.body
      )}
    </>
  );
}
