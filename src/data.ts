
export type MusicCardData = {
  id: number;
  image: string;
  title: string;
  description: string;
  audiusTrackId?: string;
};

export type MusicSectionData = {
  title: string;
  cards: MusicCardData[];
};

const description =
  'Your daily updates of the most played tracks and new favourites.';

export const musicSections: MusicSectionData[] = [
  {
    title: 'Trending now near you',
    cards: [
      {
        id: 2,
        image: '/assets/card2img.jpeg',
        title: 'Trending Mix',
        description,
      },
      {
        id: 3,
        image: '/assets/card3img.jpeg',
        title: 'Daily Mix',
        description,
      },
      {
        id: 4,
        image: '/assets/card4img.jpeg',
        title: 'Discover Weekly',
        description,
      },
    ],
  },
];

export const currentTrack = {
  title: 'Daylight',
  artist: 'David Kushner',
  image: '/assets/card3img.jpeg',
  duration: '3:33',
};
