import React, { useState } from 'react';
import { Bell, Check, Clock, Volume2, X } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import {
  buildAddressee,
  formatPersonalizedNotification,
  getProfileDisplayName,
  getSpeechLocaleForNotification,
} from '../utils/notificationEngine';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({ open, onClose }) => {
  const {
    userData,
    markNotificationCompleted,
    markNotificationRead,
    snoozeNotification,
    markAllNotificationsRead,
    triggerPersonalizedNotification,
  } = useMaha();

  const [filter, setFilter] = useState<'active' | 'completed'>('active');
  const [permState, setPermState] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  if (!open || !userData) return null;

  const { profile, notifications } = userData;
  const notifLang = profile.notificationLanguage;
  const notifName = getProfileDisplayName(profile);
  const prefixAmma = profile.preferences.prefixAmma;

  const visible = notifications.filter((n) => (filter === 'active' ? !n.completed : n.completed));

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const res = await Notification.requestPermission();
    setPermState(res);
  };

  const speakMessage = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = getSpeechLocaleForNotification(notifLang);
    utt.rate = profile.preferences.voiceRate;
    window.speechSynthesis.speak(utt);
  };

  const langLabel =
    notifLang === 'te' ? 'తెలుగు Script' : notifLang === 'te-rom' ? 'Roman Telugu' : 'English';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Smart Notification Centre"
        className="w-full max-w-md h-full bg-[var(--maha-surface)] border-l border-[var(--maha-border)] flex flex-col shadow-2xl"
      >
        <div className="p-5 border-b border-[var(--maha-border)] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Smart Notification Centre</h2>
            <p className="text-xs text-[var(--maha-text-muted)]">
              Language: {langLabel} · Addressed as {buildAddressee(notifName, prefixAmma, notifLang)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-[var(--maha-surface-alt)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[var(--maha-border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--maha-surface-alt)]">
            <button
              type="button"
              onClick={() => setFilter('active')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filter === 'active'
                  ? 'bg-[var(--maha-surface)] text-[var(--maha-text)] shadow-xs'
                  : 'text-[var(--maha-text-muted)]'
              }`}
            >
              Active ({notifications.filter((n) => !n.completed).length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('completed')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filter === 'completed'
                  ? 'bg-[var(--maha-surface)] text-[var(--maha-text)] shadow-xs'
                  : 'text-[var(--maha-text-muted)]'
              }`}
            >
              Completed ({notifications.filter((n) => n.completed).length})
            </button>
          </div>

          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="text-xs font-medium text-[var(--deity-accent)] hover:underline cursor-pointer"
          >
            Mark all read
          </button>
        </div>

        {/* Browser permission & Quick test */}
        <div className="px-5 py-3 bg-[var(--maha-surface-alt)] border-b border-[var(--maha-border)] flex items-center justify-between gap-2">
          {permState === 'default' ? (
            <button
              type="button"
              onClick={requestBrowserPermission}
              className="text-xs font-medium text-[var(--deity-accent)] hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Browser Push Alerts</span>
            </button>
          ) : (
            <span className="text-xs text-[var(--maha-text-muted)]">
              Browser Alerts: {permState === 'granted' ? 'Enabled' : 'In-App Ready'}
            </span>
          )}
          <button
            type="button"
            onClick={() => triggerPersonalizedNotification('water', 'Hydration Reminder', {})}
            className="px-2.5 py-1 rounded-lg text-xs font-medium text-white cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            Test Alert
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--maha-border)]">
          {visible.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--maha-text-muted)]">
              No {filter} notifications right now. Everything is calm and up to date.
            </div>
          ) : (
            visible.map((notif) => {
              const message = formatPersonalizedNotification({
                language: notifLang,
                name: notifName,
                prefixAmma,
                category: notif.category,
                params: notif.params,
              });
              return (
                <div
                  key={notif.id}
                  onClick={() => markNotificationRead(notif.id)}
                  className={`p-4 transition-colors ${
                    !notif.read ? 'bg-[var(--deity-accent-soft)]/35' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--maha-text-muted)]">
                        {notif.title} · <span className="font-mono-num">{notif.scheduledTime}</span>
                        {notif.snoozedUntil ? ` · Snoozed until ${notif.snoozedUntil}` : ''}
                      </p>
                      <p className="mt-1 text-sm font-medium text-[var(--maha-text)] leading-snug">
                        {message}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Read "${notif.title}" aloud`}
                      onClick={(e) => {
                        e.stopPropagation();
                        speakMessage(message);
                      }}
                      className="p-2 rounded-lg text-[var(--maha-text-muted)] hover:text-[var(--deity-accent)] hover:bg-[var(--maha-surface-alt)] shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  {!notif.completed && (
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          markNotificationCompleted(notif.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--maha-surface-alt)] hover:bg-[var(--deity-accent-soft)] text-[var(--maha-text)] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Done</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          snoozeNotification(notif.id, 30);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--maha-border)] text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Snooze 30m</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
