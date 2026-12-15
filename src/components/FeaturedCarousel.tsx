
import { useEffect, useState } from 'react';
import {
    Play,
    Heart,
    ChevronLeft,
    ChevronRight,
    Music2,
} from 'lucide-react';

import type { MusicCardData } from '../data';
import type { AudiusTrack } from '../services/audius';
import { getArtworkUrl } from '../services/audius';

type FeaturedSlide = {
    tag: string;
    title: string;
    highlight: string;
    artist: string;
    description: string;
    imageDesktop: string;
    imageMobile: string;
    cardId?: number;
};

type FeaturedCarouselProps = {
    cards: MusicCardData[];
    onSelectCard: (card: MusicCardData) => void;
    selectedTrack: AudiusTrack | null;
    isPlaying: boolean;
};

const slides: FeaturedSlide[] = [
    {
        tag: 'New Album',
        title: 'Midnight',
        highlight: 'Echoes',
        artist: 'Arjun Verma',
        description:
            'A soulful journey through night, memory and unspoken emotions.',
        imageDesktop: '/assets/banner_1_desktop.png',
        imageMobile: '/assets/banner_1_mobile.png',
    },
    {
        tag: 'Trending Mix',
        title: 'Ocean',
        highlight: 'Heart',
        artist: 'Ira Sen',
        description:
            'Feel the rhythm of waves, sunsets and beautiful memories.',
        imageDesktop: '/assets/banner_2_desktop.png',
        imageMobile: '/assets/banner_2_mobile.png',
        cardId: 2,
    },
    {
        tag: 'Daily Selection',
        title: 'Lost in',
        highlight: 'You',
        artist: 'Rohan Das',
        description:
            'A collection of melodies for your quiet moments.',
        imageDesktop: '/assets/banner_3_desktop.png',
        imageMobile: '/assets/banner_3_mobile.png',
        cardId: 3,
    },
    {
        tag: 'Featured Playlist',
        title: 'City',
        highlight: 'Lights',
        artist: 'Neel Roy',
        description:
            'Discover the electric sound of the city after dark.',
        imageDesktop: '/assets/banner_4_desktop.png',
        imageMobile: '/assets/banner_4_mobile.png',
        cardId: 4,
    },
    {
        tag: 'Editor’s Choice',
        title: 'Silent',
        highlight: 'Sky',
        artist: 'Karan Mehta',
        description:
            'Relax with peaceful sounds and atmospheric melodies.',
        imageDesktop: '/assets/banner_5_desktop.png',
        imageMobile: '/assets/banner_5_mobile.png',
        cardId: 5,
    },
];

const INTRO_DURATION = 4500;
const AUTOPLAY_DURATION = 5000;

export default function FeaturedCarousel({
    cards,
    onSelectCard,
    selectedTrack,
    isPlaying,
}: FeaturedCarouselProps) {
    const currentArtwork = selectedTrack
        ? getArtworkUrl(selectedTrack.artwork)
        : '';

    const [activeIndex, setActiveIndex] = useState(0);
    const [isIntroPlaying, setIsIntroPlaying] = useState(true);

    const activeSlide = slides[activeIndex];

    const selectedCard =
        cards.find((card) => card.id === activeSlide.cardId) || cards[0];

    // Preload all desktop and mobile banner images.
    useEffect(() => {
        const imageCache: HTMLImageElement[] = [];

        slides.forEach((slide) => {
            [slide.imageDesktop, slide.imageMobile].forEach((src) => {
                const image = new Image();
                image.src = src;
                imageCache.push(image);
            });
        });

        return () => {
            imageCache.forEach((image) => {
                image.onload = null;
                image.onerror = null;
            });
        };
    }, []);

    // First-load 3D intro.
    useEffect(() => {
        const introTimer = window.setTimeout(() => {
            setIsIntroPlaying(false);
        }, INTRO_DURATION);

        return () => window.clearTimeout(introTimer);
    }, []);

    // Changing slides manually also resets the timer.
    useEffect(() => {
        if (isIntroPlaying) return;

        const autoplayTimer = window.setTimeout(() => {
            setActiveIndex((previous) =>
                (previous + 1) % slides.length
            );
        }, AUTOPLAY_DURATION);

        return () => window.clearTimeout(autoplayTimer);
    }, [activeIndex, isIntroPlaying]);

    const goToSlide = (index: number) => {
        setActiveIndex(
            (index + slides.length) % slides.length
        );
    };

    return (
        <section
            className="
                sonexa-featured
                sonexa-book-page
                group relative
                w-full
                aspect-video
                overflow-hidden
                rounded-xl
                border border-fuchsia-500/50
                bg-[#10091c]
                shadow-[0_0_25px_rgba(217,70,239,0.15)]
            "
        >
            {/* First-load 3D carousel intro */}
            {isIntroPlaying && (
                <div className="sonexa-intro-overlay">
                    <div className="sonexa-intro-scene">
                        <div className="sonexa-intro-track">
                            {slides.map((slide, index) => (
                                <div
                                    key={slide.imageDesktop}
                                    className="sonexa-intro-panel"
                                    style={{
                                        transform: `
                                            translate(-50%, -50%)
                                            rotateY(${index * 72}deg)
                                            translateZ(210px)
                                        `,
                                    }}
                                >
                                    <img
                                        src={slide.imageDesktop}
                                        alt={`${slide.title} ${slide.highlight}`}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="sonexa-intro-title">
                        <span>SONEXA</span>
                        <p>FEEL THE MUSIC</p>
                    </div>
                </div>
            )}

            {/* Desktop: right static image */}
            <img
                key={`right-${activeSlide.imageDesktop}`}
                src={activeSlide.imageDesktop}
                alt=""
                aria-hidden="true"
                className="sonexa-featured-image-right hidden md:block"
            />

            {/* Desktop: left 3D page-flip image */}
            <img
                key={`left-${activeSlide.imageDesktop}`}
                src={activeSlide.imageDesktop}
                alt={`${activeSlide.title} ${activeSlide.highlight} banner`}
                className="sonexa-featured-image-left hidden md:block"
            />


            {/* Mobile: right static half */}
            <img
                key={`mobile-right-${activeSlide.imageMobile}`}
                src={activeSlide.imageMobile}
                alt=""
                aria-hidden="true"
                className="sonexa-featured-mobile-right md:hidden"
            />

            {/* Mobile: left animated 3D page */}
            <img
                key={`mobile-left-${activeSlide.imageMobile}`}
                src={activeSlide.imageMobile}
                alt={`${activeSlide.title} ${activeSlide.highlight} banner`}
                className="sonexa-featured-mobile-left md:hidden"
            />

            {/* Background overlays */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080414]/95 via-[#10091c]/80 to-[#10091c]/10" />

            <div className="absolute inset-0 bg-gradient-to-b from-[#090714]/20 via-transparent to-[#090714]/50" />

            {/* Animated equalizer */}
            <div className="pointer-events-none absolute bottom-0 left-1/2 z-10 flex h-24 -translate-x-1/2 items-end gap-[5px] opacity-70">
                {Array.from({ length: 32 }, (_, index) => (
                    <span
                        key={index}
                        className="sonexa-vinyl-equalizer"
                        style={{
                            height: `${15 + ((index * 19) % 75)}%`,
                            animationDelay: `${index * 0.07}s`,
                        }}
                    />
                ))}
            </div>

            {/* Vinyl orbit rings */}
            <div className="sonexa-vinyl-wrap pointer-events-none absolute z-20">
                <div className="sonexa-orbit sonexa-orbit-one" />
                <div className="sonexa-orbit sonexa-orbit-two" />
                <div className="sonexa-orbit sonexa-orbit-three" />

                {/* Floating vinyl record */}
                <div
                    className={`sonexa-vinyl-record ${isPlaying ? 'is-playing' : ''
                        }`}
                >
                    <div className="sonexa-vinyl-grooves" />
                    <div className="sonexa-vinyl-reflection" />

                    {/* Rotating song title */}
                    {selectedTrack && (
                        <div className="sonexa-track-ring">
                            <svg viewBox="0 0 300 300">
                                <defs>
                                    <path
                                        id="sonexa-title-circle"
                                        d="M 150,150 m -130,0 a 130,130 0 1,1 260,0 a 130,130 0 1,1 -260,0"
                                    />
                                </defs>

                                <text>
                                    <textPath href="#sonexa-title-circle">
                                        {`${selectedTrack.title} • ${selectedTrack.title} • `}
                                    </textPath>
                                </text>
                            </svg>
                        </div>
                    )}

                    {/* Album artwork */}
                    <div className="sonexa-vinyl-label">
                        {currentArtwork ? (
                            <img
                                src={currentArtwork}
                                alt={`${selectedTrack?.title || 'Current song'} artwork`}
                                className="sonexa-vinyl-artwork"
                            />
                        ) : (
                            <>
                                <Music2
                                    size={22}
                                    strokeWidth={2.5}
                                    className="text-white"
                                />

                                <img
                                    src="/assets/Logo_img.png"
                                    alt="Sonexa"
                                    className="h-[26px] sm:h-[56px] w-full max-w-[145px] object-contain"
                                />

                                <span className="text-[10px] font-bold tracking-[3px] text-white/80">
                                    MUSIC
                                </span>

                                <span className="sonexa-vinyl-center-dot" />
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Featured content */}
            <div className="sonexa-featured-content relative z-30 flex h-full max-w-[540px] flex-col justify-center px-6 py-8 sm:px-9">

                <span className="mt-2 w-fit rounded-full border border-fuchsia-300/40 bg-purple-950/75 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F5D0FE] shadow-[0_0_12px_rgba(217,70,239,0.25)] backdrop-blur-md">
                    {activeSlide.tag}
                </span>

                <h2 className="text-xl font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)] sm:text-4xl">
                    {activeSlide.title}{' '}
                    <span className="bg-gradient-to-r from-[#F0ABFC] via-[#E879F9] to-[#A855F7] bg-clip-text text-transparent">
                        {activeSlide.highlight}
                    </span>
                </h2>

                <p className="mt-4 text-sm font-semibold text-[#E9D5FF] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    {activeSlide.artist}
                </p>
                <p className="mt-3 max-w-[310px] text-xs font-medium leading-relaxed text-[#F3E8FF] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-sm">
                    {activeSlide.description}
                </p>

                {/* Actions */}
                <div className="mt-4 ml-8 flex items-center gap-3 sm:ml-6 sm:mt-5">
                    <button
                        type="button"
                        disabled={!selectedCard}
                        onClick={() => {
                            if (selectedCard) {
                                onSelectCard(selectedCard);
                            }
                        }}
                        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-600 px-2.5 py-1 text-xs font-bold text-white shadow-[0_0_20px_rgba(217,70,239,0.4)] transition duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(217,70,239,0.7)] disabled:opacity-40 sm:gap-3 sm:px-3 sm:py-1.5 sm:text-sm"
                    >
                        <Play
                            size={12}
                            className="sm:h-[14px] sm:w-[14px]"
                            fill="currentColor"
                        />
                        Play Now
                    </button>

                    <button
                        type="button"
                        aria-label="Like featured music"
                        className="flex h-7 w-7 items-center justify-center text-white transition hover:border-fuchsia-400 hover:text-fuchsia-400"
                    >
                        <Heart size={22} />
                    </button>
                </div>
            </div>

            {/* Previous arrow */}
            <button
                type="button"
                aria-label="Previous banner"
                onClick={() => goToSlide(activeIndex - 1)}
                className="absolute bottom-0 left-2 z-40 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-fuchsia-400/30 bg-black/50 text-white backdrop-blur-md transition hover:bg-purple-600 sm:left-4"
            >
                <ChevronLeft size={21} />
            </button>

            {/* Next arrow */}
            <button
                type="button"
                aria-label="Next banner"
                onClick={() => goToSlide(activeIndex + 1)}
                className="absolute bottom-0 right-2 z-40 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-fuchsia-400/30 bg-black/50 text-white backdrop-blur-md transition hover:bg-purple-600 sm:right-4"
            >
                <ChevronRight size={21} />
            </button>

            {/* Navigation dots */}
            <div className="absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2">
                {slides.map((slide, index) => (
                    <button
                        key={slide.title}
                        type="button"
                        aria-label={`Go to banner ${index + 1}`}
                        aria-current={
                            activeIndex === index ? 'true' : undefined
                        }
                        onClick={() => goToSlide(index)}
                        className={`h-2 rounded-full transition-all duration-300 ${activeIndex === index
                            ? 'w-7 bg-gradient-to-r from-fuchsia-400 to-purple-500 shadow-[0_0_10px_#d946ef]'
                            : 'w-2 bg-white/50 hover:bg-white'
                            }`}
                    />
                ))}
            </div>
        </section>
    );
}
