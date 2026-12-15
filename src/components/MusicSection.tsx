
import type { MusicCardData, MusicSectionData } from '../data';
import MusicCard from './MusicCard';

type MusicSectionProps = {
  section: MusicSectionData;
  onSelectCard: (card: MusicCardData) => void;
};

export default function MusicSection({
  section,
  onSelectCard,
}: MusicSectionProps) {
  return (
    <section className="mb-10 w-full min-w-0">

      {/* Section heading */}
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          {section.title}
        </h2>
      </div>

      {/* Music cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {section.cards.map((card) => (
          <MusicCard
            key={card.id}
            card={card}
            onSelect={onSelectCard}
          />
        ))}
      </div>

    </section>
  );
}
