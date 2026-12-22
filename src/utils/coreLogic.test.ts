import test from 'node:test';
import assert from 'node:assert/strict';
import { DEITY_THEMES, resolveActiveDeityTheme } from './deityThemes';
import {
  formatDayThemedNotificationTitle,
  formatPersonalizedNotification,
  getProfileDisplayName,
} from './notificationEngine';
import {
  buildGeminiGenerateUrl,
  normalizeGeminiModelId,
  rankAvailableFlashModels,
  selectFallbackFlashModel,
  shouldRetryOrFallbackGemini,
} from '../services/geminiService';
import {
  buildGoogleCalendarUrl,
  buildICSContent,
  calculateAge,
  computeMedicineAlerts,
  evaluateFoodSuitability,
} from './healthLogic';
import { createSeedUserData } from '../data/seedData';
import type { EmergencyContact, Medicine } from '../types/maha';
import {
  awardShaktiPoints,
  buildCheerShareLinks,
  buildEmergencyActionLinks,
  createDefaultAchievements,
  formatCheerSquadMessage,
  SHAKTI_POINTS_AWARD,
  validateEmergencyContacts,
} from './shaktiEngine';
import {
  buildCongratsReplyUrl,
  buildEmailThemePayload,
  collectCheerRecipientEmails,
  formatIncomingWishNotification,
  formatSpokenWishText,
  parseDayThemeKey,
  resolveDayThemeKey,
} from './celebrationEmail';
import {
  buildCelebrationEmailHtml,
  resolveEmailTheme,
  sanitizeCssColor,
} from '../../api/send-celebration-email';
import { isInvalidFcmTokenError, sanitizePushLink } from '../../api/send-push';

test('7-day automatic deity theme cycle maps all 7 days and notification headers accurately', () => {
  // Monday (2026-12-21 is Monday)
  const monday = resolveActiveDeityTheme(true, 5, new Date('2026-12-21T10:00:00'));
  assert.equal(monday.deityName, 'Lord Shiva');
  assert.equal(monday.teluguDay, 'Somavaram');
  assert.equal(monday.greeting, 'Om Namah Shivaya');
  assert.equal(formatDayThemedNotificationTitle(monday), 'Somavaram Reminder • Om Namah Shivaya');

  // Friday (2026-12-25 is Friday)
  const friday = resolveActiveDeityTheme(true, 1, new Date('2026-12-25T10:00:00'));
  assert.equal(friday.deityName, 'Goddess Lakshmi Devi');
  assert.equal(friday.teluguDay, 'Shukravaram');
  assert.equal(formatDayThemedNotificationTitle(friday), 'Shukravaram • Sri Mahalakshmi');

  // Manual override locks chosen deity regardless of system day
  const lockedSat = resolveActiveDeityTheme(false, 6, new Date('2026-12-21T10:00:00'));
  assert.equal(lockedSat.deityName, 'Lord Venkateswara Swamy');
  assert.equal(formatDayThemedNotificationTitle(lockedSat), 'Shanivaram • Govinda Govinda');
  assert.equal(Object.keys(DEITY_THEMES).length, 7);
});

test('Isolated Notification Language formats English, Telugu script, and Roman Telugu with optional Amma addressee', () => {
  const enMsg = formatPersonalizedNotification({
    language: 'en',
    name: 'Maha',
    prefixAmma: false,
    category: 'water',
  });
  assert.equal(enMsg, 'Maha, please drink a glass of water! (Target: 8 glasses today)');

  const teScriptMsg = formatPersonalizedNotification({
    language: 'te',
    name: 'మహా',
    prefixAmma: true,
    category: 'water',
  });
  assert.match(teScriptMsg, /మహా అమ్మ, నీళ్లు తాగు!/);

  const romTeluguAmma = formatPersonalizedNotification({
    language: 'te-rom',
    name: 'Lakshmi',
    prefixAmma: true,
    category: 'water',
  });
  assert.equal(romTeluguAmma, 'Lakshmi Amma, water thagu! (Target: 8 glasses today)');

  const medRom = formatPersonalizedNotification({
    language: 'te-rom',
    name: 'Lakshmi',
    prefixAmma: false,
    category: 'medicine',
    params: { medicineName: 'Shelcal', timing: 'lunch' },
  });
  assert.equal(medRom, 'Lakshmi, lunch taruvatha Shelcal tablet vesukondi.');
});

test('Medicine alert math separates low-stock depletion (<=2 days) from expiry date', () => {
  const ref = new Date('2026-12-21T09:00:00');
  const medLowStockOnly: Medicine = {
    id: 'm1',
    name: 'TestMed',
    dosage: '1 tab',
    instructions: 'After lunch',
    doctorName: 'Dr. Rao',
    startDate: '2026-12-01',
    schedule: [
      { slot: 'morning', time: '08:00', enabled: true },
      { slot: 'afternoon', time: '14:00', enabled: false },
      { slot: 'night', time: '21:00', enabled: true },
    ], // 2 doses/day
    totalQuantity: 30,
    remainingQuantity: 4, // 4 / 2 = 2 days left -> low stock
    expiryDate: '2027-06-01',
    status: 'active',
    createdAt: '2026-12-01',
  };

  const res1 = computeMedicineAlerts(medLowStockOnly, ref);
  assert.equal(res1.dosesPerDay, 2);
  assert.equal(res1.daysOfStockLeft, 2);
  assert.equal(res1.isLowStock, true);
  assert.equal(res1.isExpiringSoon, false);
  assert.equal(res1.isExpired, false);

  const medExpiringOnly: Medicine = {
    ...medLowStockOnly,
    remainingQuantity: 20, // 10 days left
    expiryDate: '2026-12-28', // 7 days away
  };
  const res2 = computeMedicineAlerts(medExpiringOnly, ref);
  assert.equal(res2.isLowStock, false);
  assert.equal(res2.isExpiringSoon, true);
  assert.equal(res2.isExpired, false);
});

test('Age calculation, food allergen safety check, and calendar ICS export work accurately', () => {
  assert.equal(calculateAge('1986-04-18', new Date('2026-12-21T00:00:00')), 40);

  const seed = createSeedUserData();
  const peanutCheck = evaluateFoodSuitability('Roasted Peanut Chutney', seed.profile);
  assert.equal(peanutCheck.verdict, 'avoid-allergen');

  const idliCheck = evaluateFoodSuitability('Steamed Idli with Sambar', seed.profile);
  assert.equal(idliCheck.verdict, 'generally-fits');

  const ics = buildICSContent({
    id: 'ev1',
    title: 'Dr. Rao Visit',
    date: '2026-12-22',
    time: '10:30',
    category: 'Doctor Appointment',
    recurring: 'none',
  });
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /SUMMARY:Dr\. Rao Visit/);

  const gcal = buildGoogleCalendarUrl({
    id: 'ev1',
    title: 'Dr. Rao Visit',
    date: '2026-12-22',
    time: '10:30',
    category: 'Doctor Appointment',
    recurring: 'none',
  });
  assert.match(gcal, /calendar\.google\.com/);
});

test('Shakti Points auto-awarding, badge unlocking, and milestone detection work cleanly', () => {
  const seed = createSeedUserData();
  const baseAch = createDefaultAchievements();
  baseAch.totalPoints = 235;
  baseAch.streaks.waterGoalDays = 6;
  baseAch.streaks.lastWaterGoalDate = '2026-12-20';
  baseAch.unlockedBadges = {};
  baseAch.reachedMilestones = [100];

  const res = awardShaktiPoints(
    { ...seed, achievements: baseAch },
    'water_goal',
    'Daily Water Goal (8/8)',
    '2026-12-21'
  );
  assert.equal(res.pointsAwarded, SHAKTI_POINTS_AWARD.water_goal);
  assert.equal(res.nextAchievements.totalPoints, 255);
  assert.equal(res.newlyReachedMilestone, 250);
  assert.ok(res.newlyUnlockedBadges.some((b) => b.id === 'jala-lakshmi'));
});

test('Tiered Emergency Contacts enforces Contact 1 primary and builds 1-tap Call/SMS/WhatsApp links', () => {
  assert.equal(validateEmergencyContacts([]).valid, false);
  const invalidPrimary: EmergencyContact[] = [
    { id: 'e1', priority: 1, name: 'Srinivas', relation: '', phone: '123' },
  ];
  assert.equal(validateEmergencyContacts(invalidPrimary).valid, false);

  const validTwo: EmergencyContact[] = [
    { id: 'e1', priority: 1, name: 'Srinivas', relation: 'Husband', phone: '+91 98480 12345' },
    { id: 'e2', priority: 2, name: 'Ananya', relation: 'Daughter', phone: '9848054321' },
  ];
  assert.equal(validateEmergencyContacts(validTwo).valid, true);

  const links = buildEmergencyActionLinks(validTwo[0], 'Maha Lakshmi', 'Hyderabad, India');
  assert.equal(links.telUrl, 'tel:+919848012345');
  assert.match(links.smsUrl, /^sms:\+919848012345\?body=/);
  assert.match(links.whatsappUrl, /^https:\/\/wa\.me\/919848012345\?text=/);
  assert.match(links.message, /Hyderabad, India/);
});

test('Family Cheer Squad formats isolated Notification Language messages and 1-tap share links', () => {
  const en = formatCheerSquadMessage({
    language: 'en',
    name: 'Shanmukha',
    prefixAmma: true,
    achievement: 'Jala Lakshmi',
    badgeName: 'Jala Lakshmi',
    totalPoints: 255,
  });
  assert.match(en, /Shanmukha Amma/);
  assert.match(en, /Jala Lakshmi/);
  assert.match(en, /255 Shakti Points/);

  const teRom = formatCheerSquadMessage({
    language: 'te-rom',
    name: 'Shanmukha',
    prefixAmma: true,
    achievement: 'Jala Lakshmi',
    badgeName: 'Jala Lakshmi',
    totalPoints: 255,
  });
  assert.match(teRom, /Shanmukha Amma/);
  assert.match(teRom, /Shakti Points reach ayyaru/);

  const teScript = formatCheerSquadMessage({
    language: 'te',
    name: 'మహా',
    prefixAmma: true,
    achievement: 'Jala Lakshmi',
    badgeName: 'జల లక్ష్మి',
    totalPoints: 255,
  });
  assert.match(teScript, /మహా అమ్మ/);
  assert.match(teScript, /శక్తి పాయింట్లు/);

  const share = buildCheerShareLinks(
    { phone: '+91 98480 12345', email: 'srinivas@example.com' },
    'Celebrate with Maha!',
    en
  );
  assert.match(share.whatsappUrl || '', /^https:\/\/wa\.me\/919848012345\?text=/);
  assert.match(share.smsUrl || '', /^sms:\+919848012345\?body=/);
  assert.match(share.emailUrl || '', /^mailto:srinivas%40example\.com\?subject=/);
});

test('Incoming family congratulations format strictly in Roman Telugu, Telugu Script, or English', () => {
  assert.equal(
    formatIncomingWishNotification({
      senderName: 'Chintalli',
      optionalMessage: 'Proud of you Amma!',
      language: 'te-rom',
    }),
    'Chintalli niku congrats cheppindhi! Proud of you Amma!'
  );
  assert.equal(
    formatIncomingWishNotification({
      senderName: 'Chintalli',
      language: 'te-rom',
    }),
    'Chintalli niku congrats cheppindhi!'
  );
  assert.equal(
    formatIncomingWishNotification({
      senderName: 'చింతల్లి',
      optionalMessage: 'చాలా గర్వంగా ఉంది!',
      language: 'te',
    }),
    'చింతల్లి నీకు కంగ్రాట్స్ చెప్పింది! చాలా గర్వంగా ఉంది!'
  );
  assert.equal(
    formatIncomingWishNotification({
      senderName: 'Srinivas',
      optionalMessage: 'Keep going!',
      language: 'en',
    }),
    'Srinivas congratulated you! Keep going!'
  );
});

test('Gmail celebration email HTML renders active theme colors, Reply CTA, sanitizes CSS colors, and escapes unsafe markup', () => {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (const day of days) {
    const th = resolveEmailTheme(day);
    assert.ok(th.deityName.length > 0);
    assert.ok(th.blessingHeader.length > 0);
    assert.equal(resolveDayThemeKey(parseDayThemeKey(day)), day);
  }

  assert.equal(sanitizeCssColor('#7A102F', '#000000'), '#7A102F');
  assert.equal(sanitizeCssColor('rgb(200, 30, 80)', '#000000'), 'rgb(200, 30, 80)');
  assert.equal(sanitizeCssColor('#fff; background:url(javascript:alert(1))', '#123456'), '#123456');

  const fridayTheme = buildEmailThemePayload(DEITY_THEMES[5], false);
  assert.match(fridayTheme.themeName, /Lakshmi/i);
  assert.match(fridayTheme.primaryColor, /^#/);

  const replyUrl = buildCongratsReplyUrl({
    appUrl: 'https://maha-companion.vercel.app/',
    userId: 'uid_123',
    cheerDocId: 'cheer_99',
    contactName: 'Chintalli',
    notificationLanguage: 'te-rom',
    milestoneTitle: 'Jala Lakshmi Badge',
    dayThemeKey: 'friday',
    memberName: 'Shanmukha',
    points: 255,
  });
  assert.match(replyUrl, /^https:\/\/maha-companion\.vercel\.app\/congrats\?/);
  assert.match(replyUrl, /uid=uid_123/);
  assert.match(replyUrl, /from=Chintalli/);
  assert.match(replyUrl, /day=friday/);

  const email = buildCelebrationEmailHtml({
    memberName: 'Shanmukha <script>alert(1)</script>',
    milestoneTitle: 'Jala Lakshmi & 250 Shakti',
    points: 255,
    dayThemeKey: 'friday',
    notificationLanguage: 'te-rom',
    congratsUrl: replyUrl,
    theme: {
      ...fridayTheme,
      primaryColor: '#5B1B3A',
      secondaryColor: '#9E2A5C',
      accentColor: '#C81E50',
      themeName: 'Custom Royal Friday',
    },
  });
  assert.match(email.subject, /Shakti/i);
  assert.match(email.html, /Sri Mahalakshmi Namostute/);
  assert.match(email.html, /Custom Royal Friday/);
  assert.match(email.html, /#5B1B3A/);
  assert.match(email.html, /#C81E50/);
  assert.match(
    email.html,
    /Congratulate Shanmukha &lt;script&gt;alert\(1\)&lt;\/script&gt; &bull; Send a Reply/
  );
  assert.doesNotMatch(email.html, /<script>alert\(1\)<\/script>/);
  assert.match(email.html, /255 Shakti Points/);

  assert.equal(
    formatSpokenWishText({
      senderName: 'Chintalli',
      optionalMessage: 'Proud of you!',
      language: 'en',
    }),
    'New message from Chintalli: Proud of you!'
  );
  assert.equal(
    formatSpokenWishText({
      senderName: 'Chintalli',
      optionalMessage: 'Super Amma!',
      language: 'te-rom',
    }),
    'Chintalli niku congrats cheppindhi! Super Amma!'
  );
});

test('getProfileDisplayName resolves saved nickname first, then full name, then Amma fallback', () => {
  assert.equal(
    getProfileDisplayName({ nickname: '  Shanmukha  ', fullName: 'Shanmukha Rao', name: 'Ignored' }),
    'Shanmukha'
  );
  assert.equal(
    getProfileDisplayName({ nickname: '   ', fullName: 'Padmavathi Devi', name: 'Ignored' }),
    'Padmavathi Devi'
  );
  assert.equal(
    getProfileDisplayName({ nickname: '', name: 'Lakshmi' }),
    'Lakshmi'
  );
  assert.equal(getProfileDisplayName({ nickname: '  ', name: '' }), 'Amma');
  assert.equal(getProfileDisplayName(null), 'Amma');
});

test('selectFallbackFlashModel excludes primary 3.8-flash and retired 2.0-flash and normalizes models/ path', () => {
  const chosen = selectFallbackFlashModel(
    [
      { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-pro-vision', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-flash-embed', supportedGenerationMethods: ['embedContent'] },
      { name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent', 'countTokens'] },
    ],
    'gemini-3.8-flash'
  );
  assert.equal(chosen, 'gemini-flash-latest');

  assert.equal(normalizeGeminiModelId('models/gemini-3.8-flash'), 'gemini-3.8-flash');
  const url = buildGeminiGenerateUrl('models/gemini-flash-latest', 'test-key');
  assert.equal(
    url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=test-key'
  );
  assert.ok(!url.includes('/models/models/'));

  assert.equal(shouldRetryOrFallbackGemini(503, 'Service unavailable'), true);
  assert.equal(shouldRetryOrFallbackGemini(429, 'Rate limit'), true);
  assert.equal(shouldRetryOrFallbackGemini(404, 'Model not found'), true);
  assert.equal(shouldRetryOrFallbackGemini(500, 'Currently experiencing high demand'), true);
  assert.equal(shouldRetryOrFallbackGemini(500, 'Model overloaded'), true);
  assert.equal(shouldRetryOrFallbackGemini(400, 'Model not available'), true);
  assert.equal(shouldRetryOrFallbackGemini(401, 'API key invalid'), false);

  const none = selectFallbackFlashModel(
    [
      { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] },
    ],
    'gemini-3.8-flash'
  );
  const ranked = rankAvailableFlashModels([
    { name: 'models/gemini-3-flash-preview', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-2.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] },
  ]);
  assert.deepEqual(ranked, [
    'gemini-2.5-flash',
    'gemini-flash-latest',
    'gemini-2.5-flash-lite',
    'gemini-3-flash-preview',
  ]);
});

test('collectCheerRecipientEmails collects all deduplicated trimmed enabled emails and sanitizePushLink blocks unsafe URLs', () => {
  const { recipients, recipientNames } = collectCheerRecipientEmails([
    { id: '1', name: 'Srinivas', relation: 'Husband', phone: '', email: '  Srinivas@Example.com ', enabled: true },
    { id: '2', name: 'Chintalli', relation: 'Daughter', phone: '', email: 'chintalli@example.com', enabled: true },
    { id: '3', name: 'Dup', relation: 'Husband', phone: '', email: 'srinivas@example.com', enabled: true },
    { id: '4', name: 'Muted', relation: 'Friend', phone: '', email: 'muted@example.com', enabled: false },
    { id: '5', name: 'Empty', relation: 'Sister', phone: '', email: '   ', enabled: true },
  ]);
  assert.deepEqual(recipients, ['srinivas@example.com', 'chintalli@example.com']);
  assert.equal(recipientNames['srinivas@example.com'], 'Srinivas');
  assert.equal(recipientNames['chintalli@example.com'], 'Chintalli');

  assert.equal(
    sanitizePushLink('/assets/deities/friday-avatar.png', 'https://maha-beta-seven.vercel.app'),
    'https://maha-beta-seven.vercel.app/assets/deities/friday-avatar.png'
  );
  assert.equal(
    sanitizePushLink('javascript:alert(1)', 'https://maha-beta-seven.vercel.app'),
    'https://maha-beta-seven.vercel.app/'
  );
  assert.equal(isInvalidFcmTokenError('messaging/registration-token-not-registered'), true);
  assert.equal(isInvalidFcmTokenError('messaging/internal-error'), false);
});



