
import { useEffect, useState } from 'react';

interface SplashScreenProps {
    onComplete: () => void;
    progress: number;
    isAppReady: boolean;
}

const MIN_SPLASH_TIME = 1500;

export default function SplashScreen({
    onComplete,
    progress,
    isAppReady,
}: SplashScreenProps) {
    const [minimumTimePassed, setMinimumTimePassed] = useState(false);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setMinimumTimePassed(true);
        }, MIN_SPLASH_TIME);

        return () => window.clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (minimumTimePassed && isAppReady) {
            onComplete();
        }
    }, [minimumTimePassed, isAppReady, onComplete]);

    const safeProgress = Math.min(100, Math.max(0, progress));

    return (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center overflow-hidden bg-[#130b24] text-white">

            {/* Animated background glow */}
            <div className="absolute h-72 w-72 animate-pulse rounded-full bg-purple-600/30 blur-[100px]" />

            <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-violet-600/10 blur-[90px]" />

            <div className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-fuchsia-600/10 blur-[100px]" />

            {/* Animated neon music waves */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">

                {/* Left flowing wave */}
                <svg
                    viewBox="0 0 600 400"
                    preserveAspectRatio="none"
                    className="absolute left-0 top-[28%] h-[45%] w-full opacity-80"
                >
                    <defs>
                        <linearGradient id="leftWave" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.1" />
                            <stop offset="50%" stopColor="#d946ef" stopOpacity="0.9" />
                            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.1" />
                        </linearGradient>
                    </defs>

                    <path
                        d="M-50 180 C100 20 130 350 280 180 S450 40 650 190"
                        fill="none"
                        stroke="url(#leftWave)"
                        strokeWidth="2"
                        className="animate-pulse"
                    />

                    <path
                        d="M-50 200 C100 40 130 370 280 200 S450 60 650 210"
                        fill="none"
                        stroke="#a855f7"
                        strokeWidth="1"
                        opacity="0.5"
                        className="animate-pulse"
                    />
                </svg>

                {/* Right flowing wave */}
                <svg
                    viewBox="0 0 600 400"
                    preserveAspectRatio="none"
                    className="absolute left-0 top-[35%] h-[45%] w-full opacity-70"
                >
                    <path
                        d="M-50 220 C100 380 180 20 320 190 S480 350 650 150"
                        fill="none"
                        stroke="#9333ea"
                        strokeWidth="2"
                        className="animate-pulse"
                    />

                    <path
                        d="M-50 240 C100 400 180 40 320 210 S480 370 650 170"
                        fill="none"
                        stroke="#d946ef"
                        strokeWidth="1"
                        opacity="0.6"
                        className="animate-pulse"
                    />
                </svg>
            </div>

            {/* Floating music notes */}
            <span className="absolute left-[18%] top-[30%] animate-bounce text-3xl text-purple-300">
                ♪
            </span>

            <span className="absolute right-[18%] top-[45%] animate-pulse text-4xl text-violet-300">
                ♫
            </span>

            <span className="absolute bottom-[25%] left-[25%] animate-bounce text-2xl text-purple-400">
                ♪
            </span>

            <span className="absolute right-[25%] bottom-[25%] animate-pulse text-2xl text-fuchsia-300">
                ♬
            </span>

            {/* Main content */}
            <div className="relative z-10 flex flex-col items-center">

                {/* Sonexa logo */}
                <div className="animate-pulse">
                    <img
                        src="/assets/sonexa-logo.png"
                        alt="Sonexa Logo"
                        className="h-36 w-36 object-contain drop-shadow-[0_0_30px_rgba(168,85,247,0.7)]"
                    />
                </div>

                {/* Brand name */}
                <h1 className="mt-6 text-5xl font-bold tracking-wider">
                    Sonexa
                </h1>

                <p className="mt-2 text-[11px] tracking-[4px] text-purple-300">
                    YOUR MUSIC. YOUR WORLD.
                </p>

                {/* Animated equalizer */}
                <div className="mt-10 flex h-12 items-center gap-1.5">
                    {Array.from({ length: 9 }).map((_, index) => (
                        <span
                            key={index}
                            className="h-5 w-1 rounded-full bg-purple-400 animate-pulse"
                            style={{
                                animationDelay: `${index * 120}ms`,
                                animationDuration: `${500 + (index % 3) * 200}ms`,
                            }}
                        />
                    ))}
                </div>

                {/* Actual startup progress */}
                <div
                    className="mt-6 h-1.5 w-36 overflow-hidden rounded-full bg-white/15"
                    role="progressbar"
                    aria-valuenow={Math.round(safeProgress)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 via-violet-400 to-fuchsia-400 shadow-[0_0_12px_rgba(168,85,247,0.8)] transition-all duration-500 ease-out"
                        style={{ width: `${safeProgress}%` }}
                    />
                </div>

                <p className="mt-3 text-xs tabular-nums text-violet-300">
                    {Math.round(safeProgress)}%
                </p>

                <p className="mt-2 text-xs text-violet-300">
                    Feel every beat
                </p>
            </div>
        </div>
    );
}
