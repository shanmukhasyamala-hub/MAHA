import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Globe,
  HeartHandshake,
  Plus,
  ShieldAlert,
  Trash2,
  User,
} from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { AppLanguage, EmergencyContact, NotificationLanguage } from '../types/maha';
import { calculateAge } from '../utils/healthLogic';
import { formatPersonalizedNotification } from '../utils/notificationEngine';
import { validateEmergencyContacts } from '../utils/shaktiEngine';

const makeSlot = (priority: 1 | 2 | 3 | 4 | 5): EmergencyContact => ({
  id: `em_ob_${priority}_${Date.now()}`,
  priority,
  name: '',
  relation: '',
  phone: '',
});

export const OnboardingWizard: React.FC = () => {
  const { userData, updateProfile, updatePreferences, saveEmergencyContacts } = useMaha();
  const profile = userData!.profile;

  const [step, setStep] = useState(1);
  const [name, setName] = useState(profile.name);
  const [nickname, setNickname] = useState(profile.nickname);
  const [dob, setDob] = useState(profile.dateOfBirth);
  const [appLang, setAppLang] = useState<AppLanguage>(profile.preferredLanguage);
  const [notifLang, setNotifLang] = useState<NotificationLanguage>(profile.notificationLanguage);
  const [prefixAmma, setPrefixAmma] = useState(profile.preferences.prefixAmma);
  const [voiceNotif, setVoiceNotif] = useState(profile.preferences.voiceNotifications);
  const [location, setLocation] = useState(profile.location);
  const [diet, setDiet] = useState(profile.dietaryPreference);
  const [allergiesText, setAllergiesText] = useState(profile.allergies.join(', '));
  const [conditionsText, setConditionsText] = useState(profile.healthConditions.join(', '));
  const [shareHealthWithAI, setShareHealthWithAI] = useState(profile.preferences.shareHealthWithAI);

  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>(() => {
    if (userData!.emergencyContacts && userData!.emergencyContacts.length > 0) {
      return userData!.emergencyContacts;
    }
    if (profile.emergencyContactPhone?.trim()) {
      return [
        {
          id: 'em_ob_1',
          priority: 1,
          name: profile.emergencyContactName || '',
          relation: 'Family',
          phone: profile.emergencyContactPhone,
        },
      ];
    }
    return [makeSlot(1)];
  });
  const [sosError, setSosError] = useState<string | null>(null);

  const computedAge = calculateAge(dob);
  const previewNotification = formatPersonalizedNotification({
    language: notifLang,
    name: nickname.trim() || name.trim().split(' ')[0] || 'Amma',
    prefixAmma,
    category: 'water',
  });

  const updateContact = (index: number, patch: Partial<EmergencyContact>) => {
    setEmergencyContacts((prev) =>
      prev.map((c, idx) => (idx === index ? { ...c, ...patch } : c))
    );
    setSosError(null);
  };

  const addOptionalContact = () => {
    if (emergencyContacts.length >= 5) return;
    const nextPriority = (emergencyContacts.length + 1) as 1 | 2 | 3 | 4 | 5;
    setEmergencyContacts((prev) => [...prev, makeSlot(nextPriority)]);
  };

  const removeOptionalContact = (index: number) => {
    if (index === 0) return;
    setEmergencyContacts((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((c, idx) => ({ ...c, priority: (idx + 1) as 1 | 2 | 3 | 4 | 5 }))
    );
  };

  const finishOnboarding = () => {
    const cleanedContacts = emergencyContacts.filter(
      (c, idx) => idx === 0 || c.name.trim() || c.relation.trim() || c.phone.trim()
    );
    const check = validateEmergencyContacts(cleanedContacts);
    if (!check.valid) {
      setStep(4);
      setSosError(
        check.error ||
          'Please save Contact 1 (Primary Emergency Contact) with Name, Relationship, and Phone before entering MAHA.'
      );
      return;
    }

    const saved = saveEmergencyContacts(cleanedContacts);
    if (!saved.ok) {
      setStep(4);
      setSosError(saved.error || 'Please add Contact 1 before completing setup.');
      return;
    }

    const primary = cleanedContacts[0];
    updateProfile({
      name: name.trim() || profile.name,
      nickname: nickname.trim() || name.trim().split(' ')[0] || 'Amma',
      notificationName: nickname.trim() || name.trim().split(' ')[0] || 'Amma',
      dateOfBirth: dob,
      preferredLanguage: appLang,
      notificationLanguage: notifLang,
      location: location.trim() || 'Hyderabad, India',
      dietaryPreference: diet,
      allergies: allergiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      healthConditions: conditionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      emergencyContactName: `${primary.name} (${primary.relation})`,
      emergencyContactPhone: primary.phone,
      onboardingComplete: true,
    });
    updatePreferences({
      prefixAmma,
      voiceNotifications: voiceNotif,
      shareHealthWithAI,
    });
  };

  const handleSkipToEmergency = () => {
    const check = validateEmergencyContacts(emergencyContacts);
    if (check.valid) {
      finishOnboarding();
    } else {
      setStep(4);
      setSosError(
        'One quick safety step: please save Contact 1 (Primary Emergency Contact) before entering MAHA.'
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--maha-bg)]">
      <div className="w-full max-w-2xl maha-card p-6 sm:p-10 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs font-medium text-[var(--deity-accent)]">
              Step {step} of 4 · Personalizing MAHA
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
              {step === 1 && 'Tell us how MAHA should greet you'}
              {step === 2 && 'Choose your App & Notification languages'}
              {step === 3 && 'Location & kitchen preferences'}
              {step === 4 && 'Wellness & Emergency Safety Contacts'}
            </h1>
          </div>
          {step < 4 && (
            <button
              type="button"
              onClick={handleSkipToEmergency}
              className="text-xs font-medium text-[var(--maha-text-muted)] hover:text-[var(--maha-text)] cursor-pointer"
            >
              Skip to Safety Step
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="grid grid-cols-4 gap-2 mb-8">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-1.5 rounded-full transition-colors"
              style={{
                backgroundColor: idx <= step ? 'var(--deity-accent)' : 'var(--maha-surface-alt)',
              }}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[var(--maha-text-muted)]">
              <User className="w-4 h-4 text-[var(--deity-accent)]" />
              <span>Your nickname will be used warmly across daily reminders and greetings.</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ob-name" className="block text-xs font-medium mb-1.5">Full Name</label>
                <input
                  id="ob-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-nick" className="block text-xs font-medium mb-1.5">Preferred Nickname</label>
                <input
                  id="ob-nick"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Maha"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ob-dob" className="block text-xs font-medium mb-1.5">
                Date of Birth (Optional — tailors educational wellness tips)
              </label>
              <div className="flex items-center gap-4">
                <input
                  id="ob-dob"
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
                />
                {computedAge !== null && (
                  <span className="text-sm text-[var(--maha-text-muted)] tabular-nums">
                    Auto-calculated age: <strong className="text-[var(--maha-text)]">{computedAge} years</strong>
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="flex items-center gap-2 text-xs font-medium mb-2">
                <Globe className="w-4 h-4 text-[var(--deity-accent)]" />
                <span>Main App Interface Language</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(['en', 'te'] as AppLanguage[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setAppLang(lang)}
                    className={`px-4 py-3 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${
                      appLang === lang
                        ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                        : 'border-[var(--maha-border)] bg-[var(--maha-bg)]'
                    }`}
                  >
                    {lang === 'en' ? 'English' : 'తెలుగు (Telugu)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--maha-border)]">
              <label className="flex items-center gap-2 text-xs font-medium mb-1">
                <Bell className="w-4 h-4 text-[var(--deity-accent)]" />
                <span>Notification Language (Independent of App UI)</span>
              </label>
              <p className="text-xs text-[var(--maha-text-muted)] mb-3">
                Keep your app in English while receiving warm reminders in Roman Telugu or Telugu Script!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'en' as NotificationLanguage, label: 'English', sample: 'Maha, please drink water!' },
                  { id: 'te' as NotificationLanguage, label: 'తెలుగు Script', sample: 'మహా, నీళ్లు తాగు!' },
                  { id: 'te-rom' as NotificationLanguage, label: 'Roman Telugu', sample: 'Maha, water thagu!' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNotifLang(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      notifLang === opt.id
                        ? 'border-[var(--deity-accent)] bg-[var(--deity-accent-soft)]'
                        : 'border-[var(--maha-border)] bg-[var(--maha-bg)]'
                    }`}
                  >
                    <p className="text-sm font-medium">{opt.label}</p>
                    <p className="text-xs text-[var(--maha-text-muted)] mt-0.5">{opt.sample}</p>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefixAmma}
                    onChange={(e) => setPrefixAmma(e.target.checked)}
                    className="rounded accent-[var(--deity-accent)]"
                  />
                  <span>Prefix reminders with &ldquo;Amma&rdquo;</span>
                </label>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={voiceNotif}
                    onChange={(e) => setVoiceNotif(e.target.checked)}
                    className="rounded accent-[var(--deity-accent)]"
                  />
                  <span>Speak reminders aloud</span>
                </label>
              </div>

              <div className="mt-4 p-3.5 rounded-xl deity-banner text-sm">
                <span className="text-xs text-[var(--maha-text-muted)] block mb-1">Live Reminder Preview:</span>
                <span className="font-medium text-[var(--maha-text)]">&ldquo;{previewNotification}&rdquo;</span>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label htmlFor="ob-loc" className="block text-xs font-medium mb-1.5">City / Location</label>
              <input
                id="ob-loc"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Hyderabad, India"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="ob-diet" className="block text-xs font-medium mb-1.5">Food Preference</label>
              <select
                id="ob-diet"
                value={diet}
                onChange={(e) => setDiet(e.target.value as typeof diet)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="satvik">Satvik (No Onion/Garlic)</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non-vegetarian">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>
            <div>
              <label htmlFor="ob-allergies" className="block text-xs font-medium mb-1.5">
                Food Allergies (Optional, comma-separated)
              </label>
              <input
                id="ob-allergies"
                type="text"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                placeholder="e.g. Peanuts, Shellfish"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            {sosError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{sosError}</span>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-[var(--maha-text-muted)]">
              <HeartHandshake className="w-4 h-4 text-[var(--deity-accent)]" />
              <span>Health fields are optional. Contact 1 (Primary Emergency) is required for SOS safety.</span>
            </div>

            <div>
              <label htmlFor="ob-cond" className="block text-xs font-medium mb-1.5">
                Existing Health Conditions (Optional, comma-separated)
              </label>
              <input
                id="ob-cond"
                type="text"
                value={conditionsText}
                onChange={(e) => setConditionsText(e.target.value)}
                placeholder="e.g. Thyroid, Blood Pressure awareness"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--maha-surface-alt)] text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={shareHealthWithAI}
                onChange={(e) => setShareHealthWithAI(e.target.checked)}
                className="mt-0.5 rounded accent-[var(--deity-accent)]"
              />
              <span>
                <strong>Explicit Consent:</strong> Allow MAHA AI to read my saved allergies and health conditions when I ask food or wellness questions.
              </span>
            </label>

            {/* Tiered Emergency Contacts (1 Compulsory + Up to 4 Optional) */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <h2 className="text-sm font-bold">
                  Emergency SOS Contacts (1 Required + Up to 4 Optional)
                </h2>
              </div>

              {emergencyContacts.map((contact, idx) => (
                <div
                  key={contact.id}
                  className={`p-3.5 rounded-xl border space-y-2.5 ${
                    idx === 0
                      ? 'border-rose-400/90 bg-rose-50/50 dark:bg-rose-950/20'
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
                        onClick={() => removeOptionalContact(idx)}
                        className="p-1 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                        aria-label={`Remove contact ${idx + 1}`}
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
                      onChange={(e) => updateContact(idx, { name: e.target.value })}
                      placeholder="Name (e.g. Srinivas)"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                    />
                    <input
                      type="text"
                      required={idx === 0}
                      value={contact.relation}
                      onChange={(e) => updateContact(idx, { relation: e.target.value })}
                      placeholder="Relationship (e.g. Husband)"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs"
                    />
                    <input
                      type="tel"
                      required={idx === 0}
                      value={contact.phone}
                      onChange={(e) => updateContact(idx, { phone: e.target.value })}
                      placeholder="+91 98480 12345"
                      className="px-3 py-2 rounded-lg bg-[var(--maha-surface)] border border-[var(--maha-border)] text-xs font-mono-num"
                    />
                  </div>
                </div>
              ))}

              {emergencyContacts.length < 5 && (
                <button
                  type="button"
                  onClick={addOptionalContact}
                  className="w-full py-2 px-3 rounded-xl border border-dashed border-[var(--maha-border)] text-xs font-semibold text-[var(--deity-accent)] inline-flex items-center justify-center gap-1.5 hover:bg-[var(--maha-surface-alt)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Optional Emergency Contact ({emergencyContacts.length}/5)</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-8 pt-5 border-t border-[var(--maha-border)] flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--maha-border)] text-sm font-medium cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : (
            <span />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-sm font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finishOnboarding}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-sm font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--deity-accent)' }}
            >
              <Check className="w-4 h-4" />
              <span>Enter My MAHA Sanctuary</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
