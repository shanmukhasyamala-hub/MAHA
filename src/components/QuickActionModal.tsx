import React, { useState } from 'react';
import { BookHeart, CalendarPlus, CheckSquare, Droplets, ShoppingBag, X } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import { getTodayISO } from '../utils/healthLogic';

interface QuickActionModalProps {
  open: boolean;
  onClose: () => void;
}

type QuickTab = 'task' | 'shopping' | 'event' | 'diary';

export const QuickActionModal: React.FC<QuickActionModalProps> = ({ open, onClose }) => {
  const { addTask, addShoppingItem, addCalendarEvent, addDiaryEntry, logWaterGlass, pushToast } = useMaha();
  const [tab, setTab] = useState<QuickTab>('task');
  const [title, setTitle] = useState('');
  const [extra, setExtra] = useState('');
  const [date, setDate] = useState(getTodayISO());

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (tab === 'task') {
      addTask({
        title: title.trim(),
        category: 'Personal',
        dueDate: date,
        priority: 'medium',
        recurring: 'none',
        completed: false,
      });
    } else if (tab === 'shopping') {
      addShoppingItem({
        listName: 'Weekly Market',
        name: title.trim(),
        category: 'Groceries',
        quantity: extra.trim() || '1 unit',
        estimatedPrice: 80,
        priority: 'normal',
        purchased: false,
      });
      pushToast('Added to Shopping', `"${title.trim()}" added to Weekly Market.`, 'success');
    } else if (tab === 'event') {
      addCalendarEvent({
        title: title.trim(),
        date,
        category: 'Personal',
        recurring: 'none',
        notes: extra.trim() || undefined,
      });
    } else if (tab === 'diary') {
      addDiaryEntry({
        date,
        title: title.trim(),
        content: extra.trim() || title.trim(),
        mood: 'peaceful',
        isFavorite: false,
      });
    }
    setTitle('');
    setExtra('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Action"
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--maha-surface)] border border-[var(--maha-border)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold">Quick Add</h2>
          <button
            type="button"
            aria-label="Close quick add"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-[var(--maha-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* One-tap Water Log */}
        <button
          type="button"
          onClick={() => {
            logWaterGlass(1);
            pushToast('Hydration Logged', '+1 glass of water added to today’s count.', 'success');
            onClose();
          }}
          className="w-full mb-4 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)] text-sm font-medium cursor-pointer"
        >
          <Droplets className="w-4 h-4" />
          <span>+1 Glass of Water Right Now</span>
        </button>

        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--maha-surface-alt)] mb-4">
          {[
            { id: 'task' as QuickTab, label: 'Task', icon: CheckSquare },
            { id: 'shopping' as QuickTab, label: 'Shop', icon: ShoppingBag },
            { id: 'event' as QuickTab, label: 'Event', icon: CalendarPlus },
            { id: 'diary' as QuickTab, label: 'Note', icon: BookHeart },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[var(--maha-surface)] text-[var(--maha-text)] shadow-xs'
                    : 'text-[var(--maha-text-muted)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="qa-title" className="block text-xs font-medium mb-1">
              {tab === 'task' && 'What needs to be done?'}
              {tab === 'shopping' && 'Grocery or Item Name'}
              {tab === 'event' && 'Event Title'}
              {tab === 'diary' && 'Memory Title'}
            </label>
            <input
              id="qa-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                tab === 'task'
                  ? 'e.g. Call plumber for kitchen tap'
                  : tab === 'shopping'
                  ? 'e.g. Fresh Palakura (Spinach)'
                  : tab === 'event'
                  ? 'e.g. Family Dinner at Amma’s'
                  : 'e.g. Peaceful evening tea on balcony'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
          </div>

          {tab !== 'shopping' && (
            <div>
              <label htmlFor="qa-date" className="block text-xs font-medium mb-1">Date</label>
              <input
                id="qa-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
          )}

          {tab !== 'task' && (
            <div>
              <label htmlFor="qa-extra" className="block text-xs font-medium mb-1">
                {tab === 'shopping' ? 'Quantity' : tab === 'event' ? 'Notes (Optional)' : 'Diary Reflection'}
              </label>
              <input
                id="qa-extra"
                type="text"
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                placeholder={tab === 'shopping' ? 'e.g. 2 bunches' : 'Write a short note...'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl text-white font-medium text-sm cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            Save to MAHA
          </button>
        </form>
      </div>
    </div>
  );
};
