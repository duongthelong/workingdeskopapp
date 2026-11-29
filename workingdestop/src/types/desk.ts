export type DeskTab = 'overview' | 'dossiers' | 'calendar' | 'vision';

export type DossierColorKey =
  | 'amber'
  | 'terracotta'
  | 'sage'
  | 'slate'
  | 'plum'
  | 'ochre'
  | 'espresso'
  | 'teal';

export type DossierIconKey =
  | 'folder'
  | 'book'
  | 'briefcase'
  | 'code'
  | 'graduation'
  | 'compass'
  | 'palette'
  | 'target'
  | 'lightbulb'
  | 'music'
  | 'fileText'
  | 'layers'
  | 'globe'
  | 'star'
  | 'feather'
  | 'camera';

export interface DossierDocument {
  id: string;
  title: string;
  docType: 'note' | 'file';
  content: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DossierLink {
  id: string;
  title: string;
  url: string;
  description?: string;
  createdAt: string;
}

export interface Dossier {
  id: string;
  name: string;
  color: DossierColorKey;
  icon: DossierIconKey;
  linkedTaskId?: string;
  documents: DossierDocument[];
  links: DossierLink[];
  notebookContent: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskItem {
  id: string;
  title: string;
  isGoal: boolean;
  completed: boolean;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  linkedDossierId: string;
  googleEventId?: string;
  createdAt: string;
}

export type NoteColorKey = 'cream' | 'amber' | 'sage' | 'terracotta';

export interface QuickNote {
  id: string;
  content: string;
  color: NoteColorKey;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CalendarViewMode = 'month' | 'week' | 'day';

export interface CalendarSettings {
  weekStartsOn: 1 | 0; // 1 = Thứ Hai, 0 = Chủ Nhật
  workHoursStart: number; // 0..23
  workHoursEnd: number; // 1..24
  defaultView: CalendarViewMode;
  showCompletedTasks: boolean;
}

export interface LocalCalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location?: string;
  linkedDossierId?: string;
  googleEventId?: string;
}

export interface GoogleCalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
}

export type MusicPlatform = 'youtube' | 'spotify';

export interface MusicTrack {
  id: string;
  title: string;
  platform: MusicPlatform;
  originalUrl: string;
  embedUrl: string;
  addedAt: string;
}

export interface VisionCard {
  id: string;
  title: string;
  affirmation: string;
  category: string;
  targetDate: string;
  imageUrl: string;
  dailyCompletedDates: string[]; // array of YYYY-MM-DD
  createdAt: string;
}

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}
