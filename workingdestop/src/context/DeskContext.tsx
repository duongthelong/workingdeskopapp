import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_CALENDAR_SETTINGS,
  DEFAULT_POMODORO_SETTINGS,
  INITIAL_DOSSIERS,
  INITIAL_LOCAL_EVENTS,
  INITIAL_MUSIC_TRACKS,
  INITIAL_NOTES,
  INITIAL_TASKS,
  INITIAL_VISION_CARDS,
  getTodayDateStr,
} from '../data/initialDeskData';
import { pickSmartDossierStyle } from '../lib/dossierPalette';
import { clearAccessToken, googleSignIn, initAuth, logout } from '../lib/googleAuth';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  fetchGoogleCalendarEvents,
  updateGoogleCalendarEvent,
  type CalendarEventPayload,
} from '../lib/googleCalendar';
import type {
  CalendarSettings,
  DeskTab,
  Dossier,
  DossierColorKey,
  DossierDocument,
  DossierIconKey,
  DossierLink,
  GoogleCalendarEventItem,
  LocalCalendarEvent,
  MusicTrack,
  NoteColorKey,
  PomodoroMode,
  PomodoroSettings,
  QuickNote,
  TaskItem,
  TaskPriority,
  VisionCard,
} from '../types/desk';

const STORAGE_KEY = 'ban_lam_viec_desk_v1';

interface StoredDeskData {
  tasks: TaskItem[];
  dossiers: Dossier[];
  notes: QuickNote[];
  localEvents: LocalCalendarEvent[];
  calendarSettings: CalendarSettings;
  musicTracks: MusicTrack[];
  activeTrackId: string | null;
  visionCards: VisionCard[];
  dailyIntention: string;
  pomodoroSettings: PomodoroSettings;
  pomodoroSessions: number;
}

function loadStoredData(): StoredDeskData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDeskData>;
      return {
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : INITIAL_TASKS,
        dossiers: Array.isArray(parsed.dossiers) ? parsed.dossiers : INITIAL_DOSSIERS,
        notes: Array.isArray(parsed.notes) ? parsed.notes : INITIAL_NOTES,
        localEvents: Array.isArray(parsed.localEvents) ? parsed.localEvents : INITIAL_LOCAL_EVENTS,
        calendarSettings: { ...DEFAULT_CALENDAR_SETTINGS, ...(parsed.calendarSettings || {}) },
        musicTracks: Array.isArray(parsed.musicTracks) ? parsed.musicTracks : INITIAL_MUSIC_TRACKS,
        activeTrackId:
          parsed.activeTrackId !== undefined
            ? parsed.activeTrackId
            : INITIAL_MUSIC_TRACKS[0]?.id || null,
        visionCards: Array.isArray(parsed.visionCards) ? parsed.visionCards : INITIAL_VISION_CARDS,
        dailyIntention:
          typeof parsed.dailyIntention === 'string'
            ? parsed.dailyIntention
            : 'Giữ tâm trí bình tĩnh, hoàn thành trọn vẹn từng việc quan trọng trong buổi tối hôm nay.',
        pomodoroSettings: { ...DEFAULT_POMODORO_SETTINGS, ...(parsed.pomodoroSettings || {}) },
        pomodoroSessions:
          typeof parsed.pomodoroSessions === 'number' ? parsed.pomodoroSessions : 0,
      };
    }
  } catch (err) {
    console.warn('Không thể đọc dữ liệu bàn làm việc đã lưu:', err);
  }

  return {
    tasks: INITIAL_TASKS,
    dossiers: INITIAL_DOSSIERS,
    notes: INITIAL_NOTES,
    localEvents: INITIAL_LOCAL_EVENTS,
    calendarSettings: DEFAULT_CALENDAR_SETTINGS,
    musicTracks: INITIAL_MUSIC_TRACKS,
    activeTrackId: INITIAL_MUSIC_TRACKS[0]?.id || null,
    visionCards: INITIAL_VISION_CARDS,
    dailyIntention:
      'Giữ tâm trí bình tĩnh, hoàn thành trọn vẹn từng việc quan trọng trong buổi tối hôm nay.',
    pomodoroSettings: DEFAULT_POMODORO_SETTINGS,
    pomodoroSessions: 0,
  };
}

function playGentleDeskChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 warm chord
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + idx * 0.14 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.14 + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 1.25);
    });
  } catch {
    // Ignore audio context errors if browser restricts autoplay
  }
}

export interface CreateTaskInput {
  title: string;
  isGoal: boolean;
  priority: TaskPriority;
  dueDate: string;
  dueTime?: string;
  dossierColor?: DossierColorKey;
  dossierIcon?: DossierIconKey;
  syncToGoogle?: boolean;
}

interface DeskContextValue {
  activeTab: DeskTab;
  setActiveTab: (tab: DeskTab) => void;
  selectedDossierId: string | null;
  openDossier: (dossierId: string) => void;

  // Toast feedback
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Tasks & Goals (auto-creating Dossiers)
  tasks: TaskItem[];
  createTaskWithDossier: (input: CreateTaskInput) => Promise<{ task: TaskItem; dossier: Dossier }>;
  toggleTask: (taskId: string) => void;
  updateTask: (taskId: string, patch: Partial<TaskItem>) => void;
  deleteTask: (taskId: string) => void;

  // Dossiers
  dossiers: Dossier[];
  createDossier: (name: string, color?: DossierColorKey, icon?: DossierIconKey) => Dossier;
  updateDossier: (dossierId: string, patch: Partial<Dossier>) => void;
  deleteDossier: (dossierId: string) => void;
  addDossierDocument: (
    dossierId: string,
    doc: Omit<DossierDocument, 'id' | 'createdAt' | 'updatedAt'>
  ) => void;
  updateDossierDocument: (dossierId: string, docId: string, patch: Partial<DossierDocument>) => void;
  deleteDossierDocument: (dossierId: string, docId: string) => void;
  addDossierLink: (dossierId: string, link: Omit<DossierLink, 'id' | 'createdAt'>) => void;
  deleteDossierLink: (dossierId: string, linkId: string) => void;

  // Quick Notes
  notes: QuickNote[];
  addQuickNote: (content: string, color: NoteColorKey) => void;
  updateQuickNote: (noteId: string, patch: Partial<QuickNote>) => void;
  deleteQuickNote: (noteId: string) => void;
  togglePinNote: (noteId: string) => void;
  convertNoteToTask: (noteId: string) => void;

  // Calendar & Google Sync
  localEvents: LocalCalendarEvent[];
  calendarSettings: CalendarSettings;
  updateCalendarSettings: (patch: Partial<CalendarSettings>) => void;
  addLocalEvent: (evt: Omit<LocalCalendarEvent, 'id'>) => void;
  updateLocalEvent: (eventId: string, patch: Partial<LocalCalendarEvent>) => void;
  deleteLocalEvent: (eventId: string) => void;

  // Google Auth & Calendar API
  googleUser: User | null;
  googleToken: string | null;
  needsGoogleAuth: boolean;
  isLoggingIn: boolean;
  googleEvents: GoogleCalendarEventItem[];
  isSyncingCalendar: boolean;
  calendarSyncError: string | null;
  lastSyncedAt: string | null;
  handleGoogleSignIn: () => Promise<void>;
  handleGoogleLogout: () => Promise<void>;
  syncGoogleCalendar: (tokenOverride?: string) => Promise<void>;
  createRemoteGoogleEvent: (payload: CalendarEventPayload) => Promise<GoogleCalendarEventItem | null>;
  updateRemoteGoogleEvent: (eventId: string, payload: CalendarEventPayload) => Promise<void>;
  deleteRemoteGoogleEvent: (eventId: string) => Promise<void>;

  // Music Player
  musicTracks: MusicTrack[];
  activeTrackId: string | null;
  setActiveTrackId: (id: string | null) => void;
  addMusicTrack: (track: Omit<MusicTrack, 'id' | 'addedAt'>) => void;
  removeMusicTrack: (trackId: string) => void;

  // Vision Board
  visionCards: VisionCard[];
  dailyIntention: string;
  setDailyIntention: (text: string) => void;
  addVisionCard: (card: Omit<VisionCard, 'id' | 'dailyCompletedDates' | 'createdAt'>) => void;
  updateVisionCard: (cardId: string, patch: Partial<VisionCard>) => void;
  deleteVisionCard: (cardId: string) => void;
  toggleVisionDailyHabit: (cardId: string) => void;

  // Pomodoro
  pomodoroMode: PomodoroMode;
  pomodoroSecondsLeft: number;
  pomodoroRunning: boolean;
  pomodoroSessions: number;
  pomodoroActiveTaskId: string | null;
  pomodoroSettings: PomodoroSettings;
  setPomodoroActiveTaskId: (id: string | null) => void;
  startPomodoro: () => void;
  pausePomodoro: () => void;
  resetPomodoro: () => void;
  switchPomodoroMode: (mode: PomodoroMode) => void;
  updatePomodoroSettings: (settings: PomodoroSettings) => void;
}

const DeskContext = createContext<DeskContextValue | null>(null);

export function DeskProvider({ children }: { children: React.ReactNode }) {
  const initialRef = useRef<StoredDeskData | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadStoredData();
  }
  const init = initialRef.current;

  const [activeTab, setActiveTab] = useState<DeskTab>('overview');
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(
    init.dossiers[0]?.id || null
  );

  const [tasks, setTasks] = useState<TaskItem[]>(init.tasks);
  const [dossiers, setDossiers] = useState<Dossier[]>(init.dossiers);
  const [notes, setNotes] = useState<QuickNote[]>(init.notes);
  const [localEvents, setLocalEvents] = useState<LocalCalendarEvent[]>(init.localEvents);
  const [calendarSettings, setCalendarSettings] = useState<CalendarSettings>(init.calendarSettings);
  const [musicTracks, setMusicTracks] = useState<MusicTrack[]>(init.musicTracks);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(init.activeTrackId);
  const [visionCards, setVisionCards] = useState<VisionCard[]>(init.visionCards);
  const [dailyIntention, setDailyIntention] = useState<string>(init.dailyIntention);

  // Pomodoro state
  const [pomodoroSettings, setPomodoroSettings] = useState<PomodoroSettings>(init.pomodoroSettings);
  const [pomodoroMode, setPomodoroMode] = useState<PomodoroMode>('focus');
  const [pomodoroSecondsLeft, setPomodoroSecondsLeft] = useState<number>(
    init.pomodoroSettings.focusMinutes * 60
  );
  const [pomodoroRunning, setPomodoroRunning] = useState<boolean>(false);
  const [pomodoroSessions, setPomodoroSessions] = useState<number>(init.pomodoroSessions);
  const [pomodoroActiveTaskId, setPomodoroActiveTaskId] = useState<string | null>(
    init.tasks.find((t) => !t.completed)?.id || null
  );

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  // Google Auth & Calendar state (token strictly in memory)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState<boolean>(true);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEventItem[]>([]);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState<boolean>(false);
  const [calendarSyncError, setCalendarSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Persist desk data to localStorage
  useEffect(() => {
    try {
      const payload: StoredDeskData = {
        tasks,
        dossiers,
        notes,
        localEvents,
        calendarSettings,
        musicTracks,
        activeTrackId,
        visionCards,
        dailyIntention,
        pomodoroSettings,
        pomodoroSessions,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn('Không thể lưu dữ liệu vào trình duyệt:', err);
    }
  }, [
    tasks,
    dossiers,
    notes,
    localEvents,
    calendarSettings,
    musicTracks,
    activeTrackId,
    visionCards,
    dailyIntention,
    pomodoroSettings,
    pomodoroSessions,
  ]);

  const syncGoogleCalendar = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || googleToken;
      if (!token) {
        setNeedsGoogleAuth(true);
        return;
      }

      setIsSyncingCalendar(true);
      setCalendarSyncError(null);
      try {
        const start = new Date();
        start.setDate(start.getDate() - 45);
        const end = new Date();
        end.setDate(end.getDate() + 75);

        const items = await fetchGoogleCalendarEvents(
          token,
          start.toISOString(),
          end.toISOString()
        );
        setGoogleEvents(items);
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 401 || status === 403) {
          clearAccessToken();
          setGoogleToken(null);
          setNeedsGoogleAuth(true);
          setCalendarSyncError('Phiên kết nối Google Calendar đã hết hạn. Vui lòng đăng nhập lại.');
        } else {
          setCalendarSyncError(
            err instanceof Error ? err.message : 'Không thể đồng bộ Google Calendar.'
          );
        }
      } finally {
        setIsSyncingCalendar(false);
      }
    },
    [googleToken]
  );

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
        setNeedsGoogleAuth(!token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
        setNeedsGoogleAuth(true);
        setGoogleEvents([]);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setIsLoggingIn(true);
    setCalendarSyncError(null);
    try {
      const res = await googleSignIn();
      setGoogleUser(res.user);
      setGoogleToken(res.accessToken);
      setNeedsGoogleAuth(false);
      showToast('Đã kết nối tài khoản Google Calendar.');
      await syncGoogleCalendar(res.accessToken);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Đăng nhập Google chưa thành công.';
      setCalendarSyncError(message);
      showToast('Chưa thể hoàn tất đăng nhập Google.');
    } finally {
      setIsLoggingIn(false);
    }
  }, [showToast, syncGoogleCalendar]);

  const handleGoogleLogout = useCallback(async () => {
    await logout();
    setGoogleUser(null);
    setGoogleToken(null);
    setNeedsGoogleAuth(true);
    setGoogleEvents([]);
    setLastSyncedAt(null);
    showToast('Đã ngắt kết nối Google Calendar.');
  }, [showToast]);

  const createRemoteGoogleEvent = useCallback(
    async (payload: CalendarEventPayload): Promise<GoogleCalendarEventItem | null> => {
      if (!googleToken) {
        setNeedsGoogleAuth(true);
        showToast('Vui lòng đăng nhập Google để đồng bộ sự kiện lên Google Calendar.');
        return null;
      }
      const created = await createGoogleCalendarEvent(googleToken, payload);
      await syncGoogleCalendar(googleToken);
      showToast('Đã thêm sự kiện vào Google Calendar.');
      return created;
    },
    [googleToken, showToast, syncGoogleCalendar]
  );

  const updateRemoteGoogleEvent = useCallback(
    async (eventId: string, payload: CalendarEventPayload) => {
      if (!googleToken) {
        setNeedsGoogleAuth(true);
        throw new Error('Cần đăng nhập Google để cập nhật sự kiện.');
      }
      await updateGoogleCalendarEvent(googleToken, eventId, payload);
      await syncGoogleCalendar(googleToken);
      showToast('Đã cập nhật sự kiện trên Google Calendar.');
    },
    [googleToken, showToast, syncGoogleCalendar]
  );

  const deleteRemoteGoogleEvent = useCallback(
    async (eventId: string) => {
      if (!googleToken) {
        setNeedsGoogleAuth(true);
        throw new Error('Cần đăng nhập Google để xóa sự kiện.');
      }
      await deleteGoogleCalendarEvent(googleToken, eventId);
      await syncGoogleCalendar(googleToken);
      showToast('Đã xóa sự kiện khỏi Google Calendar.');
    },
    [googleToken, showToast, syncGoogleCalendar]
  );

  // Pomodoro countdown ticker
  useEffect(() => {
    if (!pomodoroRunning) return;
    const interval = window.setInterval(() => {
      setPomodoroSecondsLeft((prev) => {
        if (prev <= 1) {
          setPomodoroRunning(false);
          playGentleDeskChime();
          if (pomodoroMode === 'focus') {
            setPomodoroSessions((s) => s + 1);
            showToast('Hoàn thành 1 phiên tập trung Pomodoro! Hãy nghỉ ngơi vài phút.');
          } else {
            showToast('Hết giờ nghỉ! Sẵn sàng cho phiên tập trung tiếp theo.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pomodoroRunning, pomodoroMode, showToast]);

  const getModeDurationSeconds = useCallback(
    (mode: PomodoroMode, settings: PomodoroSettings) => {
      if (mode === 'focus') return settings.focusMinutes * 60;
      if (mode === 'shortBreak') return settings.shortBreakMinutes * 60;
      return settings.longBreakMinutes * 60;
    },
    []
  );

  const startPomodoro = useCallback(() => {
    setPomodoroSecondsLeft((prev) =>
      prev <= 0 ? getModeDurationSeconds(pomodoroMode, pomodoroSettings) : prev
    );
    setPomodoroRunning(true);
  }, [getModeDurationSeconds, pomodoroMode, pomodoroSettings]);

  const pausePomodoro = useCallback(() => {
    setPomodoroRunning(false);
  }, []);

  const resetPomodoro = useCallback(() => {
    setPomodoroRunning(false);
    setPomodoroSecondsLeft(getModeDurationSeconds(pomodoroMode, pomodoroSettings));
  }, [getModeDurationSeconds, pomodoroMode, pomodoroSettings]);

  const switchPomodoroMode = useCallback(
    (mode: PomodoroMode) => {
      setPomodoroRunning(false);
      setPomodoroMode(mode);
      setPomodoroSecondsLeft(getModeDurationSeconds(mode, pomodoroSettings));
    },
    [getModeDurationSeconds, pomodoroSettings]
  );

  const updatePomodoroSettings = useCallback(
    (next: PomodoroSettings) => {
      setPomodoroSettings(next);
      setPomodoroRunning(false);
      setPomodoroSecondsLeft(getModeDurationSeconds(pomodoroMode, next));
      showToast('Đã cập nhật thời lượng đồng hồ Pomodoro.');
    },
    [getModeDurationSeconds, pomodoroMode, showToast]
  );

  const openDossier = useCallback((dossierId: string) => {
    setSelectedDossierId(dossierId);
    setActiveTab('dossiers');
  }, []);

  // Atomic Task + Auto-Dossier creation
  const createTaskWithDossier = useCallback(
    async (input: CreateTaskInput) => {
      const now = new Date().toISOString();
      const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const dossierId = `dossier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const smart = pickSmartDossierStyle(input.title, input.isGoal, dossiers.length);

      const newDossier: Dossier = {
        id: dossierId,
        name: input.title.trim(),
        color: input.dossierColor || smart.color,
        icon: input.dossierIcon || smart.icon,
        linkedTaskId: taskId,
        documents: [],
        links: [],
        notebookContent: `# ${input.title.trim()}\n\nGhi chép, ý tưởng và tài liệu liên quan được tổng hợp tại đây.`,
        createdAt: now,
        updatedAt: now,
      };

      let googleEventId: string | undefined;
      if (input.syncToGoogle && googleToken) {
        try {
          const startTime = input.dueTime || '09:00';
          const [hh, mm] = startTime.split(':').map(Number);
          const endHour = String((hh + 1) % 24).padStart(2, '0');
          const endTime = `${endHour}:${String(mm || 0).padStart(2, '0')}`;
          const created = await createGoogleCalendarEvent(googleToken, {
            summary: input.isGoal ? `[Mục tiêu] ${input.title.trim()}` : input.title.trim(),
            description: `Tự động liên kết với tập hồ sơ "${newDossier.name}" trên Bàn Làm Việc.`,
            date: input.dueDate,
            startTime,
            endTime,
          });
          googleEventId = created.id;
          syncGoogleCalendar(googleToken);
        } catch (err) {
          console.warn('Không thể đẩy lịch lên Google Calendar:', err);
        }
      }

      const newTask: TaskItem = {
        id: taskId,
        title: input.title.trim(),
        isGoal: input.isGoal,
        completed: false,
        priority: input.priority,
        dueDate: input.dueDate,
        dueTime: input.dueTime,
        linkedDossierId: dossierId,
        googleEventId,
        createdAt: now,
      };

      setDossiers((prev) => [newDossier, ...prev]);
      setTasks((prev) => [newTask, ...prev]);
      setSelectedDossierId(dossierId);

      showToast(
        googleEventId
          ? `Đã tạo "${newTask.title}", sinh Tập hồ sơ riêng & đồng bộ Google Calendar.`
          : `Đã tạo "${newTask.title}" và tự động mở Tập hồ sơ lưu trữ tương ứng.`
      );

      return { task: newTask, dossier: newDossier };
    },
    [dossiers.length, googleToken, showToast, syncGoogleCalendar]
  );

  const toggleTask = useCallback((taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const updateTask = useCallback((taskId: string, patch: Partial<TaskItem>) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));
  }, []);

  const deleteTask = useCallback(
    (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      showToast('Đã xóa công việc khỏi danh sách.');
    },
    [showToast]
  );

  // Dossiers CRUD
  const createDossier = useCallback(
    (name: string, color?: DossierColorKey, icon?: DossierIconKey) => {
      const now = new Date().toISOString();
      const smart = pickSmartDossierStyle(name, false, dossiers.length);
      const created: Dossier = {
        id: `dossier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        color: color || smart.color,
        icon: icon || smart.icon,
        documents: [],
        links: [],
        notebookContent: `# ${name.trim()}\n\n`,
        createdAt: now,
        updatedAt: now,
      };
      setDossiers((prev) => [created, ...prev]);
      setSelectedDossierId(created.id);
      showToast(`Đã tạo tập hồ sơ "${created.name}".`);
      return created;
    },
    [dossiers.length, showToast]
  );

  const updateDossier = useCallback((dossierId: string, patch: Partial<Dossier>) => {
    setDossiers((prev) =>
      prev.map((d) =>
        d.id === dossierId ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
      )
    );
  }, []);

  const deleteDossier = useCallback(
    (dossierId: string) => {
      setDossiers((prev) => {
        const remaining = prev.filter((d) => d.id !== dossierId);
        if (selectedDossierId === dossierId) {
          setSelectedDossierId(remaining[0]?.id || null);
        }
        return remaining;
      });
      showToast('Đã xóa tập hồ sơ.');
    },
    [selectedDossierId, showToast]
  );

  const addDossierDocument = useCallback(
    (dossierId: string, doc: Omit<DossierDocument, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newDoc: DossierDocument = {
        ...doc,
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: now,
        updatedAt: now,
      };
      setDossiers((prev) =>
        prev.map((d) =>
          d.id === dossierId
            ? { ...d, documents: [newDoc, ...d.documents], updatedAt: now }
            : d
        )
      );
      showToast('Đã lưu tài liệu vào tập hồ sơ.');
    },
    [showToast]
  );

  const updateDossierDocument = useCallback(
    (dossierId: string, docId: string, patch: Partial<DossierDocument>) => {
      const now = new Date().toISOString();
      setDossiers((prev) =>
        prev.map((d) =>
          d.id === dossierId
            ? {
                ...d,
                documents: d.documents.map((doc) =>
                  doc.id === docId ? { ...doc, ...patch, updatedAt: now } : doc
                ),
                updatedAt: now,
              }
            : d
        )
      );
    },
    []
  );

  const deleteDossierDocument = useCallback(
    (dossierId: string, docId: string) => {
      const now = new Date().toISOString();
      setDossiers((prev) =>
        prev.map((d) =>
          d.id === dossierId
            ? {
                ...d,
                documents: d.documents.filter((doc) => doc.id !== docId),
                updatedAt: now,
              }
            : d
        )
      );
      showToast('Đã xóa tài liệu khỏi tập hồ sơ.');
    },
    [showToast]
  );

  const addDossierLink = useCallback(
    (dossierId: string, link: Omit<DossierLink, 'id' | 'createdAt'>) => {
      const now = new Date().toISOString();
      const normalizedUrl = link.url.startsWith('http') ? link.url : `https://${link.url}`;
      const newLink: DossierLink = {
        ...link,
        url: normalizedUrl,
        id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: now,
      };
      setDossiers((prev) =>
        prev.map((d) =>
          d.id === dossierId
            ? { ...d, links: [newLink, ...d.links], updatedAt: now }
            : d
        )
      );
      showToast('Đã thêm đường link vào tập hồ sơ.');
    },
    [showToast]
  );

  const deleteDossierLink = useCallback(
    (dossierId: string, linkId: string) => {
      const now = new Date().toISOString();
      setDossiers((prev) =>
        prev.map((d) =>
          d.id === dossierId
            ? {
                ...d,
                links: d.links.filter((l) => l.id !== linkId),
                updatedAt: now,
              }
            : d
        )
      );
      showToast('Đã xóa đường link.');
    },
    [showToast]
  );

  // Quick Notes
  const addQuickNote = useCallback((content: string, color: NoteColorKey) => {
    const now = new Date().toISOString();
    const note: QuickNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      content: content.trim(),
      color,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [note, ...prev]);
  }, []);

  const updateQuickNote = useCallback((noteId: string, patch: Partial<QuickNote>) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      )
    );
  }, []);

  const deleteQuickNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  }, []);

  const togglePinNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n)));
  }, []);

  const convertNoteToTask = useCallback(
    (noteId: string) => {
      const note = notes.find((n) => n.id === noteId);
      if (!note) return;
      const firstLine = note.content.split('\n')[0].trim().slice(0, 80) || 'Công việc từ ghi chú';
      void createTaskWithDossier({
        title: firstLine,
        isGoal: false,
        priority: 'medium',
        dueDate: getTodayDateStr(),
      }).then(({ dossier }) => {
        updateDossier(dossier.id, {
          notebookContent: `# ${firstLine}\n\nNguồn từ ghi chú nhanh:\n${note.content}`,
        });
      });
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    },
    [createTaskWithDossier, notes, updateDossier]
  );

  // Local Calendar Events & Settings
  const updateCalendarSettings = useCallback((patch: Partial<CalendarSettings>) => {
    setCalendarSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const addLocalEvent = useCallback(
    (evt: Omit<LocalCalendarEvent, 'id'>) => {
      const newEvt: LocalCalendarEvent = {
        ...evt,
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      setLocalEvents((prev) => [...prev, newEvt]);
      showToast('Đã thêm sự kiện vào lịch cá nhân.');
    },
    [showToast]
  );

  const updateLocalEvent = useCallback((eventId: string, patch: Partial<LocalCalendarEvent>) => {
    setLocalEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, ...patch } : e)));
  }, []);

  const deleteLocalEvent = useCallback(
    (eventId: string) => {
      setLocalEvents((prev) => prev.filter((e) => e.id !== eventId));
      showToast('Đã xóa sự kiện khỏi lịch cá nhân.');
    },
    [showToast]
  );

  // Music Player
  const addMusicTrack = useCallback(
    (track: Omit<MusicTrack, 'id' | 'addedAt'>) => {
      const newTrack: MusicTrack = {
        ...track,
        id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        addedAt: new Date().toISOString(),
      };
      setMusicTracks((prev) => [newTrack, ...prev]);
      setActiveTrackId(newTrack.id);
      showToast(`Đang phát "${newTrack.title}".`);
    },
    [showToast]
  );

  const removeMusicTrack = useCallback(
    (trackId: string) => {
      setMusicTracks((prev) => {
        const next = prev.filter((t) => t.id !== trackId);
        if (activeTrackId === trackId) {
          setActiveTrackId(next[0]?.id || null);
        }
        return next;
      });
    },
    [activeTrackId]
  );

  // Vision Board
  const addVisionCard = useCallback(
    (card: Omit<VisionCard, 'id' | 'dailyCompletedDates' | 'createdAt'>) => {
      const created: VisionCard = {
        ...card,
        id: `vision-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        dailyCompletedDates: [],
        createdAt: new Date().toISOString(),
      };
      setVisionCards((prev) => [created, ...prev]);
      showToast('Đã ghim thẻ tầm nhìn mới lên bảng.');
    },
    [showToast]
  );

  const updateVisionCard = useCallback((cardId: string, patch: Partial<VisionCard>) => {
    setVisionCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, ...patch } : c)));
  }, []);

  const deleteVisionCard = useCallback(
    (cardId: string) => {
      setVisionCards((prev) => prev.filter((c) => c.id !== cardId));
      showToast('Đã gỡ thẻ khỏi bảng tầm nhìn.');
    },
    [showToast]
  );

  const toggleVisionDailyHabit = useCallback((cardId: string) => {
    const today = getTodayDateStr();
    setVisionCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        const exists = c.dailyCompletedDates.includes(today);
        const dailyCompletedDates = exists
          ? c.dailyCompletedDates.filter((d) => d !== today)
          : [...c.dailyCompletedDates, today];
        return { ...c, dailyCompletedDates };
      })
    );
  }, []);

  const value: DeskContextValue = {
    activeTab,
    setActiveTab,
    selectedDossierId,
    openDossier,
    toastMessage,
    showToast,
    tasks,
    createTaskWithDossier,
    toggleTask,
    updateTask,
    deleteTask,
    dossiers,
    createDossier,
    updateDossier,
    deleteDossier,
    addDossierDocument,
    updateDossierDocument,
    deleteDossierDocument,
    addDossierLink,
    deleteDossierLink,
    notes,
    addQuickNote,
    updateQuickNote,
    deleteQuickNote,
    togglePinNote,
    convertNoteToTask,
    localEvents,
    calendarSettings,
    updateCalendarSettings,
    addLocalEvent,
    updateLocalEvent,
    deleteLocalEvent,
    googleUser,
    googleToken,
    needsGoogleAuth,
    isLoggingIn,
    googleEvents,
    isSyncingCalendar,
    calendarSyncError,
    lastSyncedAt,
    handleGoogleSignIn,
    handleGoogleLogout,
    syncGoogleCalendar,
    createRemoteGoogleEvent,
    updateRemoteGoogleEvent,
    deleteRemoteGoogleEvent,
    musicTracks,
    activeTrackId,
    setActiveTrackId,
    addMusicTrack,
    removeMusicTrack,
    visionCards,
    dailyIntention,
    setDailyIntention,
    addVisionCard,
    updateVisionCard,
    deleteVisionCard,
    toggleVisionDailyHabit,
    pomodoroMode,
    pomodoroSecondsLeft,
    pomodoroRunning,
    pomodoroSessions,
    pomodoroActiveTaskId,
    pomodoroSettings,
    setPomodoroActiveTaskId,
    startPomodoro,
    pausePomodoro,
    resetPomodoro,
    switchPomodoroMode,
    updatePomodoroSettings,
  };

  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}

export function useDesk() {
  const ctx = useContext(DeskContext);
  if (!ctx) throw new Error('useDesk phải được dùng bên trong DeskProvider');
  return ctx;
}
