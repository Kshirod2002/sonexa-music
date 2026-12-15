
import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  Heart,
  Music2,
  CheckCheck,
  Mic,
  Disc3,
  AudioLines,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type TopBarProps = {
  onSearch?: (query: string) => void;
  focusSearch: boolean;
  onSearchFocused: () => void;
  onOpenLikedSongs: () => void;
  isVoiceListening?: boolean;
  isVoiceSupported?: boolean;
  onStartVoice?: () => void;
  onStopVoice?: () => void;
};

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  type: string | null;
  song_id: string | null;
  created_at: string;
};

const bars = Array.from({ length: 18 }, (_, i) => i);
const READ_KEY = 'sonexa_read_notifications';

function getReadIds(): Set<string> {
  try {
    return new Set(
      JSON.parse(localStorage.getItem(READ_KEY) || '[]')
    );
  } catch {
    return new Set();
  }
}

export default function TopBar({
  onSearch,
  focusSearch,
  onSearchFocused,
  onOpenLikedSongs,
  isVoiceListening = false,
  isVoiceSupported = false,
  onStartVoice,
  onStopVoice,
}: TopBarProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(getReadIds);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Mobile rocket notification animation
  const [isRocketAnimating, setIsRocketAnimating] = useState(false);
  const [isMobileNotificationOpen, setIsMobileNotificationOpen] = useState(false);

  const [rocketFlight, setRocketFlight] = useState({
    startX: 0,
    startY: 0,
    width: 0,
    height: 0,
  });
  const [isRocketBlast, setIsRocketBlast] = useState(false);
  // Separate refs for mobile and desktop search
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileNotificationButtonRef = useRef<HTMLButtonElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);

  const notificationRef = useRef<HTMLElement | null>(null);

  // Focus the correct search input based on screen size
  useEffect(() => {
    if (focusSearch) {
      const isMobile = window.matchMedia('(max-width: 767px)').matches;

      if (isMobile) {
        searchInputRef.current?.focus();
      } else {
        desktopSearchInputRef.current?.focus();
      }

      onSearchFocused();
    }
  }, [focusSearch, onSearchFocused]);

  // Load notifications and listen for new ones in real time
  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) {
        console.error('Error loading notifications:', error.message);
        return;
      }

      if (isMounted && data) {
        setNotifications(data as NotificationRow[]);
      }
    };

    loadNotifications();

    const channel = supabase
      .channel('sonexa-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
        },
        (payload) => {
          const newNotification = payload.new as NotificationRow;

          setNotifications((current) => {
            if (current.some((item) => item.id === newNotification.id)) {
              return current;
            }

            return [newNotification, ...current].slice(0, 30);
          });
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.error('Sonexa notification subscription failed.');
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  // Close notification dropdown when clicking outside the TopBar
  useEffect(() => {
    const handleOutsideClick = (event: PointerEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsideClick);

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
    };
  }, []);

  const handleSearch = (value: string) => {
    setQuery(value);
    onSearch?.(value);
  };

  const markAsRead = (id: string) => {
    setReadIds((current) => {
      const updated = new Set(current);
      updated.add(id);

      localStorage.setItem(READ_KEY, JSON.stringify([...updated]));

      return updated;
    });
  };

  const markAllAsRead = () => {
    const updated = new Set(readIds);

    notifications.forEach((notification) => {
      updated.add(notification.id);
    });

    setReadIds(updated);
    localStorage.setItem(READ_KEY, JSON.stringify([...updated]));
  };

  const unreadCount = notifications.filter(
    (notification) => !readIds.has(notification.id)
  ).length;

  // Start mobile notification animation
  const handleMobileNotificationClick = () => {
    if (isRocketAnimating || isMobileNotificationOpen) return;

    const button = mobileNotificationButtonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();

    setRocketFlight({
      startX: rect.left + rect.width / 2,
      startY: rect.top + rect.height / 2,
      width: window.innerWidth,
      height: window.innerHeight,
    });

    setIsRocketAnimating(true);
  };

  // Called after the rocket reaches the center
  const handleRocketAnimationComplete = () => {
    setIsRocketAnimating(false);
    setIsRocketBlast(true);
    setIsMobileNotificationOpen(true);

    setTimeout(() => {
      setIsRocketBlast(false);
    }, 700);
  };

  // Reusable notification dropdown content
  const notificationDropdown = (
    <div className="absolute right-0 top-14 z-[100] w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-purple-400/40 bg-[#171020] shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Notifications
          </h3>

          <p className="text-[11px] text-gray-400">
            {unreadCount} unread notifications
          </p>
        </div>

        <button
          type="button"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
          className="flex cursor-pointer items-center gap-1 text-xs text-purple-300 disabled:opacity-40"
        >
          <CheckCheck size={14} />
          Mark all read
        </button>
      </div>

      <div className="max-h-[350px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {notifications.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Bell
              className="mx-auto mb-3 text-purple-400"
              size={28}
            />

            <p className="text-sm text-white">
              No notifications yet
            </p>

            <p className="mt-1 text-xs text-gray-400">
              New music updates will appear here.
            </p>
          </div>
        ) : (
          notifications.map((notification) => {
            const isUnread = !readIds.has(notification.id);

            return (
              <button
                type="button"
                key={notification.id}
                onClick={() => markAsRead(notification.id)}
                className={`flex w-full items-start gap-3 border-b border-white/5 px-4 py-3 text-left ${isUnread ? 'bg-purple-500/[0.07]' : ''
                  }`}
              >
                <Music2
                  size={18}
                  className="mt-1 shrink-0 text-fuchsia-400"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">
                    {notification.title}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {notification.message}
                  </p>

                  <p className="mt-2 text-[10px] text-gray-500">
                    {new Date(notification.created_at).toLocaleString()}
                  </p>
                </div>

                {isUnread && (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-fuchsia-500" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      <header
        ref={notificationRef}
        className="relative z-20 mx-5 mt-1 w-[calc(100%-46px)] shrink-0 overflow-visible rounded-2xl border border-fuchsia-500/70 bg-[#10091c] shadow-[0_0_15px_rgba(217,70,239,0.25)] max-md:mx-2 max-md:mt-2 max-md:w-[calc(100%-16px)] max-md:rounded-[22px]"
      >
        {/* ========================================= */}
        {/* MOBILE 3D TOPBAR */}
        {/* ========================================= */}

        <div className="relative overflow-visible rounded-[22px] px-3 pb-4 pt-2 md:hidden">

          {/* Background glow */}
          <div className="pointer-events-none absolute inset-0 rounded-[22px] bg-gradient-to-br from-purple-950 via-[#10091c] to-fuchsia-950/40" />

          {/* Mobile top row */}
          <div className="relative z-20 flex items-center justify-between">

            {/* 3D Sonexa logo */}
            <div className="flex items-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-fuchsia-300/60 bg-gradient-to-br from-purple-400 via-fuchsia-600 to-purple-950 shadow-[0_5px_0_#4c147b,0_0_22px_rgba(217,70,239,0.65)]">
                <AudioLines size={24} className="text-white" />
              </div>

              <div className="flex flex-col items-center">
                <img
                  src="/assets/Logo_img.png"
                  alt="Sonexa"
                  className="h-[46px] w-full max-w-[245px] object-contain"
                />

                {/* Gradient underline */}
                <div className="mt-[-14px] h-[3px] w-22 rounded-full bg-gradient-to-r from-transparent via-fuchsia-400 to-transparent shadow-[0_0_10px_rgba(217,70,239,0.8)]"
                />
              </div>
            </div>
            {/* Floating music note */}
            <Music2 className="pointer-events-none absolute left-[20%] top-6 h-13 w-13 animate-bounce text-fuchsia-400" />

            {/* Rotating Vinyl Button */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-fuchsia-400/60 bg-gradient-to-br from-purple-800 to-black text-fuchsia-300 shadow-[0_0_18px_rgba(217,70,239,0.5)]">
              <Disc3
                size={27}
                className="animate-[spin_3s_linear_infinite]"
              />
            </div>

            {/* Mobile Liked Songs */}
            <button
              type="button"
              aria-label="Open Liked Songs"
              onClick={onOpenLikedSongs}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-fuchsia-400/60 bg-gradient-to-br from-purple-800/80 to-[#160c26] text-white shadow-[0_5px_0_#32104f,0_0_18px_rgba(217,70,239,0.4)] transition hover:scale-105"
            >
              <Heart size={18} />
            </button>

            {/* Mobile notification */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                ref={mobileNotificationButtonRef}
                aria-expanded={isMobileNotificationOpen || isRocketAnimating}
                onClick={handleMobileNotificationClick}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/60 bg-gradient-to-br from-purple-800/80 to-[#160c26] text-white shadow-[0_5px_0_#32104f,0_0_18px_rgba(168,85,247,0.4)]"
              >
                <Bell size={18} />

                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-3 min-w-3 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* {isNotificationOpen && notificationDropdown} */}
            </div>
          </div>

          {/* Mobile neon search */}
          <div
            className={`relative z-20 mt-4 flex h-[45px] items-center gap-3 rounded-full border-2 bg-gradient-to-r from-[#28123d] to-[#39204f] px-4 shadow-[0_0_20px_rgba(217,70,239,0.35)] ${isFocused
              ? 'border-fuchsia-300 shadow-[0_0_25px_rgba(217,70,239,0.7)]'
              : 'border-purple-500/80'
              }`}
          >
            <Search size={20} className="shrink-0 text-white" />

            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(event) => handleSearch(event.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Search songs, artists, albums..."
              className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-purple-200/80"
              aria-label="Search music"
            />
            <button
              type="button"
              aria-label={isVoiceListening ? 'Stop voice assistant' : 'Start voice assistant'}
              title={isVoiceListening ? 'Stop voice assistant' : 'Start voice assistant'}
              disabled={!isVoiceSupported}
              onClick={isVoiceListening ? onStopVoice : onStartVoice}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-white shadow-[0_0_15px_rgba(217,70,239,0.55)] transition-all ${isVoiceListening
                ? 'border-fuchsia-200 bg-fuchsia-600 animate-pulse'
                : 'border-fuchsia-300/40 bg-gradient-to-br from-purple-500 to-fuchsia-700'
                } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <Mic size={22} />
            </button>
          </div>

          {/* Mobile equalizer decoration */}
          <div className="pointer-events-none absolute bottom-0 left-1/2 flex h-8 -translate-x-1/2 items-end gap-1 opacity-60">
            {bars.slice(0, 10).map((bar) => (
              <span
                key={bar}
                className="sonexa-equalizer-bar w-[3px] rounded-t-full bg-fuchsia-400 shadow-[0_0_8px_#d946ef]"
                style={{
                  height: `${20 + ((bar * 17) % 70)}%`,
                  animationDelay: `${bar * 0.12}s`,
                }}
              />
            ))}
          </div>
        </div>

        {/* ========================================= */}
        {/* DESKTOP TOPBAR - ORIGINAL LAYOUT */}
        {/* ========================================= */}

        <div className="relative z-10 hidden h-[58px] w-full items-center justify-between px-3 md:flex">

          {/* Sonexa Logo */}
          <div className="relative z-10 flex shrink-0 items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 shadow-[0_0_15px_rgba(217,70,239,0.5)]">
              <Music2 size={22} className="text-white" />
            </div>

            <span className="text-xl font-bold tracking-tight text-white">
              Sonexa
            </span>
          </div>

          {/* Animated Music Background */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">

            {/* Left Equalizer */}
            <div className="absolute bottom-1 left-4 flex h-9 items-end gap-[3px] opacity-90">
              {bars.map((bar) => (
                <span
                  key={bar}
                  className="sonexa-equalizer-bar w-[3px] rounded-t-full bg-fuchsia-500 shadow-[0_0_8px_#d946ef]"
                  style={{
                    height: `${12 + ((bar * 17) % 27)}%`,
                    animationDelay: `${bar * 0.09}s`,
                  }}
                />
              ))}
            </div>

            {/* Animated Wave Lines */}
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 1200 70"
              preserveAspectRatio="none"
              fill="none"
            >
              <path
                className="sonexa-wave sonexa-wave-one"
                d="M0 48 C90 48 110 20 180 42 S260 60 330 35 S420 25 490 43 S580 55 650 35 S750 18 820 43 S920 60 1000 34 S1100 20 1200 43"
                stroke="#d946ef"
                strokeWidth="1.5"
              />

              <path
                className="sonexa-wave sonexa-wave-two"
                d="M0 54 C100 54 130 38 200 48 S300 25 370 43 S470 58 540 42 S640 25 710 45 S810 58 880 40 S980 24 1050 45 S1150 55 1200 38"
                stroke="#a855f7"
                strokeWidth="1"
              />

              <path
                className="sonexa-wave sonexa-wave-three"
                d="M0 58 Q120 55 180 49 T350 50 T520 47 T700 50 T880 46 T1050 50 T1200 48"
                stroke="#ec4899"
                strokeWidth="0.8"
              />
            </svg>
          </div>

          {/* Desktop Search */}
          <div
            className={`relative z-10 hidden h-10 w-[min(46%,440px)] min-w-[180px] items-center gap-3 rounded-full border bg-[#292333]/95 px-4 shadow-[0_0_12px_rgba(168,85,247,0.15)] backdrop-blur-md transition-all duration-200 sm:flex ${isFocused
              ? 'border-fuchsia-400 shadow-[0_0_18px_rgba(217,70,239,0.4)] ring-2 ring-purple-500/20'
              : 'border-purple-300/40'
              }`}
          >
            <Search size={19} className="shrink-0 text-gray-200" />

            <input
              ref={desktopSearchInputRef}
              type="search"
              value={query}
              onChange={(event) => handleSearch(event.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Search for songs, artists, albums..."
              className="w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-gray-300 sm:text-sm"
              aria-label="Search music"
            />

            {/* Desktop Voice Assistant */}
            <button
              type="button"
              aria-label={
                isVoiceListening
                  ? 'Stop voice assistant'
                  : 'Start voice assistant'
              }
              title={
                isVoiceListening
                  ? 'Stop voice assistant'
                  : 'Start voice assistant'
              }
              disabled={!isVoiceSupported}
              onClick={isVoiceListening ? onStopVoice : onStartVoice}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all ${isVoiceListening
                  ? 'border-fuchsia-300 bg-fuchsia-600 text-white shadow-[0_0_15px_rgba(217,70,239,0.7)] animate-pulse'
                  : 'border-purple-400/40 bg-purple-900/60 text-fuchsia-300 hover:border-fuchsia-300 hover:bg-purple-700 hover:text-white'
                } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <Mic size={19} />
            </button>
          </div>

          {/* Desktop Right Actions */}
          <div className="relative z-20 flex shrink-0 items-center gap-2 sm:gap-5">

            {/* Desktop Notification */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={isNotificationOpen}
                onClick={() =>
                  setIsNotificationOpen((previous) => !previous)
                }
                className="relative cursor-pointer flex h-9 w-9 items-center justify-center rounded-full border border-purple-400/50 bg-[#171020]/90 text-white transition hover:border-fuchsia-400 hover:bg-purple-600"
              >
                <Bell size={19} />

                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {isNotificationOpen && notificationDropdown}
            </div>

            {/* Music Icon */}
            <button
              type="button"
              aria-label="Music profile"
              className="group flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-fuchsia-500 bg-[#24102e] text-fuchsia-300 shadow-[0_0_12px_rgba(217,70,239,0.5)] transition-all duration-300 hover:scale-110 hover:bg-purple-600 hover:text-white"
            >
              <Music2
                size={20}
                className="transition-transform duration-300 group-hover:animate-spin"
              />
            </button>
          </div>
        </div>
      </header>

      {typeof document !== 'undefined' &&
        createPortal(
          <div className="md:hidden">
            <AnimatePresence>
              {isRocketAnimating && (
                <motion.div
                  initial={{
                    opacity: 0,
                    scale: 0.4,
                    rotate: 45,
                  }}
                  animate={{
                    opacity: [0, 1, 1, 1, 1, 1],
                    scale: [0.4, 0.9, 1.1, 1, 1.1, 1.3],
                    left: [
                      rocketFlight.startX,
                      rocketFlight.width * 0.18,
                      rocketFlight.width * 0.82,
                      rocketFlight.width * 0.78,
                      rocketFlight.width * 0.22,
                      rocketFlight.width * 0.5,
                    ],
                    top: [
                      rocketFlight.startY,
                      rocketFlight.height * 0.18,
                      // rocketFlight.height * 0.16,
                      // rocketFlight.height * 0.78,
                      // rocketFlight.height * 0.76,
                      rocketFlight.height * 0.5,
                    ],
                    rotate: [45, 0, 45, 135, 180, 0],
                  }}
                  transition={{
                    duration: 2.4,
                    ease: 'easeInOut',
                    times: [0, 0.18, 0.38, 0.58, 0.8, 1],
                  }}
                  onAnimationComplete={handleRocketAnimationComplete}
                  style={{
                    position: 'fixed',
                    left: rocketFlight.startX,
                    top: rocketFlight.startY,
                    zIndex: 9999,
                  }}
                  className="pointer-events-none -translate-x-1/2 -translate-y-1/2"
                >
                  <img
                    src="/assets/Rocket_img.png"
                    alt="Sonexa rocket"
                    className="h-24 w-24 object-contain drop-shadow-[0_0_20px_#d946ef]"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Rocket Blast Animation */}
            <AnimatePresence>
              {isRocketBlast && (
                <motion.div
                  className="pointer-events-none fixed inset-0 z-[10000] flex items-center justify-center md:hidden"
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {/* Central bright flash */}
                  <motion.div
                    className="absolute h-12 w-12 rounded-full bg-white"
                    initial={{ scale: 0, opacity: 1 }}
                    animate={{ scale: [0, 3, 5], opacity: [1, 0.9, 0] }}
                    transition={{ duration: 0.65, ease: "easeOut" }}
                    style={{
                      boxShadow:
                        "0 0 35px 20px #e879f9, 0 0 80px 35px #a855f7",
                    }}
                  />

                  {/* Expanding energy rings */}
                  {[0, 1, 2].map((ring) => (
                    <motion.div
                      key={ring}
                      className="absolute rounded-full border-2 border-fuchsia-300"
                      initial={{ width: 15, height: 15, opacity: 1 }}
                      animate={{
                        width: [15, 180 + ring * 70],
                        height: [15, 180 + ring * 70],
                        opacity: [1, 0],
                      }}
                      transition={{
                        duration: 0.7,
                        delay: ring * 0.08,
                        ease: "easeOut",
                      }}
                      style={{
                        boxShadow: "0 0 20px #d946ef",
                      }}
                    />
                  ))}

                  {/* Flying glowing particles */}
                  {Array.from({ length: 12 }).map((_, i) => {
                    const angle = (i * 30 * Math.PI) / 180;
                    const distance = 100 + (i % 3) * 35;

                    return (
                      <motion.span
                        key={i}
                        className="absolute h-2 w-2 rounded-full bg-fuchsia-300"
                        initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                        animate={{
                          x: Math.cos(angle) * distance,
                          y: Math.sin(angle) * distance,
                          scale: [1, 1.8, 0],
                          opacity: [1, 1, 0],
                        }}
                        transition={{
                          duration: 0.65,
                          ease: "easeOut",
                        }}
                        style={{
                          boxShadow: "0 0 15px 5px #d946ef",
                        }}
                      />
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isMobileNotificationOpen && (
                <motion.div
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  variants={{
                    hidden: { opacity: 0 },
                    visible: { opacity: 1 },
                  }}
                  transition={{
                    duration: 1.4,
                    ease: "easeInOut",
                  }}
                  className="fixed inset-0 z-[9998] flex items-center justify-center px-4"
                >
                  <motion.div
                    variants={{
                      hidden: {
                        opacity: 0,
                        scale: 0.15,
                        rotateX: 65,
                        rotateY: -25,
                        rotateZ: 12,
                        skewX: 12,
                        y: 30,
                      },
                      visible: {
                        opacity: 1,
                        scale: 1,
                        rotateX: 0,
                        rotateY: 0,
                        rotateZ: 0,
                        skewX: 0,
                        y: 0,
                      },
                    }}
                    transition={{
                      duration: 2.5,
                      ease: [0.65, 0, 0.35, 1],
                    }}
                    style={{
                      transformOrigin: 'center center',
                      transformPerspective: 800,
                    }}
                    className="relative w-full max-w-md overflow-hidden rounded-[26px] border border-fuchsia-400/60 bg-gradient-to-br from-[#29113d] via-[#180d25] to-[#10091c] shadow-[0_0_40px_rgba(217,70,239,0.4)]"
                  >
                    {/* Cancel button - inside modal, top-right */}
                    <button
                      type="button"
                      onClick={() => setIsMobileNotificationOpen(false)}
                      aria-label="Close notifications"
                      className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-fuchsia-400/50 bg-purple-900/70 text-white transition hover:scale-110 hover:bg-fuchsia-500/20"
                    >
                      <span className="text-2xl leading-none">×</span>
                    </button>

                    {/* Modal heading */}
                    <div className="px-5 pb-3 pt-15 text-center">

                      <h2
                        className="font-['Great_Vibes'] text-[33px] font-bold bg-gradient-to-r from-fuchsia-300 via-purple-200 to-pink-300 bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(217,70,239,0.5)]"
                      >
                        Sonexa Notifications
                      </h2>
                    </div>

                    <div className="flex justify-end px-5 pb-2">
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        disabled={unreadCount === 0}
                        className="flex items-center gap-1 text-xs text-fuchsia-300 disabled:opacity-40"
                      >
                        <CheckCheck size={14} />
                        Mark all read
                      </button>
                    </div>

                    <div className="max-h-[48vh] overflow-y-auto px-4 pb-5">
                      {notifications.length === 0 ? (
                        <div className="py-10 text-center">
                          <Music2
                            size={30}
                            className="mx-auto mb-3 text-purple-400"
                          />
                          <p className="text-sm text-white">
                            No notifications yet
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            New music updates will appear here.
                          </p>
                        </div>
                      ) : (
                        notifications.map((notification) => {
                          const isUnread = !readIds.has(notification.id);

                          return (
                            <button
                              type="button"
                              key={notification.id}
                              onClick={() => markAsRead(notification.id)}
                              className={`mb-2 flex w-full items-start gap-3 rounded-xl border border-purple-300/10 px-3 py-3 text-left ${isUnread
                                ? 'bg-fuchsia-500/[0.09]'
                                : 'bg-purple-950/30'
                                }`}
                            >
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fuchsia-400/40 bg-purple-700/50">
                                <Music2
                                  size={19}
                                  className="text-fuchsia-300"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-white">
                                  {notification.title}
                                </p>
                                <p className="mt-1 text-xs text-purple-200/75">
                                  {notification.message}
                                </p>
                                <p className="mt-2 text-[10px] text-purple-300/60">
                                  {new Date(
                                    notification.created_at
                                  ).toLocaleString()}
                                </p>
                              </div>

                              {isUnread && (
                                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-fuchsia-500 shadow-[0_0_10px_#d946ef]" />
                              )}
                            </button>

                          );
                        })
                      )}
                    </div>

                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>,
          document.body
        )}

    </>
  );
}
