export type NavTab = 'today' | 'week' | 'year' | 'maps' | 'insights' | 'me';

export type InsightsSubTab = 'overview' | 'sections' | 'notes' | 'custom';
export type BuiltInSectionId = 'reading' | 'academics' | 'work' | 'fitness' | 'learning';
export type ModuleTabId = 'overview' | 'workspace' | 'history' | 'notes';

export type WeekStart = 0 | 1; // 0 = Sunday, 1 = Monday
export type TimeFormat = '12h' | '24h';
export type DateFormat = 'MMM d, yyyy' | 'd MMM yyyy' | 'yyyy-MM-dd' | 'MM/dd/yyyy';
export type ThemeMode = 'auto' | 'classic';
export type AppearanceThemeId =
  | 'emerald'
  | 'midnight'
  | 'violet'
  | 'burgundy'
  | 'graphite'
  | 'amber'
  | 'teal';
export type FontPackId =
  | 'neo-classic'
  | 'modern-geometric'
  | 'editorial-calm'
  | 'precision-tech';
export type GlassIntensity = 'subtle' | 'pure' | 'rich' | 'liquid';
export type TimeOfDayIntensity = 'subtle' | 'standard' | 'pronounced';
export type WallpaperVisibility = 'subtle' | 'balanced' | 'visible';

export interface AppearanceConfig {
  themeId: AppearanceThemeId;
  fontPackId: FontPackId;
  glassIntensity: GlassIntensity;
  timeOfDayEnabled: boolean;
  timeOfDayIntensity: TimeOfDayIntensity;
  wallpaperEnabled?: boolean;
  wallpaperVisibility?: WallpaperVisibility;
}

export interface WallpaperAsset {
  id: 'active';
  blob: Blob;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  updatedAt: string;
}

export type EventCategory = 'focus' | 'health' | 'personal' | 'social' | 'routine' | 'other';
export type GoalCategory =
  | 'Education'
  | 'Career'
  | 'Health'
  | 'Finance'
  | 'Relationships'
  | 'Personal Growth'
  | 'Travel'
  | 'Other';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskBucket = 'top3' | 'plan' | 'list';

export interface AppSettings {
  id: 'default';
  userName: string;
  userBio: string;
  wordOfTheYear: string;
  activeYear: number;
  weekStart: WeekStart;
  timeFormat: TimeFormat;
  dateFormat: DateFormat;
  waterTarget: number; // 0 = not configured yet
  waterServingMl: number;
  sleepTarget: number;
  sleepPreferredBedtime?: string; // e.g. "23:30" (flexible preference on non-school days)
  sleepPreferredWake?: string; // e.g. "07:30"
  moveTargetMinutes: number;
  exerciseWeeklyTarget?: number; // e.g. 4 sessions/week
  readingTargetPages: number;
  readingTargetMinutes?: number; // e.g. 15–20 min/day
  currentBookTitle: string;
  ambientGlow: boolean;
  compactDensity: boolean;
  themeMode: ThemeMode;
  appearance?: AppearanceConfig;
  onboardingCompleted: boolean;
  demoCleanupDone?: boolean;
  blueprint2027Initialized?: boolean;
  initializedAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  title: string;
  description?: string;
  reminderTime?: string; // "HH:mm"
  recurrenceDays: number[]; // 0=Sun..6=Sat
  weeklyTarget?: number; // e.g. 4 for 4x/week habits
  nonPunitive?: boolean; // e.g. nutrition habits without punitive streak resets
  isExerciseTracker?: boolean; // marks habit synchronized with MoveCard duration logging
  linkedGoalId?: string;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface HabitCompletion {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  completedAt: string;
}

export interface StreakTracker {
  id: string;
  title: string;
  kind: 'reduce' | 'build';
  startDate: string; // YYYY-MM-DD
  milestoneTarget: number;
  bestStreak: number;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface StreakLog {
  id: string; // `${trackerId}_${date}`
  trackerId: string;
  date: string; // YYYY-MM-DD
  status: 'clean' | 'slipped';
  note?: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  bucket: TaskBucket;
  date?: string; // YYYY-MM-DD (undefined for unscheduled backlog)
  time?: string; // "HH:mm"
  durationMinutes?: number;
  priority: TaskPriority;
  category: string;
  linkedGoalId?: string;
  linkedEventId?: string; // optional link to calendarEvents single source of truth
  linkedMapNodeId?: string; // optional back-link to MAPS node that spawned this task
  recurrencePattern?: 'once' | 'daily' | 'alternate' | 'weekly';
  recurrenceAnchorDate?: string; // YYYY-MM-DD start date (used for alternate/date ranges)
  recurrenceEndDate?: string; // YYYY-MM-DD optional end date
  recurrenceDayOfWeek?: number; // 0=Sun..6=Sat for weekly recurring tasks
  completed: boolean;
  completedAt?: string;
  sortOrder: number;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD (start date)
  endDate?: string; // YYYY-MM-DD (inclusive end date for multi-day all-day ranges)
  startMinutes: number; // 0..1439
  durationMinutes: number; // e.g., 60
  allDay: boolean;
  category: EventCategory;
  color: string; // CSS hex or semantic token
  repeatDays: number[]; // 0=Sun..6=Sat
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WaterLog {
  date: string; // YYYY-MM-DD (PK)
  glasses: number;
  target: number;
  updatedAt: string;
}

export interface SleepLog {
  date: string; // YYYY-MM-DD (PK)
  hours: number;
  target: number;
  updatedAt: string;
}

export interface MoveLog {
  date: string; // YYYY-MM-DD (PK)
  minutes: number;
  target: number;
  updatedAt: string;
}

export interface ReadingLog {
  date: string; // YYYY-MM-DD (PK)
  pages: number;
  target: number;
  bookTitle: string;
  updatedAt: string;
}

export interface CheckInLog {
  date: string; // YYYY-MM-DD (PK)
  mood: number | null; // 1..5
  energy: number | null; // 1..5
  updatedAt: string;
}

export interface DailyLineLog {
  date: string; // YYYY-MM-DD (PK)
  text: string;
  updatedAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface AnnualGoal {
  id: string;
  year: number;
  title: string;
  description: string;
  category: GoalCategory;
  deadline: string; // YYYY-MM-DD (empty if unconfirmed/open-ended)
  progress: number; // 0..100
  milestones: GoalMilestone[];
  completed: boolean;
  featured: boolean;
  priorityRank?: number; // 1..5 for primary priorities
  section?: 'priority' | 'additional' | 'optional';
  status?: 'not_started' | 'in_progress' | 'completed' | 'optional';
  createdAt: string;
  updatedAt: string;
}

export type ReadingCollection = 'books' | 'essays' | 'papers';
export type ReadingStatus = 'planned' | 'reading' | 'completed';

export interface ReadingItem {
  id: string;
  collection: ReadingCollection;
  title: string;
  authorOrSource?: string;
  topic?: string;
  status: ReadingStatus;
  pagesRead?: number; // optional synced progress from TODAY ReadingCard
  totalPages?: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface LifeWheelScore {
  id: string; // `${year}_${key}`
  year: number;
  key: string;
  label: string;
  score: number; // 1..10
  sortOrder: number;
  updatedAt: string;
}

export interface MindMap {
  id: string;
  title: string;
  subtitle: string;
  isHub: boolean;
  parentMapId?: string;
  createdAt: string;
  updatedAt: string;
}

export type MindMapNodeType = 'idea' | 'task' | 'goal' | 'note';

export interface MindMapNode {
  id: string;
  mapId: string;
  label: string;
  description?: string;
  x: number;
  y: number;
  kind: 'root' | 'hub' | 'branch' | 'leaf';
  nodeType?: MindMapNodeType; // v1.3.0 semantic node role (idea/task/goal/note)
  linkedTaskId?: string; // optional link to actual db.tasks record
  linkedGoalId?: string; // optional link to actual db.annualGoals record
  note?: string; // contextual note body
  targetMapId?: string;
  parentId?: string;
  orderIndex?: number;
  color?: string;
}

export interface MindMapEdge {
  id: string;
  mapId: string;
  source: string;
  target: string;
  variant: 'dotted' | 'curved' | 'straight';
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: string;
  sectionId?: string; // Optional link to built-in or custom INSIGHTS section
  pinned: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InsightItemKind =
  | 'subject'
  | 'topic'
  | 'assignment'
  | 'resource'
  | 'project'
  | 'deliverable'
  | 'milestone'
  | 'skill';

export type InsightItemStatus = 'planned' | 'active' | 'paused' | 'completed';

export interface InsightItem {
  id: string;
  sectionId: string; // e.g. 'academics' | 'work' | 'learning' | custom section id
  kind: InsightItemKind;
  title: string;
  parentId?: string; // e.g. topic/assignment -> subjectId, deliverable -> projectId
  status: InsightItemStatus;
  description?: string;
  stage?: string; // flexible stage label for Learning & Skills (e.g. 'Exploring', 'Practising', 'Confident')
  targetDate?: string; // YYYY-MM-DD optional
  urlOrRef?: string; // optional link / book / resource reference
  createdAt: string;
  updatedAt: string;
}

export type ActivityTrackerType =
  | 'completion'
  | 'duration'
  | 'count'
  | 'session'
  | 'rating'
  | 'journal';

export interface CustomTrackerDef {
  id: string;
  label: string;
  type: ActivityTrackerType;
  unit?: string; // e.g. 'min', 'shots', 'reps', 'pages'
  target?: number;
}

export interface CustomSection {
  id: string;
  name: string;
  description: string;
  icon: string; // curated lucide icon key
  enabled: boolean;
  archived: boolean;
  trackers: CustomTrackerDef[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SectionPref {
  id: BuiltInSectionId;
  enabled: boolean;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  sectionId: string; // built-in id or custom section id
  itemId?: string; // optional linked subject/project/skill/assignment id
  trackerId?: string; // optional linked custom tracker id
  date: string; // YYYY-MM-DD
  kind: ActivityTrackerType;
  title: string;
  durationMinutes?: number;
  value?: number;
  unit?: string;
  rating?: number; // 1..5
  completed?: boolean;
  note?: string;
  createdAt: string;
}

export interface QuickCaptureDraft {
  id: 'default';
  text: string;
  updatedAt: string;
}
