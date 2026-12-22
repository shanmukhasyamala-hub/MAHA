import React, { useState } from 'react';
import { BookHeart, Camera, Heart, Mic, Search, Trash2 } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { useVoiceAssistant } from '../hooks/useVoice';
import type { DiaryEntry } from '../types/maha';
import { getTodayISO } from '../utils/healthLogic';

const PROMPTS = [
  'How was your day today?',
  'What made you smile or feel peaceful?',
  'What are you grateful for right now?',
  'What gentle intention do you have for tomorrow?',
];

export const DiaryModule: React.FC = () => {
  const { userData, addDiaryEntry, toggleDiaryFavorite, deleteDiaryEntry } = useMaha();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [gratitude, setGratitude] = useState('');
  const [tomorrowPlan, setTomorrowPlan] = useState('');
  const [mood, setMood] = useState<DiaryEntry['mood']>('peaceful');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [favOnly, setFavOnly] = useState(false);

  const voice = useVoiceAssistant();

  if (!userData) return null;

  const filtered = userData.diaryEntries.filter((d) => {
    if (favOnly && !d.isFavorite) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.content.toLowerCase().includes(q) ||
      (d.gratitude || '').toLowerCase().includes(q)
    );
  });

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Write New Memory */}
      <section className="lg:col-span-5 maha-card p-5 space-y-4 h-fit">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookHeart className="w-5 h-5 text-[var(--deity-accent)]" />
            <h2 className="font-display text-lg font-semibold">Write in My Private Diary</h2>
          </div>
          <span className="text-xs text-[var(--maha-text-muted)]">Private to you</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setContent((prev) => (prev ? `${prev}\n\n${p} ` : `${p} `))}
              className="px-2.5 py-1 rounded-lg bg-[var(--maha-surface-alt)] text-[11px] text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] cursor-pointer"
            >
              + {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !content.trim()) return;
            addDiaryEntry({
              date: getTodayISO(),
              title: title.trim(),
              content: content.trim(),
              mood,
              gratitude: gratitude.trim() || undefined,
              tomorrowPlan: tomorrowPlan.trim() || undefined,
              isFavorite: false,
              photoDataUrl,
            });
            setTitle('');
            setContent('');
            setGratitude('');
            setTomorrowPlan('');
            setPhotoDataUrl(undefined);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Memory headline..."
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
          />

          <div className="relative">
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely from the heart or tap the mic to speak..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <button
              type="button"
              aria-label="Dictate diary reflection"
              onClick={() =>
                voice.startListening('en-IN', (txt) =>
                  setContent((prev) => (prev ? `${prev} ${txt}` : txt))
                )
              }
              className="absolute right-2.5 bottom-2.5 p-2 rounded-lg bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)] cursor-pointer"
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>

          <input
            type="text"
            value={gratitude}
            onChange={(e) => setGratitude(e.target.value)}
            placeholder="What are you grateful for today? (optional)"
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
          />

          <input
            type="text"
            value={tomorrowPlan}
            onChange={(e) => setTomorrowPlan(e.target.value)}
            placeholder="One gentle thing for tomorrow (optional)"
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Mood"
              value={mood}
              onChange={(e) => setMood(e.target.value as DiaryEntry['mood'])}
              className="px-3 py-1.5 rounded-lg bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs capitalize"
            >
              {['peaceful', 'grateful', 'joyful', 'reflective', 'tired'].map((m) => (
                <option key={m} value={m}>
                  Mood: {m}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--maha-border)] text-xs cursor-pointer">
              <Camera className="w-3.5 h-3.5" />
              <span>{photoDataUrl ? 'Photo Added' : 'Attach Photo'}</span>
              <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-white text-sm font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            Save Memory
          </button>
        </form>
      </section>

      {/* Diary History */}
      <section className="lg:col-span-7 space-y-4">
        <div className="maha-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[var(--maha-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your memories..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs cursor-pointer">
            <input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} />
            <span>Favorites only</span>
          </label>
        </div>

        {filtered.length === 0 ? (
          <div className="maha-card p-8 text-center text-sm text-[var(--maha-text-muted)]">
            No matching diary memories found.
          </div>
        ) : (
          filtered.map((entry) => (
            <article key={entry.id} className="maha-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold">{entry.title}</h3>
                  <p className="text-xs text-[var(--maha-text-muted)] mt-0.5 capitalize">
                    <span className="font-mono-num">{entry.date}</span> · {entry.mood}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={entry.isFavorite ? 'Remove from favorites' : 'Mark favorite'}
                    onClick={() => toggleDiaryFavorite(entry.id)}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      entry.isFavorite ? 'text-[var(--deity-accent)]' : 'text-[var(--maha-text-muted)]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${entry.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete diary ${entry.title}`}
                    onClick={() => deleteDiaryEntry(entry.id)}
                    className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {entry.photoDataUrl && (
                <img
                  src={entry.photoDataUrl}
                  alt={entry.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-60 object-cover rounded-xl"
                />
              )}

              <p className="text-sm leading-relaxed whitespace-pre-wrap">{entry.content}</p>

              {(entry.gratitude || entry.tomorrowPlan) && (
                <div className="pt-3 border-t border-[var(--maha-border)] text-xs text-[var(--maha-text-muted)] space-y-1">
                  {entry.gratitude && <p><strong className="text-[var(--maha-text)]">Gratitude:</strong> {entry.gratitude}</p>}
                  {entry.tomorrowPlan && <p><strong className="text-[var(--maha-text)]">Tomorrow:</strong> {entry.tomorrowPlan}</p>}
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
};
