import {
  BookOpen,
  Briefcase,
  Camera,
  Code2,
  Compass,
  Feather,
  FileText,
  Folder,
  Globe,
  GraduationCap,
  Layers,
  Lightbulb,
  Music,
  Palette,
  Star,
  Target,
  type LucideIcon,
} from 'lucide-react';
import type { DossierColorKey, DossierIconKey, NoteColorKey } from '../types/desk';

export interface DossierColorTheme {
  key: DossierColorKey;
  label: string;
  swatch: string;
  tabBg: string;
  badgeText: string;
  border: string;
  subtleBg: string;
}

export const DOSSIER_COLORS: Record<DossierColorKey, DossierColorTheme> = {
  amber: {
    key: 'amber',
    label: 'Hổ phách',
    swatch: '#E59A38',
    tabBg: 'bg-[#E59A38]/20',
    badgeText: 'text-[#F6BC6A]',
    border: 'border-[#E59A38]/40',
    subtleBg: 'bg-[#E59A38]/10',
  },
  terracotta: {
    key: 'terracotta',
    label: 'Đất nung',
    swatch: '#D46A4C',
    tabBg: 'bg-[#D46A4C]/20',
    badgeText: 'text-[#F09B82]',
    border: 'border-[#D46A4C]/40',
    subtleBg: 'bg-[#D46A4C]/10',
  },
  sage: {
    key: 'sage',
    label: 'Xanh xô thơm',
    swatch: '#6F9E7B',
    tabBg: 'bg-[#6F9E7B]/20',
    badgeText: 'text-[#9AD1A7]',
    border: 'border-[#6F9E7B]/40',
    subtleBg: 'bg-[#6F9E7B]/10',
  },
  slate: {
    key: 'slate',
    label: 'Xanh đá phiến',
    swatch: '#6E8BA3',
    tabBg: 'bg-[#6E8BA3]/20',
    badgeText: 'text-[#A2BED4]',
    border: 'border-[#6E8BA3]/40',
    subtleBg: 'bg-[#6E8BA3]/10',
  },
  plum: {
    key: 'plum',
    label: 'Mận trầm',
    swatch: '#A6728E',
    tabBg: 'bg-[#A6728E]/20',
    badgeText: 'text-[#D6A6C0]',
    border: 'border-[#A6728E]/40',
    subtleBg: 'bg-[#A6728E]/10',
  },
  ochre: {
    key: 'ochre',
    label: 'Vàng đất',
    swatch: '#C9A24D',
    tabBg: 'bg-[#C9A24D]/20',
    badgeText: 'text-[#E7C983]',
    border: 'border-[#C9A24D]/40',
    subtleBg: 'bg-[#C9A24D]/10',
  },
  espresso: {
    key: 'espresso',
    label: 'Nâu cà phê',
    swatch: '#A98467',
    tabBg: 'bg-[#A98467]/20',
    badgeText: 'text-[#D2B299]',
    border: 'border-[#A98467]/40',
    subtleBg: 'bg-[#A98467]/10',
  },
  teal: {
    key: 'teal',
    label: 'Xanh cổ vịt',
    swatch: '#4D9490',
    tabBg: 'bg-[#4D9490]/20',
    badgeText: 'text-[#87C9C5]',
    border: 'border-[#4D9490]/40',
    subtleBg: 'bg-[#4D9490]/10',
  },
};

export const DOSSIER_ICON_MAP: Record<
  DossierIconKey,
  { label: string; Icon: LucideIcon }
> = {
  folder: { label: 'Hồ sơ', Icon: Folder },
  book: { label: 'Sách vở', Icon: BookOpen },
  briefcase: { label: 'Công việc', Icon: Briefcase },
  code: { label: 'Lập trình', Icon: Code2 },
  graduation: { label: 'Học tập', Icon: GraduationCap },
  compass: { label: 'Định hướng', Icon: Compass },
  palette: { label: 'Sáng tạo', Icon: Palette },
  target: { label: 'Mục tiêu', Icon: Target },
  lightbulb: { label: 'Ý tưởng', Icon: Lightbulb },
  music: { label: 'Âm nhạc', Icon: Music },
  fileText: { label: 'Tài liệu', Icon: FileText },
  layers: { label: 'Dự án', Icon: Layers },
  globe: { label: 'Nghiên cứu', Icon: Globe },
  star: { label: 'Ưu tiên', Icon: Star },
  feather: { label: 'Viết lách', Icon: Feather },
  camera: { label: 'Hình ảnh', Icon: Camera },
};

export const DOSSIER_COLOR_LIST = Object.values(DOSSIER_COLORS);
export const DOSSIER_ICON_KEYS = Object.keys(DOSSIER_ICON_MAP) as DossierIconKey[];

export const NOTE_COLORS: Record<
  NoteColorKey,
  { label: string; bg: string; border: string; swatch: string }
> = {
  cream: {
    label: 'Giấy kem',
    bg: 'bg-[#342922]',
    border: 'border-[#F4ECE1]/15',
    swatch: '#E8DCCB',
  },
  amber: {
    label: 'Vàng đèn bàn',
    bg: 'bg-[#3A2B18]',
    border: 'border-[#E59A38]/30',
    swatch: '#E59A38',
  },
  sage: {
    label: 'Xanh xô thơm',
    bg: 'bg-[#213026]',
    border: 'border-[#6F9E7B]/30',
    swatch: '#6F9E7B',
  },
  terracotta: {
    label: 'Đất nung ấm',
    bg: 'bg-[#38231E]',
    border: 'border-[#D46A4C]/30',
    swatch: '#D46A4C',
  },
};

export function pickSmartDossierStyle(title: string, isGoal: boolean, index: number): {
  color: DossierColorKey;
  icon: DossierIconKey;
} {
  const lower = title.toLowerCase();
  const colorKeys = Object.keys(DOSSIER_COLORS) as DossierColorKey[];
  const color = colorKeys[index % colorKeys.length];

  if (isGoal) return { color: 'amber', icon: 'target' };
  if (/học|ôn|bài|sách|khóa|tiếng|ielts|toeic|đọc/.test(lower)) {
    return { color, icon: 'graduation' };
  }
  if (/code|lập trình|web|app|api|bug|dev|phần mềm/.test(lower)) {
    return { color, icon: 'code' };
  }
  if (/thiết kế|vẽ|ảnh|ui|ux|video|sáng tạo/.test(lower)) {
    return { color, icon: 'palette' };
  }
  if (/viết|bài luận|báo cáo|blog|nội dung|kịch bản/.test(lower)) {
    return { color, icon: 'feather' };
  }
  if (/họp|kế hoạch|dự án|khách hàng|công ty|làm/.test(lower)) {
    return { color, icon: 'briefcase' };
  }
  return { color, icon: 'folder' };
}
