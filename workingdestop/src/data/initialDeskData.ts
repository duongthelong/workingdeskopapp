import type {
  CalendarSettings,
  Dossier,
  LocalCalendarEvent,
  MusicTrack,
  PomodoroSettings,
  QuickNote,
  TaskItem,
  VisionCard,
} from '../types/desk';

export const DESK_TEXTURE_IMAGE = '/src/assets/images/desk_walnut_texture_1795764573004.jpg';
export const VISION_STUDY_IMAGE = '/src/assets/images/vision_study_focus_1795764573552.jpg';
export const VISION_MORNING_IMAGE = '/src/assets/images/vision_morning_clarity_1795764574694.jpg';
export const VISION_CRAFT_IMAGE = '/src/assets/images/vision_creative_craft_1795764574580.jpg';

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateStr(daysOffset: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysOffset);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const today = getTodayDateStr();
const tomorrow = getOffsetDateStr(1);
const plus3Days = getOffsetDateStr(3);
const nowIso = new Date().toISOString();

export const INITIAL_DOSSIERS: Dossier[] = [
  {
    id: 'dossier-ielts',
    name: 'Chinh phục IELTS 7.5',
    color: 'amber',
    icon: 'graduation',
    linkedTaskId: 'task-1',
    documents: [
      {
        id: 'doc-1',
        title: 'Lộ trình luyện Reading & Listening 4 tuần',
        docType: 'note',
        content:
          'Tuần 1-2: Luyện Cambridge 16-18 mỗi ngày 1 đề Listening.\nTuần 3-4: Tập trung Passage 3 dạng True/False/Not Given và tổng hợp từ vựng học thuật.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    links: [
      {
        id: 'link-1',
        title: 'Cambridge Dictionary — Academic Collocations',
        url: 'https://dictionary.cambridge.org/',
        description: 'Tra cứu cụm từ học thuật cho Writing Task 2',
        createdAt: nowIso,
      },
    ],
    notebookContent:
      '## Ghi chú ôn tập buổi tối\n\n- Ưu tiên 2 phiên Pomodoro (50 phút) cho bài đọc dài.\n- Ghi lại 10 cụm từ mới vào sổ tay trước khi kết thúc ngày.\n- Luyện nói chủ đề Environment & Technology vào cuối tuần.',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'dossier-ui',
    name: 'Hoàn thiện hồ sơ dự án Thiết kế Web',
    color: 'terracotta',
    icon: 'palette',
    linkedTaskId: 'task-2',
    documents: [
      {
        id: 'doc-2',
        title: 'Danh sách kiểm tra bàn giao giao diện',
        docType: 'note',
        content:
          '1. Kiểm tra độ tương phản chữ và nền trên màn hình tối.\n2. Rà soát nhịp khoảng cách giữa các khối thông tin.\n3. Xuất bộ hướng dẫn phông chữ và màu sắc.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    links: [
      {
        id: 'link-2',
        title: 'Tài liệu hướng dẫn hệ thống màu sắc',
        url: 'https://tailwindcss.com/docs/colors',
        description: 'Tham khảo thang độ tương phản và biến màu',
        createdAt: nowIso,
      },
    ],
    notebookContent:
      '## Ý tưởng bố cục\n\nGiữ mặt bàn làm việc thoáng mắt, các tập hồ sơ xếp gọn bên trái để chuyển nhanh giữa tài liệu và sổ ghi chép.',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'dossier-reading',
    name: 'Đọc sách Tư duy sâu mỗi tối',
    color: 'sage',
    icon: 'book',
    linkedTaskId: 'task-3',
    documents: [],
    links: [],
    notebookContent:
      '## Trích dẫn tâm đắc\n\n"Làm việc sâu là khả năng tập trung không bị xao nhãng vào một nhiệm vụ đòi hỏi trí tuệ cao."',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

export const INITIAL_TASKS: TaskItem[] = [
  {
    id: 'task-1',
    title: 'Chinh phục IELTS 7.5',
    isGoal: true,
    completed: false,
    priority: 'high',
    dueDate: today,
    dueTime: '20:00',
    linkedDossierId: 'dossier-ielts',
    createdAt: nowIso,
  },
  {
    id: 'task-2',
    title: 'Hoàn thiện hồ sơ dự án Thiết kế Web',
    isGoal: false,
    completed: false,
    priority: 'medium',
    dueDate: tomorrow,
    dueTime: '14:30',
    linkedDossierId: 'dossier-ui',
    createdAt: nowIso,
  },
  {
    id: 'task-3',
    title: 'Đọc sách Tư duy sâu mỗi tối',
    isGoal: true,
    completed: false,
    priority: 'low',
    dueDate: plus3Days,
    dueTime: '21:30',
    linkedDossierId: 'dossier-reading',
    createdAt: nowIso,
  },
];

export const INITIAL_NOTES: QuickNote[] = [
  {
    id: 'note-1',
    content: 'Uống một tách trà ấm trước khi bấm giờ Pomodoro 25 phút cho phiên học buổi tối.',
    color: 'amber',
    pinned: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'note-2',
    content: 'Nhớ kiểm tra lịch họp nhóm sáng thứ Sáu trên Google Calendar để chuẩn bị tài liệu trước.',
    color: 'cream',
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'note-3',
    content: 'Ý tưởng mới: Phân loại toàn bộ tài liệu môn học theo màu xanh xô thơm để dễ nhận diện.',
    color: 'sage',
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

export const INITIAL_LOCAL_EVENTS: LocalCalendarEvent[] = [
  {
    id: 'evt-1',
    title: 'Phiên tập trung sâu — Ôn tập buổi tối',
    description: 'Chạy 2 chu kỳ Pomodoro 25/5 và tổng hợp ghi chú vào tập hồ sơ.',
    date: today,
    startTime: '20:00',
    endTime: '21:30',
    linkedDossierId: 'dossier-ielts',
  },
  {
    id: 'evt-2',
    title: 'Rà soát tiến độ mục tiêu tuần',
    description: 'Kiểm tra danh sách việc cần làm và cập nhật bảng tầm nhìn.',
    date: tomorrow,
    startTime: '09:30',
    endTime: '10:30',
    linkedDossierId: 'dossier-ui',
  },
];

export const INITIAL_MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'track-1',
    title: 'Lofi Hip Hop Radio — Nhạc học tập & thư giãn',
    platform: 'youtube',
    originalUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    embedUrl: 'https://www.youtube.com/embed/jfKfPfyJRdk',
    addedAt: nowIso,
  },
  {
    id: 'track-2',
    title: 'Tiếng mưa đêm & Piano nhẹ nhàng',
    platform: 'youtube',
    originalUrl: 'https://www.youtube.com/watch?v=lTRiuFIWV54',
    embedUrl: 'https://www.youtube.com/embed/lTRiuFIWV54',
    addedAt: nowIso,
  },
];

export const INITIAL_VISION_CARDS: VisionCard[] = [
  {
    id: 'vision-1',
    title: 'Kỷ luật học tập mỗi tối',
    affirmation: 'Mỗi 25 phút tập trung hôm nay là một viên gạch vững chắc cho tương lai của mình.',
    category: 'Học tập & Tri thức',
    targetDate: '2026-12-31',
    imageUrl: VISION_STUDY_IMAGE,
    dailyCompletedDates: [],
    createdAt: nowIso,
  },
  {
    id: 'vision-2',
    title: 'Tâm trí tĩnh lặng & Sáng suốt',
    affirmation: 'Bắt đầu ngày mới chậm rãi, giữ sự tỉnh thức và hoàn thành từng việc một cách trọn vẹn.',
    category: 'Cân bằng cuộc sống',
    targetDate: '2026-12-31',
    imageUrl: VISION_MORNING_IMAGE,
    dailyCompletedDates: [],
    createdAt: nowIso,
  },
  {
    id: 'vision-3',
    title: 'Xây dựng hệ thống tri thức ngăn nắp',
    affirmation: 'Mọi ý tưởng, tài liệu và dự án đều có ngôi nhà riêng, sẵn sàng bất cứ khi nào cần.',
    category: 'Sự nghiệp & Sáng tạo',
    targetDate: '2026-12-31',
    imageUrl: VISION_CRAFT_IMAGE,
    dailyCompletedDates: [],
    createdAt: nowIso,
  },
];

export const DEFAULT_CALENDAR_SETTINGS: CalendarSettings = {
  weekStartsOn: 1,
  workHoursStart: 7,
  workHoursEnd: 23,
  defaultView: 'month',
  showCompletedTasks: true,
};

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
};
