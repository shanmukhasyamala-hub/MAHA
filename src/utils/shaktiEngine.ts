import type {
  CelebrationContact,
  EmergencyContact,
  MahaUserData,
  NotificationLanguage,
  ShaktiAchievements,
  ShaktiActionType,
  ShaktiBadgeId,
} from '../types/maha';
import { buildAddressee } from './notificationEngine';

export const SHAKTI_POINTS_AWARD: Record<ShaktiActionType, number> = {
  pooja: 20,
  medicine: 15,
  water_goal: 20,
  fitness: 25,
  meal: 10,
  diary: 10,
  task: 10,
};

export const SHAKTI_MILESTONES = [100, 250, 500, 1000, 2000, 5000] as const;

export interface ShaktiBadgeDefinition {
  id: ShaktiBadgeId;
  name: string;
  teluguName: string;
  description: string;
  requirementLabel: string;
  target: number;
  symbol: string;
}

export const SHAKTI_BADGES: ShaktiBadgeDefinition[] = [
  {
    id: 'surya-rising',
    name: 'Surya Rising',
    teluguName: 'సూర్య ఉదయం',
    description: '7-day morning routine streak',
    requirementLabel: '7-day morning streak',
    target: 7,
    symbol: '☀️',
  },
  {
    id: 'jala-lakshmi',
    name: 'Jala Lakshmi',
    teluguName: 'జల లక్ష్మి',
    description: '7-day daily water goal streak (8/8 glasses)',
    requirementLabel: '7-day water streak',
    target: 7,
    symbol: '💧',
  },
  {
    id: 'arogya-ratna',
    name: 'Arogya Ratna',
    teluguName: 'ఆరోగ్య రత్న',
    description: '30 days of on-time medicines',
    requirementLabel: '30 on-time medicine days',
    target: 30,
    symbol: '🌿',
  },
  {
    id: 'bhakti-jyothi',
    name: 'Bhakti Jyothi',
    teluguName: 'భక్తి జ్యోతి',
    description: '4 weekly poojas or Sankalp milestones completed',
    requirementLabel: '4 poojas / sankalps',
    target: 4,
    symbol: '🪔',
  },
  {
    id: 'sakhi-walker',
    name: 'Sakhi Walker',
    teluguName: 'సఖి వాకర్',
    description: '50,000 total steps walked',
    requirementLabel: '50,000 steps walked',
    target: 50000,
    symbol: '👣',
  },
  {
    id: 'annapurna-chef',
    name: 'Annapurna Chef',
    teluguName: 'అన్నపూర్ణ చెఫ్',
    description: '10 nourishing home meals logged',
    requirementLabel: '10 home meals logged',
    target: 10,
    symbol: '🍲',
  },
];

export const ALL_SHAKTI_BADGE_IDS: ShaktiBadgeId[] = SHAKTI_BADGES.map((b) => b.id);

export function createDefaultAchievements(): ShaktiAchievements {
  return {
    totalPoints: 185,
    dailyHistory: {},
    recentEvents: [],
    streaks: {
      morningRoutineDays: 4,
      waterGoalDays: 3,
      medicineOnTimeDays: 12,
      poojaCompletedCount: 4,
      taskStreakDays: 3,
    },
    unlockedBadges: {
      'bhakti-jyothi': new Date().toISOString().slice(0, 10),
    },
    reachedMilestones: [100],
    shareableBadges: [...ALL_SHAKTI_BADGE_IDS],
  };
}

export function getBadgeProgress(
  badgeId: ShaktiBadgeId,
  data: Pick<MahaUserData, 'achievements' | 'fitnessLogs' | 'foodLogs' | 'sankalps'>
): { current: number; target: number; percent: number; unlocked: boolean } {
  const def = SHAKTI_BADGES.find((b) => b.id === badgeId)!;
  const ach = data.achievements ?? createDefaultAchievements();
  let current = 0;

  switch (badgeId) {
    case 'surya-rising':
      current = ach.streaks.morningRoutineDays;
      break;
    case 'jala-lakshmi':
      current = ach.streaks.waterGoalDays;
      break;
    case 'arogya-ratna':
      current = ach.streaks.medicineOnTimeDays;
      break;
    case 'bhakti-jyothi':
      current =
        ach.streaks.poojaCompletedCount +
        data.sankalps.filter((s) => s.status === 'completed').length;
      break;
    case 'sakhi-walker':
      current = data.fitnessLogs.reduce((sum, log) => sum + (log.steps || 0), 0);
      break;
    case 'annapurna-chef':
      current = data.foodLogs.length;
      break;
  }

  const unlocked = Boolean(ach.unlockedBadges?.[badgeId]) || current >= def.target;
  const percent = Math.min(100, Math.round((current / def.target) * 100));
  return { current, target: def.target, percent, unlocked };
}

function isNextConsecutiveDay(lastDate: string | undefined, todayISO: string): boolean {
  if (!lastDate) return false;
  const prev = new Date(`${lastDate}T00:00:00`);
  const curr = new Date(`${todayISO}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays === 1;
}

export function awardShaktiPoints(
  data: Pick<MahaUserData, 'achievements' | 'fitnessLogs' | 'foodLogs' | 'sankalps'>,
  action: ShaktiActionType,
  label: string,
  todayISO: string
): {
  nextAchievements: ShaktiAchievements;
  pointsAwarded: number;
  newlyUnlockedBadges: ShaktiBadgeDefinition[];
  newlyReachedMilestone: number | null;
} {
  const prev = data.achievements ?? createDefaultAchievements();
  const pointsAwarded = SHAKTI_POINTS_AWARD[action];

  const nextStreaks = { ...prev.streaks };

  if (action === 'pooja') {
    nextStreaks.poojaCompletedCount += 1;
    if (nextStreaks.lastMorningDate !== todayISO) {
      nextStreaks.morningRoutineDays = isNextConsecutiveDay(nextStreaks.lastMorningDate, todayISO)
        ? nextStreaks.morningRoutineDays + 1
        : Math.max(1, nextStreaks.morningRoutineDays + 1);
      nextStreaks.lastMorningDate = todayISO;
    }
  } else if (action === 'water_goal') {
    if (nextStreaks.lastWaterGoalDate !== todayISO) {
      nextStreaks.waterGoalDays = isNextConsecutiveDay(nextStreaks.lastWaterGoalDate, todayISO)
        ? nextStreaks.waterGoalDays + 1
        : Math.max(1, nextStreaks.waterGoalDays + 1);
      nextStreaks.lastWaterGoalDate = todayISO;
    }
  } else if (action === 'medicine') {
    if (nextStreaks.lastMedicineDate !== todayISO) {
      nextStreaks.medicineOnTimeDays += 1;
      nextStreaks.lastMedicineDate = todayISO;
    }
  } else if (action === 'task') {
    if (nextStreaks.lastTaskDate !== todayISO) {
      nextStreaks.taskStreakDays = isNextConsecutiveDay(nextStreaks.lastTaskDate, todayISO)
        ? nextStreaks.taskStreakDays + 1
        : Math.max(1, nextStreaks.taskStreakDays + 1);
      nextStreaks.lastTaskDate = todayISO;
    }
  }

  const nextTotal = prev.totalPoints + pointsAwarded;
  const nextDailyHistory = {
    ...prev.dailyHistory,
    [todayISO]: (prev.dailyHistory[todayISO] ?? 0) + pointsAwarded,
  };

  const event = {
    id: `shakti_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: todayISO,
    action,
    points: pointsAwarded,
    label,
    timestamp: new Date().toISOString(),
  };

  const candidateAchievements: ShaktiAchievements = {
    ...prev,
    totalPoints: nextTotal,
    dailyHistory: nextDailyHistory,
    recentEvents: [event, ...prev.recentEvents].slice(0, 40),
    streaks: nextStreaks,
    unlockedBadges: { ...prev.unlockedBadges },
    reachedMilestones: [...prev.reachedMilestones],
    shareableBadges: prev.shareableBadges ?? [...ALL_SHAKTI_BADGE_IDS],
  };

  const newlyUnlockedBadges: ShaktiBadgeDefinition[] = [];
  for (const badge of SHAKTI_BADGES) {
    if (!candidateAchievements.unlockedBadges[badge.id]) {
      const progress = getBadgeProgress(badge.id, {
        ...data,
        achievements: candidateAchievements,
      });
      if (progress.current >= badge.target) {
        candidateAchievements.unlockedBadges[badge.id] = todayISO;
        newlyUnlockedBadges.push(badge);
      }
    }
  }

  let newlyReachedMilestone: number | null = null;
  for (const m of SHAKTI_MILESTONES) {
    if (nextTotal >= m && !candidateAchievements.reachedMilestones.includes(m)) {
      candidateAchievements.reachedMilestones.push(m);
      newlyReachedMilestone = m;
    }
  }

  return {
    nextAchievements: candidateAchievements,
    pointsAwarded,
    newlyUnlockedBadges,
    newlyReachedMilestone,
  };
}

/**
 * Validates Tiered Emergency Contacts:
 * - Contact 1 (Primary) is COMPULSORY (Name, Relationship, Phone Number >= 7 digits).
 * - Contacts 2 through 5 are OPTIONAL (maximum 5 total).
 */
export function validateEmergencyContacts(contacts: EmergencyContact[]): {
  valid: boolean;
  error?: string;
} {
  if (!Array.isArray(contacts) || contacts.length === 0) {
    return {
      valid: false,
      error: 'Please add Contact 1 (Primary Emergency Contact) with Name, Relationship, and Phone Number.',
    };
  }
  if (contacts.length > 5) {
    return { valid: false, error: 'You can save up to 5 emergency contacts (1 primary + 4 optional).' };
  }
  const primary = contacts.find((c) => c.priority === 1) ?? contacts[0];
  const digits = (primary?.phone || '').replace(/\D/g, '');
  if (!primary?.name?.trim() || !primary?.relation?.trim() || digits.length < 7) {
    return {
      valid: false,
      error: 'Contact 1 (Primary) requires a Name, Relationship, and valid Phone Number.',
    };
  }
  return { valid: true };
}

export function sanitizePhoneDigits(phone: string): string {
  return (phone || '').replace(/\D/g, '');
}

export function buildEmergencyActionLinks(
  contact: Pick<EmergencyContact, 'name' | 'phone'>,
  userName: string,
  locationText?: string
): { telUrl: string; smsUrl: string; whatsappUrl: string; message: string } {
  const digits = sanitizePhoneDigits(contact.phone);
  const waPhone = digits.length === 10 ? `91${digits}` : digits;
  const locPart = locationText?.trim() ? ` Location: ${locationText.trim()}.` : '';
  const message = `SOS Alert from ${userName?.trim() || 'Amma'} via MAHA App: Please call or reach out immediately.${locPart}`;
  const encoded = encodeURIComponent(message);

  return {
    telUrl: `tel:${contact.phone.replace(/[^\d+]/g, '')}`,
    smsUrl: `sms:${contact.phone.replace(/[^\d+]/g, '')}?body=${encoded}`,
    whatsappUrl: `https://wa.me/${waPhone}?text=${encoded}`,
    message,
  };
}

export function formatCheerSquadMessage(params: {
  language: NotificationLanguage;
  name: string;
  prefixAmma: boolean;
  achievement: string;
  badgeName?: string;
  totalPoints?: number;
}): string {
  const who = buildAddressee(params.name?.trim() || 'Amma', params.prefixAmma, params.language);
  const { achievement, badgeName, totalPoints } = params;

  if (params.language === 'te') {
    if (badgeName && totalPoints !== undefined) {
      return `${who} MAHA లో '${badgeName}' బ్యాడ్జ్‌ని పొంది ${totalPoints} శక్తి పాయింట్లు సాధించారు! ఆమెకు మీ శుభాకాంక్షలు తెలియజేయండి!`;
    }
    return `${who} ఈ మైలురాయిని సాధించారు: ${achievement}! ఆమెకు అభినందనలు తెలియజేయండి!`;
  }

  if (params.language === 'te-rom') {
    if (badgeName && totalPoints !== undefined) {
      return `${who} MAHA lo '${badgeName}' badge unlock chesi ${totalPoints} Shakti Points reach ayyaru! Thana ki congrats cheppandi!`;
    }
    return `${who} ee milestone achieve chesaru: ${achievement}! Thana ki congrats cheppandi!`;
  }

  // English
  if (badgeName && totalPoints !== undefined) {
    return `${who} just unlocked the '${badgeName}' badge and reached ${totalPoints} Shakti Points on MAHA! Send her your wishes!`;
  }
  return `Celebrate with ${who}! She just achieved: ${achievement} on MAHA. Wish her congratulations!`;
}

export function buildCheerShareLinks(
  contact: Pick<CelebrationContact, 'phone' | 'email'>,
  subject: string,
  message: string
): { whatsappUrl?: string; smsUrl?: string; emailUrl?: string } {
  const encodedMsg = encodeURIComponent(message);
  const encodedSubj = encodeURIComponent(subject);
  const digits = sanitizePhoneDigits(contact.phone || '');
  const waPhone = digits.length === 10 ? `91${digits}` : digits;

  return {
    whatsappUrl: digits.length >= 7 ? `https://wa.me/${waPhone}?text=${encodedMsg}` : undefined,
    smsUrl:
      digits.length >= 7
        ? `sms:${(contact.phone || '').replace(/[^\d+]/g, '')}?body=${encodedMsg}`
        : undefined,
    emailUrl: contact.email?.trim()
      ? `mailto:${encodeURIComponent(contact.email.trim())}?subject=${encodedSubj}&body=${encodedMsg}`
      : undefined,
  };
}
