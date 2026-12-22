export type ModuleId =
  | 'home'
  | 'themes'
  | 'ai'
  | 'health'
  | 'food'
  | 'fitness'
  | 'calendar'
  | 'tasks'
  | 'shopping'
  | 'money'
  | 'devotional'
  | 'watch'
  | 'family'
  | 'diary'
  | 'documents'
  | 'settings';

export type AppLanguage = 'en' | 'te';
export type NotificationLanguage = 'en' | 'te' | 'te-rom';
export type DayOfWeekIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday ... 6 = Saturday
export type FontSizeScale = 'small' | 'medium' | 'large';

export interface DashboardWidgetPrefs {
  reminders: boolean;
  medicines: boolean;
  appointments: boolean;
  tasks: boolean;
  celebrations: boolean;
  meals: boolean;
  water: boolean;
  walking: boolean;
  devotional: boolean;
  quote: boolean;
  bills: boolean;
}

export interface UserPreferences {
  autoDeityTheme: boolean;
  manualDeityDay: DayOfWeekIndex;
  darkMode: boolean;
  fontSize: FontSizeScale;
  highContrast: boolean;
  reducedMotion: boolean;
  prefixAmma: boolean;
  voiceNotifications: boolean;
  voiceRate: number;
  dailyWaterGoal: number; // glasses
  dailyStepGoal: number;
  dailyProteinGoal: number; // grams
  dailyCalorieGoal: number;
  monthlyBudget: number;
  shareHealthWithAI: boolean;
  geminiModel: string;
  weatherCity: string;
  youtubeApiKey: string;
  dashboardWidgets: DashboardWidgetPrefs;
}

export interface UserProfile {
  uid: string;
  name: string;
  nickname: string;
  email: string;
  dateOfBirth: string; // YYYY-MM-DD
  preferredLanguage: AppLanguage;
  notificationLanguage: NotificationLanguage;
  notificationName: string;
  timezone: string;
  location: string;
  profileImage: string;
  dietaryPreference: 'vegetarian' | 'eggetarian' | 'non-vegetarian' | 'vegan' | 'satvik';
  allergies: string[];
  healthConditions: string[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  onboardingComplete: boolean;
  preferences: UserPreferences;
  createdAt: string;
}

export interface HealthReportParameter {
  name: string;
  value: string;
  unit: string;
  referenceRange: string;
  status: 'normal' | 'borderline' | 'out-of-range';
  simpleNote: string;
}

export interface HealthReport {
  id: string;
  title: string;
  category: 'CBC' | 'Vitamin D' | 'Vitamin B12' | 'Thyroid' | 'Blood Sugar' | 'HbA1c' | 'Lipid Profile' | 'Other';
  date: string;
  labName: string;
  fileName?: string;
  fileType?: string;
  fileDataUrl?: string;
  summary: string;
  parameters: HealthReportParameter[];
  doctorQuestions: string[];
  aiAnalyzed: boolean;
  createdAt: string;
}

export interface MedicineScheduleSlot {
  slot: 'morning' | 'afternoon' | 'night';
  time: string; // HH:mm
  enabled: boolean;
}

export interface Medicine {
  id: string;
  name: string;
  dosage: string;
  instructions: string;
  doctorName: string;
  startDate: string;
  endDate?: string;
  schedule: MedicineScheduleSlot[];
  totalQuantity: number;
  remainingQuantity: number;
  expiryDate: string;
  status: 'active' | 'completed';
  imageUrl?: string;
  prescriptionFileName?: string;
  createdAt: string;
}

export interface MedicineLog {
  id: string;
  medicineId: string;
  medicineName: string;
  date: string; // YYYY-MM-DD
  slot: 'morning' | 'afternoon' | 'night';
  status: 'taken' | 'skipped';
  timestamp: string;
}

export interface DoctorAppointment {
  id: string;
  doctorName: string;
  speciality: string;
  hospital: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  location: string;
  purpose: string;
  notes: string;
  followUpDate?: string;
  status: 'upcoming' | 'completed' | 'rescheduled' | 'cancelled';
  prescriptionName?: string;
  createdAt: string;
}

export interface FoodLog {
  id: string;
  date: string;
  mealType: 'breakfast' | 'mid-morning' | 'lunch' | 'evening-snack' | 'dinner';
  foodName: string;
  quantity: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  isApproximate: boolean;
  photoDataUrl?: string;
  notes?: string;
  createdAt: string;
}

export interface SkinLog {
  id: string;
  date: string;
  concerns: string[];
  amRoutine: string;
  pmRoutine: string;
  products: string;
  notes: string;
  photoDataUrl?: string;
}

export interface HairLog {
  id: string;
  date: string;
  concerns: string[];
  oilingDone: boolean;
  washDone: boolean;
  products: string;
  notes: string;
}

export interface FitnessLog {
  id: string;
  date: string;
  steps: number;
  distanceKm: number;
  durationMin: number;
  activityType: 'walking' | 'yoga' | 'stretching' | 'strength' | 'meditation';
  notes?: string;
}

export type TaskCategory = 'Household' | 'Personal' | 'Health' | 'Shopping' | 'Family' | 'Devotional' | 'Other';

export interface TaskItem {
  id: string;
  title: string;
  category: TaskCategory;
  dueDate: string;
  reminderTime?: string;
  priority: 'low' | 'medium' | 'high';
  recurring: 'none' | 'daily' | 'weekly' | 'monthly';
  completed: boolean;
  notes?: string;
  createdAt: string;
}

export interface HomeBill {
  id: string;
  title: string;
  type: 'Electricity' | 'Water' | 'Gas Cylinder' | 'Internet' | 'Maintenance' | 'Other';
  amount: number;
  dueDate: string;
  paid: boolean;
  provider?: string;
}

export interface HomeMaintenanceItem {
  id: string;
  title: string;
  category: 'Appliance' | 'Cleaning' | 'Laundry' | 'Inventory' | 'Service Contact';
  scheduleOrDetail: string;
  contactPhone?: string;
  lastDone?: string;
  nextDue?: string;
}

export type ShoppingCategory =
  | 'Vegetables'
  | 'Fruits'
  | 'Groceries'
  | 'Dairy'
  | 'Household'
  | 'Personal care'
  | 'Medicines'
  | 'Other';

export interface ShoppingItem {
  id: string;
  listName: string;
  name: string;
  category: ShoppingCategory;
  quantity: string;
  estimatedPrice: number;
  priority: 'normal' | 'urgent';
  purchased: boolean;
  addedFromRecipe?: string;
  createdAt: string;
}

export interface ExpenseItem {
  id: string;
  date: string;
  title: string;
  type: 'income' | 'expense';
  category: 'Groceries' | 'Bills' | 'Health' | 'Household' | 'Family' | 'Devotional' | 'Personal' | 'Salary' | 'Other';
  amount: number;
  notes?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
}

export type CalendarCategory =
  | 'Birthday'
  | 'Anniversary'
  | 'Festival'
  | 'Pooja'
  | 'Ceremony'
  | 'Family Gathering'
  | 'Doctor Appointment'
  | 'Personal';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  category: CalendarCategory;
  recurring: 'none' | 'yearly' | 'monthly';
  notes?: string;
  linkedEntityId?: string;
  isRegionalFestival?: boolean;
}

export interface SankalpItem {
  id: string;
  title: string;
  intention: string;
  reason: string;
  occasion: string;
  preferredTemple: string;
  poojaDetails: string;
  plannedDate: string;
  status: 'pending' | 'completed';
  privateNotes: string;
  createdAt: string;
}

export interface TempleVisit {
  id: string;
  templeName: string;
  location: string;
  plannedDate: string;
  travelNotes: string;
  poojaInfo: string;
  checklist: { id: string; item: string; done: boolean }[];
  completed: boolean;
}

export interface PoojaPlan {
  id: string;
  name: string;
  date: string;
  time: string;
  prepSchedule: string;
  familyNotes: string;
  items: { id: string; name: string; category: 'Flowers' | 'Grocery' | 'Prasadam' | 'Lamp'; ready: boolean }[];
}

export interface DevotionalJournalEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  prayerOrBhajan?: string;
}

export interface RecipeItem {
  id: string;
  title: string;
  teluguTitle?: string;
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  diet: 'Veg' | 'Non-Veg';
  season: 'All Season' | 'Summer' | 'Monsoon' | 'Winter';
  prepMinutes: number;
  approxCalories: number;
  approxProtein: number;
  ingredients: { name: string; quantity: string; category: ShoppingCategory }[];
  steps: string[];
  benefits: string;
}

export interface SavedVideo {
  id: string;
  title: string;
  channel: string;
  category: 'Telugu Cooking' | 'Gardening' | 'Devotional' | 'Yoga & Wellness' | 'Home Organization';
  searchQuery: string;
  videoUrl: string;
  playlist: 'Watch Later' | 'Favorites' | 'Recently Viewed' | 'Saved';
  savedAt: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  phone: string;
  birthday?: string; // YYYY-MM-DD
  anniversary?: string;
  isEmergencyContact: boolean;
  shareCalendar: boolean;
  shareShopping: boolean;
  notes?: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  mood: 'peaceful' | 'grateful' | 'joyful' | 'tired' | 'reflective';
  gratitude?: string;
  tomorrowPlan?: string;
  isFavorite: boolean;
  photoDataUrl?: string;
  createdAt: string;
}

export interface VaultDocument {
  id: string;
  title: string;
  category: 'Medical Report' | 'Prescription' | 'Insurance' | 'Discharge Summary' | 'Identity' | 'Warranty' | 'Other';
  date: string;
  fileName: string;
  fileType: string;
  fileSizeKb: number;
  dataUrl?: string;
  notes?: string;
}

export type NotificationCategory =
  | 'water'
  | 'medicine'
  | 'medicine_low_stock'
  | 'medicine_expiry'
  | 'appointment'
  | 'devotional'
  | 'bill'
  | 'task'
  | 'walking'
  | 'yoga'
  | 'birthday'
  | 'festival';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  params: Record<string, string | number>;
  scheduledTime: string;
  read: boolean;
  completed: boolean;
  snoozedUntil?: string;
  createdAt: string;
}

export interface DailySummary {
  date: string; // YYYY-MM-DD
  waterGlasses: number;
  steps: number;
  mood?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  originalTranscript?: string;
  timestamp: string;
  attachmentName?: string;
  pendingActions?: PendingAIAction[];
  executedActions?: string[];
  error?: boolean;
}

export interface PendingAIAction {
  id: string;
  name: string;
  summary: string;
  args: Record<string, unknown>;
  status: 'pending' | 'confirmed' | 'cancelled' | 'failed';
}

export interface EmergencyContact {
  id: string;
  priority: 1 | 2 | 3 | 4 | 5;
  name: string;
  relation: string;
  phone: string;
}

export interface CelebrationContact {
  id: string;
  name: string;
  relation: string;
  phone?: string;
  email?: string;
  enabled: boolean;
}

export type ShaktiActionType =
  | 'pooja'
  | 'medicine'
  | 'water_goal'
  | 'fitness'
  | 'meal'
  | 'diary'
  | 'task';

export type ShaktiBadgeId =
  | 'surya-rising'
  | 'jala-lakshmi'
  | 'arogya-ratna'
  | 'bhakti-jyothi'
  | 'sakhi-walker'
  | 'annapurna-chef';

export interface ShaktiPointEvent {
  id: string;
  date: string;
  action: ShaktiActionType;
  points: number;
  label: string;
  timestamp: string;
}

export interface ShaktiStreaks {
  morningRoutineDays: number;
  waterGoalDays: number;
  medicineOnTimeDays: number;
  poojaCompletedCount: number;
  taskStreakDays: number;
  lastMorningDate?: string;
  lastWaterGoalDate?: string;
  lastMedicineDate?: string;
  lastTaskDate?: string;
}

export interface ShaktiAchievements {
  totalPoints: number;
  dailyHistory: Record<string, number>;
  recentEvents: ShaktiPointEvent[];
  streaks: ShaktiStreaks;
  unlockedBadges: Partial<Record<ShaktiBadgeId, string>>; // badgeId -> ISO date unlocked
  reachedMilestones: number[];
  shareableBadges: ShaktiBadgeId[];
}

export interface CelebrationModalPayload {
  kind: 'badge' | 'milestone';
  title: string;
  subtitle: string;
  totalPoints: number;
  pointsEarned?: number;
  badgeId?: ShaktiBadgeId;
  badgeName?: string;
  badgeSymbol?: string;
  milestonePoints?: number;
}

export interface IncomingWish {
  id: string;
  senderName: string;
  optionalMessage?: string;
  milestoneTitle: string;
  dayThemeKey: string;
  celebrationId?: string;
  createdAt: string;
  read: boolean;
  spoken: boolean;
}

export interface MahaUserData {
  profile: UserProfile;
  healthReports: HealthReport[];
  medicines: Medicine[];
  medicineLogs: MedicineLog[];
  appointments: DoctorAppointment[];
  foodLogs: FoodLog[];
  skinLogs: SkinLog[];
  hairLogs: HairLog[];
  fitnessLogs: FitnessLog[];
  tasks: TaskItem[];
  homeBills: HomeBill[];
  homeMaintenance: HomeMaintenanceItem[];
  shoppingItems: ShoppingItem[];
  expenses: ExpenseItem[];
  savingsGoals: SavingsGoal[];
  calendarEvents: CalendarEvent[];
  sankalps: SankalpItem[];
  templeVisits: TempleVisit[];
  poojaPlans: PoojaPlan[];
  devotionalJournal: DevotionalJournalEntry[];
  recipes: RecipeItem[];
  savedVideos: SavedVideo[];
  familyMembers: FamilyMember[];
  emergencyContacts: EmergencyContact[];
  celebrationContacts: CelebrationContact[];
  achievements: ShaktiAchievements;
  diaryEntries: DiaryEntry[];
  notifications: AppNotification[];
  documents: VaultDocument[];
  dailySummaries: Record<string, DailySummary>;
  dailyPoojaChecks?: Record<string, boolean>;
  chatHistory: ChatMessage[];
}
