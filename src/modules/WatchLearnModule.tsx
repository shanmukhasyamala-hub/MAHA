import React, { useState } from 'react';
import { BookmarkPlus, ExternalLink, PlaySquare, Search, Trash2 } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { SavedVideo } from '../types/maha';

const TOPIC_CHIPS: { label: string; category: SavedVideo['category']; query: string }[] = [
  { label: 'Telugu Cooking', category: 'Telugu Cooking', query: 'healthy telugu home cooking curry recipes' },
  { label: 'Balcony Gardening', category: 'Gardening', query: 'indian home balcony tulsi jasmine gardening tips' },
  { label: 'Devotional Songs', category: 'Devotional', query: 'peaceful morning telugu devotional bhajans stotrams' },
  { label: 'Gentle Yoga', category: 'Yoga & Wellness', query: 'gentle morning yoga pranayama for women beginners' },
  { label: 'Home Organization', category: 'Home Organization', query: 'indian kitchen pantry home organization ideas' },
];

interface DiscoveryItem {
  id: string;
  title: string;
  channel: string;
  url: string;
  category: SavedVideo['category'];
  query: string;
}

export const WatchLearnModule: React.FC = () => {
  const { userData, addSavedVideo, deleteSavedVideo } = useMaha();
  const [query, setQuery] = useState('');
  const [playlistFilter, setPlaylistFilter] = useState<'All' | SavedVideo['playlist']>('All');
  const [results, setResults] = useState<DiscoveryItem[]>([]);
  const [searching, setSearching] = useState(false);

  if (!userData) return null;

  const envYoutubeKey =
    ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_YOUTUBE_API_KEY || '').trim();
  const ytKey = (userData.profile.preferences.youtubeApiKey || envYoutubeKey).trim();

  const buildSafeYouTubeSearchUrl = (q: string) =>
    `https://www.youtube.com/results?search_query=${encodeURIComponent(q.trim())}`;

  const runSearch = async (searchText: string, category: SavedVideo['category'] = 'Telugu Cooking') => {
    const clean = searchText.trim();
    if (!clean) return;
    setQuery(clean);
    setSearching(true);

    if (ytKey) {
      try {
        const res = await fetch(
          `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=6&q=${encodeURIComponent(clean)}&key=${encodeURIComponent(ytKey)}`
        );
        if (res.ok) {
          const data = await res.json();
          const mapped: DiscoveryItem[] = (data.items || []).map(
            (item: { id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string } }, idx: number) => ({
              id: item.id?.videoId || `yt-${idx}`,
              title: item.snippet?.title || clean,
              channel: item.snippet?.channelTitle || 'YouTube',
              url: item.id?.videoId
                ? `https://www.youtube.com/watch?v=${item.id.videoId}`
                : buildSafeYouTubeSearchUrl(clean),
              category,
              query: clean,
            })
          );
          if (mapped.length > 0) {
            setResults(mapped);
            setSearching(false);
            return;
          }
        }
      } catch {
        // Fall through cleanly to verified search URLs
      }
    }

    // Verified safe YouTube search links (never inventing fake watch?v= IDs)
    const fallbackItems: DiscoveryItem[] = [
      {
        id: `q-main-${Date.now()}`,
        title: `${clean} — Top Videos on YouTube`,
        channel: 'YouTube Verified Search',
        url: buildSafeYouTubeSearchUrl(clean),
        category,
        query: clean,
      },
      {
        id: `q-telugu-${Date.now()}`,
        title: `${clean} in Telugu`,
        channel: 'YouTube Verified Search',
        url: buildSafeYouTubeSearchUrl(`${clean} telugu`),
        category,
        query: `${clean} telugu`,
      },
      {
        id: `q-step-${Date.now()}`,
        title: `${clean} — Easy Step-by-Step Guide`,
        channel: 'YouTube Verified Search',
        url: buildSafeYouTubeSearchUrl(`${clean} easy step by step`),
        category,
        query: `${clean} easy step by step`,
      },
    ];
    setResults(fallbackItems);
    setSearching(false);
  };

  const filteredSaved = userData.savedVideos.filter(
    (v) => playlistFilter === 'All' || v.playlist === playlistFilter
  );

  return (
    <div className="space-y-6">
      {/* Discovery Search Card */}
      <section className="maha-card p-5 space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold">Watch &amp; Learn — YouTube Discovery</h2>
          <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
            Search Telugu cooking, gardening, devotional chants, yoga, or home organization.{' '}
            {ytKey ? 'YouTube Data API connected.' : 'Using verified YouTube search links (optional YouTube API key configurable in .env).'}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(query);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--maha-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Gutti vankaya curry telugu, Morning pranayama, Tulsi plant care..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-xl text-white text-sm font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            {searching ? 'Searching...' : 'Discover'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {TOPIC_CHIPS.map((topic) => (
            <button
              key={topic.label}
              type="button"
              onClick={() => void runSearch(topic.query, topic.category)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--maha-surface-alt)] hover:bg-[var(--deity-accent-soft)] text-[var(--maha-text)] cursor-pointer"
            >
              {topic.label}
            </button>
          ))}
        </div>

        {results.length > 0 && (
          <div className="pt-4 border-t border-[var(--maha-border)] space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--maha-text-muted)]">Discovery Results</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {results.map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-[var(--maha-surface-alt)] flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold leading-snug">{item.title}</p>
                    <p className="text-xs text-[var(--maha-text-muted)] mt-1">{item.channel}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--deity-accent)] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Watch on YouTube</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        addSavedVideo({
                          title: item.title,
                          channel: item.channel,
                          category: item.category,
                          searchQuery: item.query,
                          videoUrl: item.url,
                          playlist: 'Watch Later',
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Saved Playlists & Favorites */}
      <section className="maha-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PlaySquare className="w-5 h-5 text-[var(--deity-accent)]" />
            <h3 className="font-display text-lg font-semibold">Saved Videos &amp; Playlists</h3>
          </div>
          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[var(--maha-surface-alt)]">
            {(['All', 'Watch Later', 'Favorites', 'Saved', 'Recently Viewed'] as const).map((pl) => (
              <button
                key={pl}
                type="button"
                onClick={() => setPlaylistFilter(pl)}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  playlistFilter === pl ? 'bg-[var(--maha-surface)] shadow-xs' : 'text-[var(--maha-text-muted)]'
                }`}
              >
                {pl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSaved.map((vid) => (
            <div key={vid.id} className="p-4 rounded-xl bg-[var(--maha-surface-alt)] flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-[var(--deity-accent)] font-medium">
                  {vid.category} · {vid.playlist}
                </p>
                <p className="font-semibold text-sm">{vid.title}</p>
                <p className="text-xs text-[var(--maha-text-muted)]">{vid.channel}</p>
                <a
                  href={vid.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-[var(--deity-accent)] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open on YouTube</span>
                </a>
              </div>
              <button
                type="button"
                aria-label={`Remove ${vid.title}`}
                onClick={() => deleteSavedVideo(vid.id)}
                className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
