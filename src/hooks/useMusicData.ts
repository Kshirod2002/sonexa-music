import { useCallback, useEffect, useState } from 'react';

import {
  getTrendingTracks,
  getBollywoodTracks,
  getSouthIndianTracks,
  getSambalpuriTracks,
  getBhajanTracks,
  getTracksByLanguage,
  type AudiusTrack,
  type TrendingLanguage,
  getTracksByKPopLanguage,
type KPopLanguage,
} from '../services/audius';

import {
  searchJioSaavnSongs,
  type JioSaavnTrack,
} from '../services/jiosaavn';

import type { RegionalCategory } from '../types/music';

export const useMusicData = () => {
  // Audius categories
  const [trendingTracks, setTrendingTracks] =
    useState<AudiusTrack[]>([]);

  const [isLoadingMoreTrending, setIsLoadingMoreTrending] =
    useState(false);

  const [hasMoreTrending, setHasMoreTrending] = useState(true);

  const [trendingLoadError, setTrendingLoadError] =
    useState<string | null>(null);

  const [bollywoodTracks, setBollywoodTracks] =
    useState<AudiusTrack[]>([]);

  const [southIndianTracks, setSouthIndianTracks] =
    useState<AudiusTrack[]>([]);

  const [punjabiTracks, setPunjabiTracks] =
    useState<AudiusTrack[]>([]);

  const [ollywoodTracks, setOllywoodTracks] =
    useState<AudiusTrack[]>([]);

  const [sambalpuriTracks, setSambalpuriTracks] =
    useState<AudiusTrack[]>([]);

    const [bhojpuriTracks, setBhojpuriTracks] =
  useState<AudiusTrack[]>([]);

  const [bhajanTracks, setBhajanTracks] =
    useState<AudiusTrack[]>([]);

  // K-Pop Zone
const [selectedKPopLanguage, setSelectedKPopLanguage] =
  useState<KPopLanguage>('Korean');

const [kPopTracks, setKPopTracks] = useState<AudiusTrack[]>([]);
const [isLoadingKPop, setIsLoadingKPop] = useState(false);
const [isLoadingMoreKPop, setIsLoadingMoreKPop] = useState(false);
const [kPopOffset, setKPopOffset] = useState(10);
const [hasMoreKPop, setHasMoreKPop] = useState(true);

  // Trending language filter
  const [selectedTrendingLanguage, setSelectedTrendingLanguage] =
    useState<TrendingLanguage | 'All'>('All');

  const [languageTrendingTracks, setLanguageTrendingTracks] =
    useState<AudiusTrack[]>([]);

  const [loadingLanguageTracks, setLoadingLanguageTracks] =
    useState(false);

  const [loadingCategory, setLoadingCategory] =
    useState<RegionalCategory | null>(null);

  const [loadedMoreCategories, setLoadedMoreCategories] =
    useState<RegionalCategory[]>([]);

// JioSaavn pagination
const [odiaPage, setOdiaPage] = useState(1);
const [sambalpuriPage, setSambalpuriPage] = useState(1);
const [bhojpuriPage, setBhojpuriPage] = useState(1);
const [bhajanPage, setBhajanPage] = useState(0);
const [hindiTracks, setHindiTracks] = useState<AudiusTrack[]>([]);
const [hindiPage, setHindiPage] = useState(1);
const [punjabiPage, setPunjabiPage] = useState(1);

const [hasMoreOdia, setHasMoreOdia] = useState(true);
const [hasMoreSambalpuri, setHasMoreSambalpuri] = useState(true);
const [hasMoreBhojpuri, setHasMoreBhojpuri] = useState(true);
const [hasMoreBhajan, setHasMoreBhajan] = useState(true);
const [hasMoreHindi, setHasMoreHindi] = useState(true);
const [hasMorePunjabi, setHasMorePunjabi] = useState(true);

const RECENT_RELEASES_CACHE_KEY = 'sonexa_recent_releases';
const RECENT_RELEASES_LAST_FETCH_KEY = 'sonexa_recent_releases_last_fetch';
const RECENT_RELEASES_CACHE_DURATION = 24 * 60 * 60 * 1000;

  // Recent releases
  const [recentReleaseTracks, setRecentReleaseTracks] =
    useState<JioSaavnTrack[]>([]);

  const [isLoadingRecentReleases, setIsLoadingRecentReleases] =
    useState(false);

  // Audius regional pagination
  const [regionalOffsets, setRegionalOffsets] = useState<
    Record<RegionalCategory, number>
    >({
    bollywood: 10,
    hindi: 10,
    southIndian: 10,
    punjabi: 10,
    ollywood: 10,
    sambalpuri: 10,
    bhojpuri: 10,
    bhajan: 10,
    kpop: 10,
  });

  const [hasMoreRegional, setHasMoreRegional] = useState<
    Record<RegionalCategory, boolean>
   >({
    bollywood: true,
    hindi: false,
    southIndian: true,
    punjabi: false,
    ollywood: true,
    sambalpuri: true,
    bhojpuri: true,
    bhajan: true,
    kpop: true,
  });

  // Initial loading state
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Load Audius trending music.
  useEffect(() => {
    let active = true;

    const fetchTrendingMusic = async () => {
      try {
        setIsLoading(true);
        setApiError(null);

        const tracks = await getTrendingTracks(10, 0);

        if (active) {
          setTrendingTracks(tracks);
          setHasMoreTrending(tracks.length === 10);
        }
      } catch (error) {
        console.error('Audius API Error:', error);

        if (active) {
          setApiError('Unable to load trending music.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void fetchTrendingMusic();

    return () => {
      active = false;
    };
  }, []);

  // Load regional Audius categories.
  useEffect(() => {
    let active = true;

    const fetchRegionalMusic = async () => {
      const results = await Promise.allSettled([
        getBollywoodTracks(10),
        getSouthIndianTracks(10),
        getSambalpuriTracks(10),
      ]);

      if (!active) return;

      const setters = [
        setBollywoodTracks,
        setSouthIndianTracks,
        setSambalpuriTracks,
      ];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
         if (index === 2) {
  // Keep existing Sambalpuri Audius + JioSaavn merge.
  setSambalpuriTracks((previous) =>
    Array.from(
      new Map(
        [...previous, ...result.value].map((track) => [
          track.id,
          track,
        ])
      ).values()
    )
  );
} else {
  setters[index](result.value);
}
        } else {
          console.error(
            'Music category fetch failed:',
            result.reason
          );
        }
      });
    };

    void fetchRegionalMusic();

    return () => {
      active = false;
    };
  }, []);

  // Load Odia and Sambalpuri songs from JioSaavn.
  useEffect(() => {
    let active = true;

   const fetchRegionalJioSaavnMusic = async () => {
  const [odiaResult, sambalpuriResult, bhojpuriResult,punjabiResult,
] =
    await Promise.allSettled([
      searchJioSaavnSongs('Odia songs', 10, 0),
      searchJioSaavnSongs('Sambalpuri songs', 10, 0),
      searchJioSaavnSongs('Bhojpuri songs', 10, 0),
      searchJioSaavnSongs('Punjabi songs', 10, 0),
    ]);

      if (!active) return;

     if (odiaResult.status === 'fulfilled') {
  const uniqueTracks = Array.from(
    new Map(
      odiaResult.value
        .filter((track) => track?.id)
        .map((track) => [track.id, track])
    ).values()
  );

  setOllywoodTracks(uniqueTracks);
  setHasMoreOdia(odiaResult.value.length === 10);
  setOdiaPage(1);
} else {
  console.error('JioSaavn Odia songs error:', odiaResult.reason);
  setOllywoodTracks([]);
  setHasMoreOdia(false);
}

    if (sambalpuriResult.status === 'fulfilled') {
  setHasMoreSambalpuri(sambalpuriResult.value.length === 10);

  setSambalpuriTracks((previous) => {
    const combined = [...previous, ...sambalpuriResult.value];

    return Array.from(
      new Map(combined.map((track) => [track.id, track])).values()
    );
  });
      } else {
        console.error(
          'JioSaavn Sambalpuri songs error:', sambalpuriResult.reason
        );
      }
      
if (bhojpuriResult.status === 'fulfilled') {
  setBhojpuriTracks((previous) =>
    Array.from(
      new Map(
        [...previous, ...bhojpuriResult.value].map((track) => [
          track.id,
          track,
        ])
      ).values()
    )
  );

  setHasMoreBhojpuri(bhojpuriResult.value.length === 10);
} else {
  console.error(
    'JioSaavn Bhojpuri songs error:',
    bhojpuriResult.reason
  );
}
if (punjabiResult.status === 'fulfilled') {
  const uniqueTracks = Array.from(
    new Map(
      punjabiResult.value
        .filter((track) => track?.id)
        .map((track) => [track.id, track])
    ).values()
  );

  setPunjabiTracks(uniqueTracks);
  setHasMorePunjabi(punjabiResult.value.length === 10);
  setPunjabiPage(1);
} else {
  console.error(
    'JioSaavn Punjabi songs error:',
    punjabiResult.reason
  );
}
    };

    void fetchRegionalJioSaavnMusic();

    return () => {
      active = false;
    };
  }, []);

  // Load initial Hindi Music from JioSaavn only.
useEffect(() => {
  let active = true;

  const fetchHindiMusic = async () => {
    try {
      const tracks = await searchJioSaavnSongs('Hindi songs', 10, 0);

      if (!active) return;

      const uniqueTracks = Array.from(
        new Map(
          tracks
            .filter((track) => track?.id)
            .map((track) => [track.id, track])
        ).values()
      );

      setHindiTracks(uniqueTracks);
      setHasMoreHindi(tracks.length === 10);
      setHindiPage(1);
    } catch (error) {
      console.error('JioSaavn Hindi music error:', error);
      if (active) {
        setHindiTracks([]);
        setHasMoreHindi(false);
      }
    }
  };

  void fetchHindiMusic();

  return () => {
    active = false;
  };
}, []);

// Load initial Bhajan songs: Audius first, JioSaavn only to fill.
useEffect(() => {
  let active = true;

  const fetchInitialBhajanMusic = async () => {
    const devotionalQueries = [
      'Odia bhajan',
      'Jagannath bhajan',
      'Hindi devotional songs',
      'Shiva bhajan',
      'Krishna bhajan',
    ];

    try {
      // 1. Fetch Audius first.
      const audiusTracks = await getBhajanTracks(10, 0);

      if (!active) return;

      const selectedIds = new Set<string>();

      const uniqueAudiusTracks = audiusTracks.filter((track) => {
        if (!track?.id || selectedIds.has(track.id)) {
          return false;
        }

        selectedIds.add(track.id);
        return true;
      });

      const finalTracks: AudiusTrack[] = [
        ...uniqueAudiusTracks.slice(0, 10),
      ];

      const audiusHasMore = audiusTracks.length === 10;

      setHasMoreRegional((previous) => ({
        ...previous,
        bhajan: audiusHasMore,
      }));

      // 2. Use JioSaavn only if Audius provides fewer than 10.
      let jioSaavnHasMore = true;

      if (finalTracks.length < 10) {
        for (const query of devotionalQueries) {
          const remaining = 10 - finalTracks.length;

          if (remaining <= 0) break;

          try {
            const tracks = await searchJioSaavnSongs(
              query,
              remaining,
              0
            );

            if (tracks.length === remaining) {
              jioSaavnHasMore = true;
            }

            for (const track of tracks) {
              if (!track?.id || selectedIds.has(track.id)) {
                continue;
              }

              selectedIds.add(track.id);
              finalTracks.push(track);

              if (finalTracks.length === 10) break;
            }
          } catch (error) {
            console.error(
              `JioSaavn Bhajan search failed (${query}):`,
              error
            );
          }
        }

        // Page 0 has now been used if JioSaavn was needed.
        setBhajanPage(1);
      } else {
        // JioSaavn has not been used yet.
        setBhajanPage(0);
      }

      if (!active) return;

      setBhajanTracks(finalTracks);

      setHasMoreBhajan(
        finalTracks.length < 10 || jioSaavnHasMore
      );
    } catch (error) {
      console.error('Initial Bhajan loading failed:', error);

      if (active) {
        setBhajanTracks([]);
        setHasMoreRegional((previous) => ({
          ...previous,
          bhajan: false,
        }));
        setHasMoreBhajan(true);
      }
    }
  };

  void fetchInitialBhajanMusic();

  return () => {
    active = false;
  };
}, []);

  // Load recent releases using a 24-hour localStorage cache.
  useEffect(() => {
    let active = true;

    const fetchRecentReleases = async () => {
      const cachedTracks = localStorage.getItem(
        RECENT_RELEASES_CACHE_KEY
      );

      const lastFetch = Number(
        localStorage.getItem(RECENT_RELEASES_LAST_FETCH_KEY) || 0
      );

      // Restore cached songs immediately.
      if (cachedTracks) {
        try {
          const parsedTracks = JSON.parse(cachedTracks);

          if (Array.isArray(parsedTracks)) {
            setRecentReleaseTracks(parsedTracks);
          }
        } catch (error) {
          console.error('Recent releases cache error:', error);
        }
      }

      // Skip API calls if the cache is still fresh.
      const cacheIsFresh =
        lastFetch > 0 &&
        Date.now() - lastFetch < RECENT_RELEASES_CACHE_DURATION;

      if (cacheIsFresh) {
        return;
      }

      setIsLoadingRecentReleases(true);

      try {
        const recentReleaseQueries = [
          'latest Bollywood songs',
          'latest Odia songs',
          'latest Sambalpuri songs',
          'latest Punjabi songs',
          'latest Bhojpuri songs',
          'latest Tamil songs',
          'latest Telugu songs',
          'latest Malayalam songs',
          'latest Kannada songs',
          'latest bhajan songs',
        ];

        const results = await Promise.allSettled(
          recentReleaseQueries.map((query) =>
            searchJioSaavnSongs(query, 20, 0)
          )
        );

        if (!active) return;

        const successfulResults = results.filter(
          (result) => result.status === 'fulfilled'
        );

        // Keep existing cached songs if every request fails.
        if (successfulResults.length === 0) {
          return;
        }

        const newTracks = results.flatMap((result) =>
          result.status === 'fulfilled' ? result.value : []
        );

        const uniqueTracks = Array.from(
          new Map(
            newTracks
              .filter((track) => track?.id)
              .map((track) => [track.id, track])
          ).values()
        );

        // Merge fresh results with cached songs.
        const mergedTracks = Array.from(
          new Map(
            [...uniqueTracks, ...(
              cachedTracks ? JSON.parse(cachedTracks) : []
            )].map((track) => [track.id, track])
          ).values()
        );

        setRecentReleaseTracks(mergedTracks);

        localStorage.setItem(
          RECENT_RELEASES_CACHE_KEY,
          JSON.stringify(mergedTracks)
        );

        localStorage.setItem(
          RECENT_RELEASES_LAST_FETCH_KEY,
          String(Date.now())
        );
      } catch (error) {
        console.error('Recent releases fetch error:', error);
      } finally {
        if (active) {
          setIsLoadingRecentReleases(false);
        }
      }
    };

    void fetchRecentReleases();

    return () => {
      active = false;
    };
  }, []);


  // Load trending songs for the selected language.
  const handleSelectTrendingLanguage = useCallback(
    async (language: TrendingLanguage | 'All') => {
      setSelectedTrendingLanguage(language);

      if (language === 'All') {
        setLanguageTrendingTracks([]);
        return;
      }

      setLoadingLanguageTracks(true);
      setLanguageTrendingTracks([]);

      try {
        const tracks = await getTracksByLanguage(language, 100);

        setLanguageTrendingTracks(
          Array.from(
            new Map(
              tracks
                .filter((track) => track?.id)
                .map((track) => [track.id, track])
            ).values()
          )
        );
      } catch (error) {
        console.error(
          `Failed to load ${language} trending songs:`,
          error
        );

        setLanguageTrendingTracks([]);
      } finally {
        setLoadingLanguageTracks(false);
      }
    },
    []
  );

// Load the selected K-Pop Zone language
const handleSelectKPopLanguage = useCallback(
  async (language: KPopLanguage) => {
    setSelectedKPopLanguage(language);
    setIsLoadingKPop(true);
    setKPopTracks([]);
    setKPopOffset(10);
    setHasMoreKPop(true);

    try {
      const tracks = await getTracksByKPopLanguage(language, 10, 0);

      const uniqueTracks = Array.from(
        new Map(
          tracks
            .filter((track) => track?.id)
            .map((track) => [track.id, track])
        ).values()
      );

      setKPopTracks(uniqueTracks);
      setHasMoreKPop(tracks.length === 10);
    } catch (error) {
      console.error(`Failed to load ${language} music:`, error);
      setKPopTracks([]);
      setHasMoreKPop(false);
    } finally {
      setIsLoadingKPop(false);
    }
  },
  []
);

// Load Korean music when Sonexa opens
useEffect(() => {
  void handleSelectKPopLanguage('Korean');
}, [handleSelectKPopLanguage]);

// Load more K-Pop Zone tracks
const handleLoadMoreKPop = useCallback(async () => {
  if (isLoadingMoreKPop || !hasMoreKPop) return;

  setIsLoadingMoreKPop(true);

  try {
    const tracks = await getTracksByKPopLanguage(
      selectedKPopLanguage,
      10,
      kPopOffset
    );

    setKPopTracks((previous) => {
      const existingIds = new Set(previous.map((track) => track.id));

      const uniqueNewTracks = tracks.filter(
        (track) => track?.id && !existingIds.has(track.id)
      );

      return [...previous, ...uniqueNewTracks];
    });

    setKPopOffset((previous) => previous + 10);
    setHasMoreKPop(tracks.length === 10);
  } catch (error) {
    console.error('Unable to load more K-Pop tracks:', error);
    throw error;
  } finally {
    setIsLoadingMoreKPop(false);
  }
}, [
  selectedKPopLanguage,
  kPopOffset,
  hasMoreKPop,
  isLoadingMoreKPop,
]);

  // Load the next page of Audius trending tracks.
  const handleLoadMoreTrending = useCallback(async () => {
    if (isLoadingMoreTrending || !hasMoreTrending) return;

    setIsLoadingMoreTrending(true);
    setTrendingLoadError(null);

    try {
      const nextTracks = await getTrendingTracks(
        10,
        trendingTracks.length
      );

      setTrendingTracks((previous) => {
        const existingIds = new Set(
          previous.map((track) => track.id)
        );

        const uniqueNewTracks = nextTracks.filter(
          (track) =>
            track?.id && !existingIds.has(track.id)
        );

        return [...previous, ...uniqueNewTracks];
      });

      if (nextTracks.length < 10) {
        setHasMoreTrending(false);
      }
    } catch (error) {
      console.error(
        'Unable to load more trending tracks:',
        error
      );

      setTrendingLoadError(
        'Could not load more trending songs. Please try again.'
      );
    } finally {
      setIsLoadingMoreTrending(false);
    }
  }, [
    hasMoreTrending,
    isLoadingMoreTrending,
    trendingTracks.length,
  ]);

  // Load the next 10 songs for a regional category.
  const handleLoadMoreCategory = useCallback(
    async (category: RegionalCategory) => {
             if (loadingCategory) return 0;

      setLoadingCategory(category);

      try {
        let newTracks: AudiusTrack[] = [];

// Bhojpuri uses JioSaavn only.
if (
  category !== 'hindi' &&
  category !== 'punjabi' &&
  category !== 'bhojpuri' &&
  category !== 'sambalpuri' &&
  category !== 'ollywood' &&
  hasMoreRegional[category]
) {
          let tracks: AudiusTrack[] = [];

          switch (category) {
            case 'bollywood':
              tracks = await getBollywoodTracks(
                10,
                regionalOffsets.bollywood
              );
              break;

            case 'southIndian':
              tracks = await getSouthIndianTracks(
                10,
                regionalOffsets.southIndian
              );
              break;        

            case 'bhajan':
              tracks = await getBhajanTracks(
                10,
                regionalOffsets.bhajan
              );
              break;
          }

          newTracks = [...newTracks, ...tracks];

          setRegionalOffsets((previous) => ({
            ...previous,
            [category]: previous[category] + 10,
          }));

          setHasMoreRegional((previous) => ({
            ...previous,
            [category]: tracks.length === 10,
          }));
        }

        // Fetch the next JioSaavn page for Hindi Music.
if (category === 'hindi' && hasMoreHindi) {
  const tracks = await searchJioSaavnSongs(
    'Hindi songs',
    10,
    hindiPage
  );

  newTracks = [...newTracks, ...tracks];

  setHindiPage((previous) => previous + 1);
  setHasMoreHindi(tracks.length === 10);
}
        // Fetch the next JioSaavn page for Ollywood.
        if (category === 'ollywood' && hasMoreOdia) {
          const tracks = await searchJioSaavnSongs(
            'Odia songs',
            10,
            odiaPage
          );

          newTracks = [...newTracks, ...tracks];

          setOdiaPage((previous) => previous + 1);
          setHasMoreOdia(tracks.length === 10);
        }

      // Fetch the next JioSaavn page for Sambalpuri.
if (category === 'sambalpuri' && hasMoreSambalpuri) {
  const tracks = await searchJioSaavnSongs(
    'Sambalpuri songs',
    10,
    sambalpuriPage
  );

  newTracks = [...newTracks, ...tracks];

  setSambalpuriPage((previous) => previous + 1);
  setHasMoreSambalpuri(tracks.length === 10);
}

// Fetch the next JioSaavn page for Punjabi Music.
if (category === 'punjabi' && hasMorePunjabi) {
  const tracks = await searchJioSaavnSongs(
    'Punjabi songs',
    10,
    punjabiPage
  );

  newTracks = [...newTracks, ...tracks];

  setPunjabiPage((previous) => previous + 1);
  setHasMorePunjabi(tracks.length === 10);
}

      // Fetch the next JioSaavn page for Bhojpuri.
if (category === 'bhojpuri' && hasMoreBhojpuri) {
  const tracks = await searchJioSaavnSongs(
    'Bhojpuri songs',
    10,
    bhojpuriPage
  );

  newTracks = [...newTracks, ...tracks];

  setBhojpuriPage((previous) => previous + 1);
  setHasMoreBhojpuri(tracks.length === 10);
}

        // Fetch the next JioSaavn page for Bhajan and devotional songs.

if (category === 'bhajan' && hasMoreBhajan) {
  const devotionalQueries = [
    'Odia bhajan',
    'Jagannath bhajan',
    'Hindi devotional songs',
    'Shiva bhajan',
    'Krishna bhajan',
  ];

  // IDs already loaded or fetched from Audius.
  const selectedIds = new Set([
    ...bhajanTracks.map((track) => track.id),
  ]);

  const audiusUniqueTracks = newTracks.filter((track) => {
    if (!track?.id || selectedIds.has(track.id)) {
      return false;
    }

    selectedIds.add(track.id);
    return true;
  });

  // Audius tracks are added first.
  newTracks = [...audiusUniqueTracks];

  // Fill only the remaining slots using JioSaavn.
  let remaining = 10 - newTracks.length;
  let jioSaavnHasMore = hasMoreBhajan;

  if (remaining > 0) {
    for (const query of devotionalQueries) {
      if (remaining === 0) break;

      try {
       const tracks = await searchJioSaavnSongs(
  query,
  10,
  bhajanPage
);

if (tracks.length === 10) {
  jioSaavnHasMore = true;
}

        for (const track of tracks) {
          if (!track?.id || selectedIds.has(track.id)) {
            continue;
          }

          selectedIds.add(track.id);
          newTracks.push(track);
          remaining--;

          if (remaining === 0) break;
        }
      } catch (error) {
        console.error(
          `JioSaavn Bhajan pagination failed (${query}):`,
          error
        );
      }
    }

    setBhajanPage((previous) => previous + 1);
  }

setHasMoreBhajan(jioSaavnHasMore);
}


        // Add new songs without duplicates and count actual additions.
let addedCount = 0;

const mergeTracks = (previous: AudiusTrack[]) => {
    const existingIds = new Set(previous.map((track) => track.id));

    const uniqueNewTracks = newTracks.filter(
        (track) => track?.id && !existingIds.has(track.id)
    );

    addedCount = uniqueNewTracks.length;

    return [...previous, ...uniqueNewTracks];
};

switch (category) {
  case 'hindi': {
    const existingIds = new Set(
        hindiTracks.map((track) => track.id)
    );

    const uniqueNewTracks = newTracks.filter(
        (track) => track?.id && !existingIds.has(track.id)
    );

    addedCount = uniqueNewTracks.length;

    setHindiTracks((previous) => {
        const previousIds = new Set(
            previous.map((track) => track.id)
        );

        return [
            ...previous,
            ...uniqueNewTracks.filter(
                (track) => !previousIds.has(track.id)
            ),
        ];
    });

    break;
}
case 'punjabi': {
  const existingIds = new Set(
    punjabiTracks.map((track) => track.id)
  );

  const uniqueNewTracks = newTracks.filter(
    (track) => track?.id && !existingIds.has(track.id)
  );

  addedCount = uniqueNewTracks.length;

  setPunjabiTracks((previous) => {
    const previousIds = new Set(
      previous.map((track) => track.id)
    );

    return [
      ...previous,
      ...uniqueNewTracks.filter(
        (track) => !previousIds.has(track.id)
      ),
    ];
  });

  break;
}
    case 'bollywood':
        setBollywoodTracks(mergeTracks);
        break;

    case 'southIndian':
        setSouthIndianTracks(mergeTracks);
        break;

    case 'ollywood':
        setOllywoodTracks(mergeTracks);
        break;

    case 'sambalpuri':
        setSambalpuriTracks(mergeTracks);
        break;

    case 'bhojpuri':
        setBhojpuriTracks(mergeTracks);
        break;

    case 'bhajan':
        setBhajanTracks(mergeTracks);
        break;
}

setLoadedMoreCategories((previous) =>
    previous.includes(category)
        ? previous
        : [...previous, category]
);

return addedCount;

      } catch (error) {
        console.error(
          `Failed to load ${category} songs:`,
          error
        );

        throw error;
      } finally {
        setLoadingCategory(null);
      }
    },
    [
  loadingCategory,
  regionalOffsets,
  hasMoreRegional,
  hasMoreOdia,
  hasMoreSambalpuri,
  hasMoreBhojpuri,
  hasMoreBhajan,
  hindiTracks,
hasMoreHindi,
hindiPage,
punjabiTracks,
hasMorePunjabi,
punjabiPage,
  odiaPage,
  sambalpuriPage,
  bhojpuriPage,
  bhajanPage,
],
  );

 
return {
  trendingTracks,
  isLoadingMoreTrending,
  hasMoreTrending,
  trendingLoadError,

  bollywoodTracks,
  southIndianTracks,
  punjabiTracks,
  ollywoodTracks,
  sambalpuriTracks,
  bhojpuriTracks,
  bhajanTracks,
  // K-Pop Zone
selectedKPopLanguage,
kPopTracks,
isLoadingKPop,
isLoadingMoreKPop,
hasMoreKPop,
handleSelectKPopLanguage,
handleLoadMoreKPop,

  selectedTrendingLanguage,
  languageTrendingTracks,
  loadingLanguageTracks,
  handleSelectTrendingLanguage,

  loadingCategory,
  loadedMoreCategories,
  handleLoadMoreCategory,

  hindiTracks,
  hasMoreHindi,
  punjabiPage,
 hasMorePunjabi,

odiaPage,
sambalpuriPage,
bhojpuriPage,
bhajanPage,
hasMoreOdia,
hasMoreSambalpuri,
hasMoreBhojpuri,
hasMoreBhajan,

  recentReleaseTracks,
  isLoadingRecentReleases,

  regionalOffsets,
  hasMoreRegional,

  isLoading,
  apiError,

  handleLoadMoreTrending,
};
};
