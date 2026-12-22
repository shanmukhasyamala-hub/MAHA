import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { EmergencyContact } from '../types/maha';
import { buildEmergencyActionLinks, validateEmergencyContacts } from '../utils/shaktiEngine';
import { getProfileDisplayName } from '../utils/notificationEngine';

interface EmergencySosDrawerProps {
  open: boolean;
  onClose: () => void;
}

const EMPTY_CONTACT = (priority: 1 | 2 | 3 | 4 | 5): EmergencyContact => ({
  id: `em_draft_${priority}_${Date.now()}`,
  priority,
  name: '',
  relation: '',
  phone: '',
});

export const EmergencySosDrawer: React.FC<EmergencySosDrawerProps> = ({ open, onClose }) => {
  const { userData, saveEmergencyContacts } = useMaha();
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<EmergencyContact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [includeLocation, setIncludeLocation] = useState(true);
  const [locationText, setLocationText] = useState('');
  const [locating, setLocating] = useState(false);

  const savedContacts = userData?.emergencyContacts ?? [];
  const hasValidPrimary = validateEmergencyContacts(savedContacts).valid;

  useEffect(() => {
    if (!open || !userData) return;
    setLocationText(userData.profile.location || 'Hyderabad, India');
    if (userData.emergencyContacts.length === 0 || !validateEmergencyContacts(userData.emergencyContacts).valid) {
      setDrafts(
        userData.emergencyContacts.length > 0
          ? userData.emergencyContacts
          : [EMPTY_CONTACT(1)]
      );
      setEditing(true);
    } else {
      setDrafts(userData.emergencyContacts);
      setEditing(false);
    }
    setError(null);
  }, [open, userData]);

  if (!open || !userData) return null;

  const userName = getProfileDisplayName(userData.profile);

  const handleRequestClose = () => {
    if (!hasValidPrimary) {
      setError('Please save Contact 1 (Primary Emergency Contact) before closing SOS setup.');
      setEditing(true);
      return;
    }
    onClose();
  };

  const handleDetectLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationText(userData.profile.location || 'Hyderabad, India');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lon = pos.coords.longitude.toFixed(5);
        setLocationText(`https://maps.google.com/?q=${lat},${lon}`);
        setIncludeLocation(true);
        setLocating(false);
      },
      () => {
        setLocationText(userData.profile.location || 'Hyderabad, India');
        setLocating(false);
      },
      { timeout: 6000 }
    );
  };

  const updateDraft = (index: number, patch: Partial<EmergencyContact>) => {
    setDrafts((prev) => prev.map((c, idx) => (idx === index ? { ...c, ...patch } : c)));
    setError(null);
  };

  const addOptionalSlot = () => {
    if (drafts.length >= 5) return;
    const nextPriority = (drafts.length + 1) as 1 | 2 | 3 | 4 | 5;
    setDrafts((prev) => [...prev, EMPTY_CONTACT(nextPriority)]);
  };

  const removeOptionalSlot = (index: number) => {
    if (index === 0) return;
    setDrafts((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((c, idx) => ({ ...c, priority: (idx + 1) as 1 | 2 | 3 | 4 | 5 }))
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    // Keep Contact 1 + any non-empty optional contacts
    const cleaned = drafts.filter(
      (c, idx) => idx === 0 || c.name.trim() || c.relation.trim() || c.phone.trim()
    );
    const res = saveEmergencyContacts(cleaned);
    if (!res.ok) {
      setError(res.error || 'Please fill in Contact 1 (Name, Relationship, Phone).');
      return;
    }
    setError(null);
    setEditing(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick SOS Emergency Contacts"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
    >
      <div className="flex-1" onClick={handleRequestClose} />
      <aside className="w-full max-w-md h-full bg-[var(--maha-surface)] border-l-2 border-rose-500/70 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-rose-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">Quick SOS &amp; Emergency</h2>
              <p className="text-[11px] text-rose-100">
                1-Tap Call, SMS &amp; WhatsApp · Up to 5 Private Contacts
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close SOS drawer"
            onClick={handleRequestClose}
            className="p-2 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!editing ? (
            <>
              {/* Location Share Toggle */}
              <div className="p-3.5 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] space-y-2.5">
                <label className="flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-rose-600" />
                    <span>Include Location in SOS SMS / WhatsApp</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={includeLocation}
                    onChange={(e) => setIncludeLocation(e.target.checked)}
                    className="accent-rose-600"
                  />
                </label>
                {includeLocation && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={locationText}
                      onChange={(e) => setLocationText(e.target.value)}
                      placeholder="City or live map link"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                    />
                    <button
                      type="button"
                      disabled={locating}
                      onClick={handleDetectLocation}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60 shrink-0"
                    >
                      {locating ? 'Locating...' : 'Use GPS'}
                    </button>
                  </div>
                )}
              </div>

              {/* Contacts List with 1-tap Call, SMS, WhatsApp */}
              <div className="space-y-3">
                {savedContacts.map((contact, idx) => {
                  const links = buildEmergencyActionLinks(
                    contact,
                    userName,
                    includeLocation ? locationText : undefined
                  );
                  return (
                    <article
                      key={contact.id}
                      className={`p-4 rounded-2xl border-2 space-y-3 ${
                        idx === 0
                          ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-400/80'
                          : 'bg-[var(--maha-bg)] border-[var(--maha-border)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-600 text-white">
                              {idx === 0 ? 'Contact 1 · Primary' : `Contact ${idx + 1} · Optional`}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-bold mt-1.5">{contact.name}</h3>
                          <p className="text-xs text-[var(--maha-text-muted)]">
                            {contact.relation} &bull; <span className="font-mono-num">{contact.phone}</span>
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <a
                          href={links.telUrl}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>
                        <a
                          href={links.smsUrl}
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] hover:bg-[var(--maha-surface-alt)] text-xs font-bold text-[var(--maha-text)] transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[var(--deity-accent)]" />
                          <span>SMS</span>
                        </a>
                        <a
                          href={links.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrafts(savedContacts.length > 0 ? savedContacts : [EMPTY_CONTACT(1)]);
                  setEditing(true);
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-[var(--maha-border)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--maha-surface-alt)] cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Manage Emergency Contacts ({savedContacts.length}/5)</span>
              </button>
            </>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <p className="text-xs text-[var(--maha-text-muted)] leading-relaxed">
                <strong>Contact 1 (Primary)</strong> is required for your safety. You may add up to{' '}
                <strong>4 optional</strong> backup contacts (5 total). Stored privately under your account.
              </p>

              {drafts.map((contact, idx) => (
                <div
                  key={contact.id}
                  className={`p-3.5 rounded-xl border space-y-2.5 ${
                    idx === 0
                      ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/20'
                      : 'border-[var(--maha-border)] bg-[var(--maha-bg)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                      {idx === 0 ? 'Contact 1 (Primary · Required *)' : `Contact ${idx + 1} (Optional)`}
                    </span>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => removeOptionalSlot(idx)}
                        className="p-1 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                        aria-label={`Remove contact ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    required={idx === 0}
                    value={contact.name}
                    onChange={(e) => updateDraft(idx, { name: e.target.value })}
                    placeholder="Full Name (e.g. Srinivas)"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required={idx === 0}
                      value={contact.relation}
                      onChange={(e) => updateDraft(idx, { relation: e.target.value })}
                      placeholder="Relationship (e.g. Husband)"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                    />
                    <input
                      type="tel"
                      required={idx === 0}
                      value={contact.phone}
                      onChange={(e) => updateDraft(idx, { phone: e.target.value })}
                      placeholder="+91 98480 12345"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs font-mono-num"
                    />
                  </div>
                </div>
              ))}

              {drafts.length < 5 && (
                <button
                  type="button"
                  onClick={addOptionalSlot}
                  className="w-full py-2 px-3 rounded-xl border border-dashed border-[var(--maha-border)] text-xs font-semibold text-[var(--deity-accent)] inline-flex items-center justify-center gap-1.5 hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Optional Contact ({drafts.length}/5)</span>
                </button>
              )}

              <div className="flex items-center gap-2 pt-2">
                {hasValidPrimary && (
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="flex-1 py-2.5 rounded-xl border border-[var(--maha-border)] text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Save Emergency Contacts
                </button>
              </div>
            </form>
          )}
        </div>
      </aside>
    </div>
  );
};
