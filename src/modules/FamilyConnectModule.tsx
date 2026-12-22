import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  HeartHandshake,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { EmergencyContact } from '../types/maha';
import { buildEmergencyActionLinks } from '../utils/shaktiEngine';
import { getProfileDisplayName } from '../utils/notificationEngine';
import { ShaktiBadgesSection } from '../components/ShaktiBadgesSection';

type FamilyTab = 'emergency' | 'cheer' | 'shakti' | 'directory';

const EMPTY_SLOT = (priority: 1 | 2 | 3 | 4 | 5): EmergencyContact => ({
  id: `em_fc_${priority}_${Date.now()}`,
  priority,
  name: '',
  relation: '',
  phone: '',
});

export const FamilyConnectModule: React.FC = () => {
  const {
    userData,
    addFamilyMember,
    updateFamilyMember,
    deleteFamilyMember,
    saveEmergencyContacts,
    addCelebrationContact,
    updateCelebrationContact,
    deleteCelebrationContact,
    openCelebration,
  } = useMaha();

  const [tab, setTab] = useState<FamilyTab>('emergency');

  // Tiered Emergency Contacts state (1 Compulsory + Up to 4 Optional)
  const [sosDrafts, setSosDrafts] = useState<EmergencyContact[]>([]);
  const [sosError, setSosError] = useState<string | null>(null);
  const [includeLoc, setIncludeLoc] = useState(true);
  const [locText, setLocText] = useState('');

  // Cheer Squad Add Form state
  const [cheerName, setCheerName] = useState('');
  const [cheerRelation, setCheerRelation] = useState('');
  const [cheerPhone, setCheerPhone] = useState('');
  const [cheerEmail, setCheerEmail] = useState('');

  // Family Directory Add Form state
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [anniversary, setAnniversary] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);

  useEffect(() => {
    if (!userData) return;
    setSosDrafts(
      userData.emergencyContacts.length > 0 ? userData.emergencyContacts : [EMPTY_SLOT(1)]
    );
    setLocText(userData.profile.location || 'Hyderabad, India');
  }, [userData]);

  if (!userData) return null;

  const userName = getProfileDisplayName(userData.profile);
  const savedSos = userData.emergencyContacts;
  const cheerContacts = userData.celebrationContacts ?? [];

  const updateSosDraft = (idx: number, patch: Partial<EmergencyContact>) => {
    setSosDrafts((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
    setSosError(null);
  };

  const handleSaveSos = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sosDrafts.filter(
      (c, i) => i === 0 || c.name.trim() || c.relation.trim() || c.phone.trim()
    );
    const res = saveEmergencyContacts(cleaned);
    if (!res.ok) {
      setSosError(res.error || 'Please complete Contact 1 (Primary Emergency Contact).');
      return;
    }
    setSosError(null);
  };

  const handleAddCheer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cheerName.trim()) return;
    addCelebrationContact({
      name: cheerName.trim(),
      relation: cheerRelation.trim() || 'Family',
      phone: cheerPhone.trim(),
      email: cheerEmail.trim() || undefined,
      enabled: true,
    });
    setCheerName('');
    setCheerRelation('');
    setCheerPhone('');
    setCheerEmail('');
  };

  return (
    <div className="space-y-6">
      {/* Strict Privacy Boundary Banner */}
      <section className="maha-card p-4 flex items-start gap-3 text-xs text-[var(--maha-text-muted)]">
        <ShieldCheck className="w-5 h-5 text-[var(--deity-accent)] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[var(--maha-text)]">Private &amp; Permission-Based Family Connect:</strong> Emergency SOS contacts, Cheer Squad alerts, and Calendar/Shopping toggles are strictly under your control. Private Health Reports, medicine dosages, and Diary entries are{' '}
          <strong>never</strong> auto-shared with anyone.
        </p>
      </section>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)]">
        {[
          { id: 'emergency' as FamilyTab, label: `Emergency Contacts (${savedSos.length}/5)`, icon: ShieldAlert },
          { id: 'cheer' as FamilyTab, label: `Family Cheer Squad (${cheerContacts.length})`, icon: HeartHandshake },
          { id: 'shakti' as FamilyTab, label: `Shakti Points & Badges`, icon: Award },
          { id: 'directory' as FamilyTab, label: `Family Directory (${userData.familyMembers.length})`, icon: Users },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
              tab === id
                ? 'maha-pill-btn-active'
                : 'text-[var(--maha-text-muted)] hover:text-[var(--maha-text)]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: TIERED EMERGENCY CONTACTS (1 COMPULSORY + UP TO 4 OPTIONAL) */}
      {tab === 'emergency' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 6 Cols: 1-Tap SOS Action Cards */}
          <section className="lg:col-span-6 space-y-4">
            <div className="maha-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-rose-600" />
                  <h2 className="font-display text-lg font-bold">1-Tap SOS Emergency Actions</h2>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--maha-surface-alt)] border border-[var(--maha-border)] space-y-2">
                <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-600" />
                    <span>Include location text in SMS &amp; WhatsApp</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={includeLoc}
                    onChange={(e) => setIncludeLoc(e.target.checked)}
                    className="accent-rose-600"
                  />
                </label>
                {includeLoc && (
                  <input
                    type="text"
                    value={locText}
                    onChange={(e) => setLocText(e.target.value)}
                    placeholder="City or live location link"
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                  />
                )}
              </div>

              {savedSos.length === 0 ? (
                <p className="text-xs text-rose-600 font-medium">
                  Please add Contact 1 (Primary Emergency Contact) on the right to enable 1-tap SOS.
                </p>
              ) : (
                <div className="space-y-3">
                  {savedSos.map((contact, idx) => {
                    const links = buildEmergencyActionLinks(
                      contact,
                      userName,
                      includeLoc ? locText : undefined
                    );
                    return (
                      <article
                        key={contact.id}
                        className={`p-4 rounded-xl border-2 space-y-3 ${
                          idx === 0
                            ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-400/80'
                            : 'bg-[var(--maha-bg)] border-[var(--maha-border)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-rose-600 text-white">
                              {idx === 0 ? 'Contact 1 · Primary' : `Contact ${idx + 1} · Optional`}
                            </span>
                            <h3 className="font-display text-base font-bold mt-1.5">{contact.name}</h3>
                            <p className="text-xs text-[var(--maha-text-muted)]">
                              {contact.relation} &bull; <span className="font-mono-num">{contact.phone}</span>
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <a
                            href={links.telUrl}
                            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call</span>
                          </a>
                          <a
                            href={links.smsUrl}
                            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs font-bold text-[var(--maha-text)]"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[var(--deity-accent)]" />
                            <span>SMS</span>
                          </a>
                          <a
                            href={links.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Right 6 Cols: Tiered Emergency Contact Editor */}
          <form onSubmit={handleSaveSos} className="lg:col-span-6 maha-card p-5 space-y-4 h-fit">
            <div>
              <h2 className="font-display text-lg font-bold">Manage Tiered Emergency Contacts</h2>
              <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                Contact 1 (Primary) is compulsory. Contacts 2 through 5 are optional and saved privately under your account.
              </p>
            </div>

            {sosError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{sosError}</span>
              </div>
            )}

            <div className="space-y-3">
              {sosDrafts.map((contact, idx) => (
                <div
                  key={contact.id}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    idx === 0
                      ? 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20'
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
                        onClick={() =>
                          setSosDrafts((prev) =>
                            prev
                              .filter((_, i) => i !== idx)
                              .map((c, i) => ({ ...c, priority: (i + 1) as 1 | 2 | 3 | 4 | 5 }))
                          )
                        }
                        className="p-1 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                        aria-label={`Remove optional emergency contact ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required={idx === 0}
                      value={contact.name}
                      onChange={(e) => updateSosDraft(idx, { name: e.target.value })}
                      placeholder="Full Name"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                    />
                    <input
                      type="text"
                      required={idx === 0}
                      value={contact.relation}
                      onChange={(e) => updateSosDraft(idx, { relation: e.target.value })}
                      placeholder="Relationship"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                    />
                    <input
                      type="tel"
                      required={idx === 0}
                      value={contact.phone}
                      onChange={(e) => updateSosDraft(idx, { phone: e.target.value })}
                      placeholder="+91 98480 12345"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs font-mono-num"
                    />
                  </div>
                </div>
              ))}
            </div>

            {sosDrafts.length < 5 && (
              <button
                type="button"
                onClick={() =>
                  setSosDrafts((prev) => [
                    ...prev,
                    EMPTY_SLOT((prev.length + 1) as 1 | 2 | 3 | 4 | 5),
                  ])
                }
                className="w-full py-2 rounded-xl border border-dashed border-[var(--maha-border)] text-xs font-semibold text-[var(--deity-accent)] inline-flex items-center justify-center gap-1.5 hover:bg-[var(--maha-surface-alt)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Optional Emergency Contact ({sosDrafts.length}/5)</span>
              </button>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
            >
              Save Emergency Contacts
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: FAMILY CHEER SQUAD (CELEBRATION CONTACTS) */}
      {tab === 'cheer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddCheer} className="lg:col-span-5 maha-card p-5 space-y-3 h-fit">
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-[var(--deity-accent)]" />
              <h2 className="font-display text-lg font-bold">Add to Family Cheer Squad</h2>
            </div>
            <p className="text-xs text-[var(--maha-text-muted)] leading-relaxed">
              Add your husband, children, sister, or best friend so they can cheer you on when you unlock Shakti Badges or milestones!
            </p>
            <input
              type="text"
              required
              value={cheerName}
              onChange={(e) => setCheerName(e.target.value)}
              placeholder="Loved One's Name (e.g. Ananya) *"
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={cheerRelation}
                onChange={(e) => setCheerRelation(e.target.value)}
                placeholder="Relationship (e.g. Daughter)"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              />
              <input
                type="tel"
                value={cheerPhone}
                onChange={(e) => setCheerPhone(e.target.value)}
                placeholder="WhatsApp / Phone (+91...)"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs font-mono-num"
              />
            </div>
            <input
              type="email"
              value={cheerEmail}
              onChange={(e) => setCheerEmail(e.target.value)}
              placeholder="Email Address (optional)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--deity-active-pill)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Add Cheer Squad Member</span>
            </button>
          </form>

          <section className="lg:col-span-7 space-y-4">
            <div className="maha-card-gold p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold">Celebration Preview</h3>
                <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">
                  Messages are formatted in your isolated Notification Language ({userData.profile.notificationLanguage}).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  openCelebration({
                    kind: 'milestone',
                    title: `${userData.achievements.totalPoints} Shakti Points Milestone!`,
                    subtitle: 'Sharing joy from daily health, devotion, and family care.',
                    totalPoints: userData.achievements.totalPoints,
                    milestonePoints: userData.achievements.totalPoints,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold maha-pill-btn-active cursor-pointer shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Open Celebration Share</span>
              </button>
            </div>

            {cheerContacts.length === 0 ? (
              <div className="maha-card p-6 text-center text-sm text-[var(--maha-text-muted)]">
                No Cheer Squad members saved yet. Add your loved ones on the left to celebrate achievements together!
              </div>
            ) : (
              <div className="space-y-3">
                {cheerContacts.map((contact) => (
                  <article
                    key={contact.id}
                    className="maha-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-bold truncate">{contact.name}</h3>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]">
                          {contact.relation}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-[var(--maha-text-muted)]">
                        {contact.phone && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <Phone className="w-3 h-3" />
                            {contact.phone}
                          </span>
                        )}
                        {contact.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {contact.email}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={contact.enabled}
                          onChange={(e) =>
                            updateCelebrationContact(contact.id, { enabled: e.target.checked })
                          }
                          className="accent-[var(--deity-accent)] w-4 h-4"
                        />
                        <span>{contact.enabled ? 'Alerts ON' : 'Paused'}</span>
                      </label>
                      <button
                        type="button"
                        aria-label={`Remove ${contact.name} from Cheer Squad`}
                        onClick={() => deleteCelebrationContact(contact.id)}
                        className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: SHAKTI POINTS & MILESTONE BADGES */}
      {tab === 'shakti' && <ShaktiBadgesSection />}

      {/* TAB 4: FAMILY DIRECTORY (Preserved 100%) */}
      {tab === 'directory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              addFamilyMember({
                name: name.trim(),
                relation: relation.trim() || 'Family',
                phone: phone.trim(),
                birthday: birthday || undefined,
                anniversary: anniversary || undefined,
                isEmergencyContact: isEmergency,
                shareCalendar: true,
                shareShopping: false,
              });
              setName('');
              setRelation('');
              setPhone('');
              setBirthday('');
              setAnniversary('');
              setIsEmergency(false);
            }}
            className="lg:col-span-4 maha-card p-5 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[var(--deity-accent)]" />
              <h2 className="font-display text-lg font-semibold">Add Family Member</h2>
            </div>
            <p className="text-xs text-[var(--maha-text-muted)]">
              Birthdays &amp; anniversaries automatically create yearly reminders on My Calendar.
            </p>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name *"
              className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="Relation (e.g. Sister)"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number"
                className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
              />
              <div>
                <label htmlFor="fam-bday" className="block text-[11px] text-[var(--maha-text-muted)] mb-1">Birthday</label>
                <input
                  id="fam-bday"
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
                />
              </div>
              <div>
                <label htmlFor="fam-anniv" className="block text-[11px] text-[var(--maha-text-muted)] mb-1">Anniversary</label>
                <input
                  id="fam-anniv"
                  type="date"
                  value={anniversary}
                  onChange={(e) => setAnniversary(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={isEmergency} onChange={(e) => setIsEmergency(e.target.checked)} />
              <span>Mark as Emergency Contact</span>
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Save Family Profile</span>
            </button>
          </form>

          <section className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
            {userData.familyMembers.map((member) => (
              <article key={member.id} className="maha-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold">{member.name}</h3>
                    <p className="text-xs text-[var(--maha-text-muted)]">
                      {member.relation} {member.phone ? `· ${member.phone}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${member.name}`}
                    onClick={() => deleteFamilyMember(member.id)}
                    className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-[var(--maha-text-muted)] space-y-0.5">
                  {member.birthday && <p>Birthday: <span className="font-mono-num text-[var(--maha-text)]">{member.birthday}</span></p>}
                  {member.anniversary && <p>Anniversary: <span className="font-mono-num text-[var(--maha-text)]">{member.anniversary}</span></p>}
                  {member.notes && <p className="pt-1 text-[var(--maha-text)]">{member.notes}</p>}
                </div>

                <div className="pt-2 border-t border-[var(--maha-border)] flex flex-wrap gap-3 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={member.shareCalendar}
                      onChange={(e) => updateFamilyMember(member.id, { shareCalendar: e.target.checked })}
                      className="accent-[var(--deity-accent)]"
                    />
                    <span>Share Events</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={member.shareShopping}
                      onChange={(e) => updateFamilyMember(member.id, { shareShopping: e.target.checked })}
                      className="accent-[var(--deity-accent)]"
                    />
                    <span>Share Shopping</span>
                  </label>
                </div>
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  );
};
