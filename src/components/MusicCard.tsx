
import { useState } from 'react';
import type { MusicCardData } from '../data';

type MusicCardProps = {
  card: MusicCardData;
  onSelect: (card: MusicCardData) => void;
};

export default function MusicCard({ card, onSelect }: MusicCardProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <button
      className="group w-full min-w-0 rounded-xl bg-[#171727] p-3 text-left transition-all duration-300 hover:bg-[#25243b] hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      type="button"
      onClick={() => onSelect(card)}
    >
      <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-lg bg-[#25243b]">
        {!imageError ? (
          <img
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            src={card.image}
            alt={`${card.title} cover`}
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-purple-900 via-[#25243b] to-indigo-950">
            <span className="text-5xl">🎵</span>
            <span className="mt-2 text-xs font-semibold tracking-widest text-purple-200">
              SONEXA
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/10" />
      </div>

      <span className="block truncate text-sm font-semibold text-white">
        {card.title}
      </span>

      <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-gray-400">
        {card.description}
      </span>
    </button>
  );
}
