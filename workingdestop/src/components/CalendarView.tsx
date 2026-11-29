import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { getTodayDateStr } from '../data/initialDeskData';
import type { CalendarViewMode } from '../types/desk';
import { ConfirmDialog } from './ConfirmDialog';

interface UnifiedCalendarItem {
  id: string;
  source: 'google' | 'local' | 'task';
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  description?: string;
  location?: string;
  htmlLink?: string;
  linkedDossierId?: string;
  completed?: boolean;
  googleEventId?: string;
}

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getTimeFromIso(iso?: string): string {
  if (!iso) return '09:00';
  const dt = new Date(iso);
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

const WEEKDAY_NAMES_MON = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const WEEKDAY_NAMES_SUN = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

export function CalendarView() {
  const {
    tasks,
    localEvents,
    googleEvents,
    calendarSettings,
    updateCalendarSettings,
    addLocalEvent,
    updateLocalEvent,
    deleteLocalEvent,
    openDossier,
    googleToken,
    needsGoogleAuth,
    isLoggingIn,
    isSyncingCalendar,
    calendarSyncError,
    lastSyncedAt,
    handleGoogleSignIn,
    syncGoogleCalendar,
    createRemoteGoogleEvent,
    updateRemoteGoogleEvent,
    deleteRemoteGoogleEvent,
  } = useDesk();

  const [viewMode, setViewMode] = useState<CalendarViewMode>(calendarSettings.defaultView);
  const [cursorDate, setCursorDate] = useState<string>(getTodayDateStr());
  const [showCustomize, setShowCustomize] = useState(false);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(getTodayDateStr());
  const [formStart, setFormStart] = useState('09:00');
  const [formEnd, setFormEnd] = useState('10:00');
  const [formLocation, setFormLocation] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [saveToGoogle, setSaveToGoogle] = useState(false);
  const [isSavingEvent, setIsSavingEvent] = useState(false);

  // Inspect / Edit modal
  const [selectedItem, setSelectedItem] = useState<UnifiedCalendarItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Mandatory explicit confirmation dialog for mutating/deleting Google Calendar events
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    action: 'update-google' | 'delete-google' | null;
    title: string;
    description: string;
  }>({
    open: false,
    action: null,
    title: '',
    description: '',
  });
  const [isMutatingRemote, setIsMutatingRemote] = useState(false);

  const unifiedItems = useMemo<UnifiedCalendarItem[]>(() => {
    const list: UnifiedCalendarItem[] = [];

    for (const g of googleEvents) {
      const startIso = g.start.dateTime || (g.start.date ? `${g.start.date}T08:00:00` : undefined);
      const endIso = g.end.dateTime || (g.end.date ? `${g.end.date}T09:00:00` : undefined);
      const dateStr = g.start.date || (startIso ? toDateStr(new Date(startIso)) : getTodayDateStr());
      list.push({
        id: `g-${g.id}`,
        googleEventId: g.id,
        source: 'google',
        title: g.summary || '(Không tiêu đề)',
        date: dateStr,
        startTime: g.start.date ? '08:00' : getTimeFromIso(startIso),
        endTime: g.end.date ? '09:00' : getTimeFromIso(endIso),
        description: g.description,
        location: g.location,
        htmlLink: g.htmlLink,
      });
    }

    for (const ev of localEvents) {
      list.push({
        id: ev.id,
        source: 'local',
        title: ev.title,
        date: ev.date,
        startTime: ev.startTime,
        endTime: ev.endTime,
        description: ev.description,
        location: ev.location,
        linkedDossierId: ev.linkedDossierId,
      });
    }

    for (const t of tasks) {
      if (!calendarSettings.showCompletedTasks && t.completed) continue;
      const startTime = t.dueTime || '19:00';
      const [hh, mm] = startTime.split(':').map(Number);
      const endHour = String(Math.min(23, (hh || 19) + 1)).padStart(2, '0');
      list.push({
        id: `task-${t.id}`,
        source: 'task',
        title: t.isGoal ? `Mục tiêu: ${t.title}` : t.title,
        date: t.dueDate,
        startTime,
        endTime: `${endHour}:${String(mm || 0).padStart(2, '0')}`,
        linkedDossierId: t.linkedDossierId,
        completed: t.completed,
      });
    }

    return list.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [googleEvents, localEvents, tasks, calendarSettings.showCompletedTasks]);

  const cursorObj = parseDateLocal(cursorDate);
  const todayStr = getTodayDateStr();

  const navigateCursor = (dir: -1 | 1) => {
    const next = new Date(cursorObj);
    if (viewMode === 'month') {
      next.setMonth(next.getMonth() + dir);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + dir * 7);
    } else {
      next.setDate(next.getDate() + dir);
    }
    setCursorDate(toDateStr(next));
  };

  // Build Month Grid (42 cells)
  const monthDays = useMemo(() => {
    const year = cursorObj.getFullYear();
    const month = cursorObj.getMonth();
    const firstDay = new Date(year, month, 1);
    const dayOfWeek = firstDay.getDay(); // 0=Sun..6=Sat
    const offset =
      calendarSettings.weekStartsOn === 1 ? (dayOfWeek === 0 ? 6 : dayOfWeek - 1) : dayOfWeek;
    const startCell = new Date(year, month, 1 - offset);

    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(startCell);
      d.setDate(startCell.getDate() + idx);
      return {
        dateStr: toDateStr(d),
        dayNum: d.getDate(),
        inCurrentMonth: d.getMonth() === month,
      };
    });
  }, [cursorObj, calendarSettings.weekStartsOn]);

  // Build Week Days (7 days)
  const weekDays = useMemo(() => {
    const dayOfWeek = cursorObj.getDay();
    const offset =
      calendarSettings.weekStartsOn === 1 ? (dayOfWeek === 0 ? 6 : dayOfWeek - 1) : dayOfWeek;
    const start = new Date(cursorObj);
    start.setDate(cursorObj.getDate() - offset);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        dateStr: toDateStr(d),
        label: d.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }),
      };
    });
  }, [cursorObj, calendarSettings.weekStartsOn]);

  const hoursList = useMemo(() => {
    const startH = Math.max(0, Math.min(22, calendarSettings.workHoursStart));
    const endH = Math.max(startH + 1, Math.min(23, calendarSettings.workHoursEnd));
    return Array.from({ length: endH - startH + 1 }, (_, i) => startH + i);
  }, [calendarSettings.workHoursStart, calendarSettings.workHoursEnd]);

  const openCreateModalForDate = (dateStr: string, startHour?: number) => {
    setFormTitle('');
    setFormDate(dateStr);
    const sh = startHour !== undefined ? `${String(startHour).padStart(2, '0')}:00` : '09:00';
    const eh =
      startHour !== undefined
        ? `${String(Math.min(23, startHour + 1)).padStart(2, '0')}:00`
        : '10:00';
    setFormStart(sh);
    setFormEnd(eh);
    setFormLocation('');
    setFormDesc('');
    setSaveToGoogle(Boolean(googleToken));
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || isSavingEvent) return;
    setIsSavingEvent(true);
    try {
      if (saveToGoogle && googleToken) {
        await createRemoteGoogleEvent({
          summary: formTitle.trim(),
          date: formDate,
          startTime: formStart,
          endTime: formEnd,
          location: formLocation.trim(),
          description: formDesc.trim(),
        });
      } else {
        addLocalEvent({
          title: formTitle.trim(),
          date: formDate,
          startTime: formStart,
          endTime: formEnd,
          location: formLocation.trim() || undefined,
          description: formDesc.trim() || undefined,
        });
      }
      setShowCreateModal(false);
    } finally {
      setIsSavingEvent(false);
    }
  };

  const openItemInspector = (item: UnifiedCalendarItem) => {
    setSelectedItem(item);
    setEditTitle(item.title);
    setEditDate(item.date);
    setEditStart(item.startTime);
    setEditEnd(item.endTime);
    setEditLocation(item.location || '');
    setEditDesc(item.description || '');
  };

  const handleSaveSelected = () => {
    if (!selectedItem || !editTitle.trim()) return;
    if (selectedItem.source === 'local') {
      updateLocalEvent(selectedItem.id, {
        title: editTitle.trim(),
        date: editDate,
        startTime: editStart,
        endTime: editEnd,
        location: editLocation.trim() || undefined,
        description: editDesc.trim() || undefined,
      });
      setSelectedItem(null);
      return;
    }

    if (selectedItem.source === 'google' && selectedItem.googleEventId) {
      setConfirmState({
        open: true,
        action: 'update-google',
        title: 'Cập nhật sự kiện trên Google Calendar?',
        description: `Bạn chuẩn bị thay đổi thông tin sự kiện "${selectedItem.title}" thành "${editTitle.trim()}" vào ngày ${editDate} (${editStart} - ${editEnd}) trực tiếp trên tài khoản Google Calendar của bạn.`,
      });
    }
  };

  const handleDeleteSelected = () => {
    if (!selectedItem) return;
    if (selectedItem.source === 'local') {
      deleteLocalEvent(selectedItem.id);
      setSelectedItem(null);
      return;
    }

    if (selectedItem.source === 'google' && selectedItem.googleEventId) {
      setConfirmState({
        open: true,
        action: 'delete-google',
        title: 'Xóa sự kiện khỏi Google Calendar?',
        description: `Sự kiện "${selectedItem.title}" ngày ${selectedItem.date} sẽ bị xóa khỏi Google Calendar của bạn. Thao tác này không thể hoàn tác.`,
      });
    }
  };

  const executeConfirmedGoogleAction = async () => {
    if (!selectedItem?.googleEventId || !confirmState.action) return;
    setIsMutatingRemote(true);
    try {
      if (confirmState.action === 'update-google') {
        await updateRemoteGoogleEvent(selectedItem.googleEventId, {
          summary: editTitle.trim(),
          date: editDate,
          startTime: editStart,
          endTime: editEnd,
          location: editLocation.trim(),
          description: editDesc.trim(),
        });
      } else if (confirmState.action === 'delete-google') {
        await deleteRemoteGoogleEvent(selectedItem.googleEventId);
      }
      setConfirmState({ open: false, action: null, title: '', description: '' });
      setSelectedItem(null);
    } finally {
      setIsMutatingRemote(false);
    }
  };

  const weekdayHeaders =
    calendarSettings.weekStartsOn === 1 ? WEEKDAY_NAMES_MON : WEEKDAY_NAMES_SUN;

  const headerTitle =
    viewMode === 'month'
      ? cursorObj.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })
      : viewMode === 'week'
        ? `Tuần từ ${weekDays[0]?.label} đến ${weekDays[6]?.label}`
        : cursorObj.toLocaleDateString('vi-VN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });

  return (
    <div className="space-y-5">
      {/* Top Calendar Toolbar */}
      <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold capitalize text-[#F4ECE1]">
              {headerTitle}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#B5A596]">
              <span>Lịch cá nhân & việc cần làm</span>
              <span aria-hidden="true">·</span>
              {needsGoogleAuth ? (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isLoggingIn}
                  className="font-medium text-[#E59A38] hover:underline"
                >
                  {isLoggingIn
                    ? 'Đang mở đăng nhập Google...'
                    : 'Kết nối Google Calendar để đồng bộ 2 chiều'}
                </button>
              ) : (
                <span className="text-[#87C9C5]">
                  Đã đồng bộ Google Calendar
                  {lastSyncedAt
                    ? ` lúc ${new Date(lastSyncedAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : ''}
                </span>
              )}
            </div>
            {calendarSyncError && (
              <p className="mt-1.5 text-xs text-[#F87171]">{calendarSyncError}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Prev / Today / Next */}
            <div className="flex items-center rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512]">
              <button
                type="button"
                onClick={() => navigateCursor(-1)}
                className="p-2 text-[#B5A596] hover:text-[#F4ECE1]"
                aria-label="Khoảng trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(todayStr)}
                className="border-x border-[#F4ECE1]/10 px-3 py-1.5 text-xs font-medium text-[#F4ECE1] hover:text-[#E59A38] whitespace-nowrap shrink-0"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => navigateCursor(1)}
                className="p-2 text-[#B5A596] hover:text-[#F4ECE1]"
                aria-label="Khoảng sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Month / Week / Day View Switcher */}
            <div className="flex items-center rounded-lg bg-[#1C1512] p-1">
              {(
                [
                  { id: 'month', label: 'Tháng' },
                  { id: 'week', label: 'Tuần' },
                  { id: 'day', label: 'Ngày' },
                ] as { id: CalendarViewMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setViewMode(m.id);
                    updateCalendarSettings({ defaultView: m.id });
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    viewMode === m.id
                      ? 'bg-[#E59A38] text-[#18120F]'
                      : 'text-[#B5A596] hover:text-[#F4ECE1]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowCustomize((v) => !v)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#F4ECE1]/15 px-3 py-2 text-xs font-medium text-[#F4ECE1] hover:border-[#E59A38]/50 hover:text-[#E59A38]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Tùy chỉnh lịch
            </button>

            {!needsGoogleAuth && (
              <button
                type="button"
                onClick={() => void syncGoogleCalendar()}
                disabled={isSyncingCalendar}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#F4ECE1]/15 px-3 py-2 text-xs font-medium text-[#F4ECE1] hover:border-[#87C9C5]/50 hover:text-[#87C9C5] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncingCalendar ? 'animate-spin' : ''}`} />
                Đồng bộ
              </button>
            )}

            <button
              type="button"
              onClick={() => openCreateModalForDate(cursorDate)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#E59A38] px-3.5 py-2 text-xs font-semibold text-[#18120F] hover:bg-[#F2AC4E]"
            >
              <Plus className="h-3.5 w-3.5" /> Tạo sự kiện
            </button>
          </div>
        </div>

        {/* Customization Panel */}
        {showCustomize && (
          <div className="mt-4 grid gap-4 border-t border-[#F4ECE1]/10 pt-4 sm:grid-cols-4">
            <label className="text-xs text-[#B5A596]">
              Ngày đầu tuần
              <select
                value={calendarSettings.weekStartsOn}
                onChange={(e) =>
                  updateCalendarSettings({ weekStartsOn: Number(e.target.value) as 0 | 1 })
                }
                className="mt-1.5 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
              >
                <option value={1}>Thứ Hai</option>
                <option value={0}>Chủ Nhật</option>
              </select>
            </label>

            <label className="text-xs text-[#B5A596]">
              Giờ bắt đầu hiển thị
              <select
                value={calendarSettings.workHoursStart}
                onChange={(e) =>
                  updateCalendarSettings({ workHoursStart: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
              >
                {Array.from({ length: 16 }, (_, i) => i).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-[#B5A596]">
              Giờ kết thúc hiển thị
              <select
                value={calendarSettings.workHoursEnd}
                onChange={(e) =>
                  updateCalendarSettings({ workHoursEnd: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
              >
                {Array.from({ length: 12 }, (_, i) => i + 12).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 self-end pb-2 text-xs text-[#F4ECE1] cursor-pointer">
              <input
                type="checkbox"
                checked={calendarSettings.showCompletedTasks}
                onChange={(e) =>
                  updateCalendarSettings({ showCompletedTasks: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#E59A38]"
              />
              Hiển thị việc đã hoàn thành
            </label>
          </div>
        )}
      </section>

      {/* MONTH VIEW */}
      {viewMode === 'month' && (
        <section className="overflow-hidden rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A]">
          <div className="grid grid-cols-7 border-b border-[#F4ECE1]/10 bg-[#1F1814]">
            {weekdayHeaders.map((day) => (
              <div
                key={day}
                className="px-2 py-2.5 text-center text-xs font-semibold text-[#B5A596]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#F4ECE1]/10">
            {monthDays.map((cell) => {
              const dayItems = unifiedItems.filter((it) => it.date === cell.dateStr);
              const isToday = cell.dateStr === todayStr;

              return (
                <div
                  key={cell.dateStr}
                  className={`min-h-[112px] p-2 transition-colors ${
                    cell.inCurrentMonth ? 'bg-[#281F1A]' : 'bg-[#1D1613]/60 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setCursorDate(cell.dateStr);
                        setViewMode('day');
                      }}
                      className={`font-mono-tabular flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold transition-colors ${
                        isToday
                          ? 'bg-[#E59A38] text-[#18120F]'
                          : 'text-[#F4ECE1] hover:bg-[#F4ECE1]/10'
                      }`}
                    >
                      {cell.dayNum}
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateModalForDate(cell.dateStr)}
                      title="Thêm sự kiện vào ngày này"
                      className="rounded p-0.5 text-[#B5A596] opacity-60 hover:bg-[#F4ECE1]/10 hover:text-[#E59A38] hover:opacity-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-1.5 space-y-1">
                    {dayItems.slice(0, 3).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openItemInspector(item)}
                        className={`block w-full truncate rounded px-1.5 py-1 text-left text-[11px] font-medium transition-colors ${
                          item.source === 'google'
                            ? 'bg-[#4D9490]/25 text-[#9EE0DC] hover:bg-[#4D9490]/40'
                            : item.source === 'task'
                              ? 'bg-[#E59A38]/20 text-[#F6BC6A] hover:bg-[#E59A38]/35'
                              : 'bg-[#D46A4C]/25 text-[#F09B82] hover:bg-[#D46A4C]/40'
                        } ${item.completed ? 'line-through opacity-60' : ''}`}
                      >
                        <span className="font-mono-tabular mr-1 opacity-80">{item.startTime}</span>
                        {item.title}
                      </button>
                    ))}
                    {dayItems.length > 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCursorDate(cell.dateStr);
                          setViewMode('day');
                        }}
                        className="px-1 text-[11px] font-medium text-[#B5A596] hover:text-[#E59A38]"
                      >
                        +{dayItems.length - 3} mục khác
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* WEEK VIEW */}
      {viewMode === 'week' && (
        <section className="overflow-x-auto rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A]">
          <div className="min-w-[820px]">
            <div className="grid grid-cols-[72px_repeat(7,1fr)] border-b border-[#F4ECE1]/10 bg-[#1F1814]">
              <div className="p-2.5 text-center text-[11px] text-[#B5A596]">Giờ</div>
              {weekDays.map((wd) => {
                const isToday = wd.dateStr === todayStr;
                return (
                  <button
                    key={wd.dateStr}
                    type="button"
                    onClick={() => {
                      setCursorDate(wd.dateStr);
                      setViewMode('day');
                    }}
                    className={`border-l border-[#F4ECE1]/10 p-2.5 text-center text-xs font-semibold transition-colors ${
                      isToday ? 'text-[#E59A38]' : 'text-[#F4ECE1] hover:text-[#E59A38]'
                    }`}
                  >
                    {wd.label}
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-[#F4ECE1]/10">
              {hoursList.map((hour) => {
                const hourPrefix = `${String(hour).padStart(2, '0')}:`;
                return (
                  <div key={hour} className="grid grid-cols-[72px_repeat(7,1fr)] min-h-[54px]">
                    <div className="font-mono-tabular flex items-start justify-center pt-2 text-[11px] text-[#B5A596]">
                      {hourPrefix}00
                    </div>
                    {weekDays.map((wd) => {
                      const slotItems = unifiedItems.filter(
                        (it) => it.date === wd.dateStr && it.startTime.startsWith(hourPrefix)
                      );
                      return (
                        <div
                          key={`${wd.dateStr}-${hour}`}
                          onClick={() => {
                            if (slotItems.length === 0) openCreateModalForDate(wd.dateStr, hour);
                          }}
                          className="cursor-pointer border-l border-[#F4ECE1]/10 p-1 transition-colors hover:bg-[#F4ECE1]/[0.03]"
                        >
                          <div className="space-y-1">
                            {slotItems.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openItemInspector(item);
                                }}
                                className={`block w-full truncate rounded px-1.5 py-1 text-left text-[11px] font-medium ${
                                  item.source === 'google'
                                    ? 'bg-[#4D9490]/30 text-[#9EE0DC]'
                                    : item.source === 'task'
                                      ? 'bg-[#E59A38]/25 text-[#F6BC6A]'
                                      : 'bg-[#D46A4C]/30 text-[#F09B82]'
                                }`}
                              >
                                {item.title}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* DAY VIEW */}
      {viewMode === 'day' && (
        <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#F4ECE1]/10 bg-[#1F1814] px-5 py-3">
            <span className="text-xs font-medium text-[#B5A596]">
              Bấm vào bất kỳ khung giờ trống nào để tạo lịch nhanh
            </span>
            <span className="font-mono-tabular text-xs text-[#E59A38]">
              {unifiedItems.filter((it) => it.date === cursorDate).length} mục trong ngày
            </span>
          </div>

          <div className="divide-y divide-[#F4ECE1]/10">
            {hoursList.map((hour) => {
              const hourPrefix = `${String(hour).padStart(2, '0')}:`;
              const slotItems = unifiedItems.filter(
                (it) => it.date === cursorDate && it.startTime.startsWith(hourPrefix)
              );
              return (
                <div
                  key={hour}
                  onClick={() => {
                    if (slotItems.length === 0) openCreateModalForDate(cursorDate, hour);
                  }}
                  className="grid cursor-pointer grid-cols-[84px_1fr] min-h-[60px] transition-colors hover:bg-[#F4ECE1]/[0.03]"
                >
                  <div className="font-mono-tabular border-r border-[#F4ECE1]/10 px-3 py-3 text-right text-xs text-[#B5A596]">
                    {hourPrefix}00
                  </div>
                  <div className="flex flex-col gap-2 p-2.5">
                    {slotItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openItemInspector(item);
                        }}
                        className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2 text-left transition-colors ${
                          item.source === 'google'
                            ? 'border-[#4D9490]/40 bg-[#4D9490]/15 text-[#9EE0DC]'
                            : item.source === 'task'
                              ? 'border-[#E59A38]/40 bg-[#E59A38]/15 text-[#F6BC6A]'
                              : 'border-[#D46A4C]/40 bg-[#D46A4C]/15 text-[#F09B82]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#F4ECE1]">
                            {item.title}
                          </p>
                          <p className="text-xs opacity-85 font-mono-tabular">
                            {item.startTime} – {item.endTime}
                            {item.location ? ` · ${item.location}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs">
                          {item.source === 'google'
                            ? 'Google Calendar'
                            : item.source === 'task'
                              ? 'Công việc'
                              : 'Lịch bàn'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* CREATE EVENT MODAL */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-lg rounded-xl border border-[#F4ECE1]/15 bg-[#281F1A] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F4ECE1]">
                Tạo sự kiện mới
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-[#B5A596] hover:text-[#F4ECE1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Tên sự kiện hoặc buổi học..."
                className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3.5 py-2.5 text-sm text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
              />

              <div className="grid grid-cols-3 gap-2.5">
                <label className="text-xs text-[#B5A596]">
                  Ngày
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
                  />
                </label>
                <label className="text-xs text-[#B5A596]">
                  Bắt đầu
                  <input
                    type="time"
                    required
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
                  />
                </label>
                <label className="text-xs text-[#B5A596]">
                  Kết thúc
                  <input
                    type="time"
                    required
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
                  />
                </label>
              </div>

              <input
                type="text"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                placeholder="Địa điểm hoặc link họp (không bắt buộc)"
                className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3.5 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
              />

              <textarea
                rows={3}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Ghi chú chi tiết..."
                className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] p-3 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
              />

              {googleToken && (
                <label className="flex items-center gap-2 text-xs text-[#F4ECE1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveToGoogle}
                    onChange={(e) => setSaveToGoogle(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#E59A38]"
                  />
                  Lưu trực tiếp lên Google Calendar của tôi
                </label>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-[#F4ECE1]/15 px-4 py-2 text-xs font-medium text-[#B5A596] hover:text-[#F4ECE1]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSavingEvent}
                className="rounded-lg bg-[#E59A38] px-4 py-2 text-xs font-semibold text-[#18120F] hover:bg-[#F2AC4E] disabled:opacity-50"
              >
                {isSavingEvent ? 'Đang lưu...' : 'Lưu sự kiện'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INSPECT / EDIT EVENT MODAL */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#F4ECE1]/15 bg-[#281F1A] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#E59A38]">
                  {selectedItem.source === 'google'
                    ? 'Sự kiện Google Calendar'
                    : selectedItem.source === 'task'
                      ? 'Việc cần làm trên bàn'
                      : 'Sự kiện lịch cá nhân'}
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#F4ECE1]">
                  {selectedItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-1 text-[#B5A596] hover:text-[#F4ECE1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedItem.source === 'task' ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-[#B5A596] font-mono-tabular">
                  Thời gian: {selectedItem.date} · {selectedItem.startTime} – {selectedItem.endTime}
                </p>
                <div className="flex justify-end gap-2">
                  {selectedItem.linkedDossierId && (
                    <button
                      type="button"
                      onClick={() => {
                        openDossier(selectedItem.linkedDossierId!);
                        setSelectedItem(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E59A38] px-4 py-2 text-xs font-semibold text-[#18120F] hover:bg-[#F2AC4E]"
                    >
                      <FolderOpen className="h-3.5 w-3.5" /> Mở tập hồ sơ liên kết
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3.5 py-2 text-sm text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2.5">
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
                  />
                  <input
                    type="time"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    className="rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
                  />
                  <input
                    type="time"
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    className="rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  placeholder="Địa điểm..."
                  className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3.5 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="Mô tả..."
                  className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] p-3 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                />

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#F87171]/30 px-3 py-2 text-xs font-medium text-[#F87171] hover:bg-[#F87171]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Xóa sự kiện
                  </button>

                  <div className="flex items-center gap-2">
                    {selectedItem.htmlLink && (
                      <a
                        href={selectedItem.htmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#F4ECE1]/15 px-3 py-2 text-xs text-[#F4ECE1] hover:text-[#E59A38]"
                      >
                        Mở Google <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveSelected}
                      className="rounded-lg bg-[#E59A38] px-4 py-2 text-xs font-semibold text-[#18120F] hover:bg-[#F2AC4E]"
                    >
                      Lưu thay đổi
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MANDATORY CONFIRMATION DIALOG FOR GOOGLE CALENDAR MUTATIONS */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={
          confirmState.action === 'delete-google' ? 'Xóa khỏi Google Calendar' : 'Cập nhật Google Calendar'
        }
        destructive={confirmState.action === 'delete-google'}
        isLoading={isMutatingRemote}
        onCancel={() =>
          setConfirmState({ open: false, action: null, title: '', description: '' })
        }
        onConfirm={() => void executeConfirmedGoogleAction()}
      />
    </div>
  );
}
