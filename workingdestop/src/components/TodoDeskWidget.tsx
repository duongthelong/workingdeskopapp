import { useState } from 'react';
import {
  Check,
  FolderOpen,
  Plus,
  Trash2,
} from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { getTodayDateStr } from '../data/initialDeskData';
import {
  DOSSIER_COLORS,
  DOSSIER_COLOR_LIST,
  DOSSIER_ICON_KEYS,
  DOSSIER_ICON_MAP,
} from '../lib/dossierPalette';
import type { DossierColorKey, DossierIconKey, TaskPriority } from '../types/desk';

type FilterTab = 'all' | 'today' | 'goals' | 'done';

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: 'Ưu tiên cao',
  medium: 'Trung bình',
  low: 'Thư thả',
};

export function TodoDeskWidget() {
  const {
    tasks,
    dossiers,
    googleToken,
    createTaskWithDossier,
    toggleTask,
    deleteTask,
    openDossier,
  } = useDesk();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [title, setTitle] = useState('');
  const [isGoal, setIsGoal] = useState(false);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState(getTodayDateStr());
  const [dueTime, setDueTime] = useState('20:00');
  const [syncToGoogle, setSyncToGoogle] = useState(false);
  const [showDossierCustomizer, setShowDossierCustomizer] = useState(false);
  const [dossierColor, setDossierColor] = useState<DossierColorKey>('amber');
  const [dossierIcon, setDossierIcon] = useState<DossierIconKey>('target');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const today = getTodayDateStr();

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'today') return task.dueDate === today && !task.completed;
    if (filter === 'goals') return task.isGoal;
    if (filter === 'done') return task.completed;
    return true;
  });

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await createTaskWithDossier({
        title: title.trim(),
        isGoal,
        priority,
        dueDate: dueDate || today,
        dueTime: dueTime || undefined,
        dossierColor: showDossierCustomizer ? dossierColor : undefined,
        dossierIcon: showDossierCustomizer ? dossierIcon : undefined,
        syncToGoogle: Boolean(syncToGoogle && googleToken),
      });
      setTitle('');
      setIsGoal(false);
      setShowDossierCustomizer(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingCount = tasks.filter((t) => !t.completed).length;

  return (
    <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F4ECE1]">
            Danh sách việc cần làm & Mục tiêu
          </h2>
          <p className="mt-0.5 text-xs text-[#B5A596]">
            Mỗi mục tiêu hoặc công việc mới tự động sinh 1 tập hồ sơ lưu trữ riêng
          </p>
        </div>
        <span className="font-mono-tabular text-xs text-[#B5A596]">
          {pendingCount} việc còn lại
        </span>
      </div>

      {/* Filter Tabs */}
      <div className="mt-4 flex flex-wrap items-center gap-1 rounded-lg bg-[#1C1512] p-1">
        {(
          [
            { id: 'all', label: 'Tất cả' },
            { id: 'today', label: 'Hôm nay' },
            { id: 'goals', label: 'Mục tiêu' },
            { id: 'done', label: 'Đã xong' },
          ] as { id: FilterTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              filter === tab.id
                ? 'bg-[#E59A38] text-[#18120F]'
                : 'text-[#B5A596] hover:text-[#F4ECE1]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Add Task / Goal Form */}
      <form
        onSubmit={handleAddTask}
        className="mt-4 space-y-3 border-b border-[#F4ECE1]/10 pb-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nhập mục tiêu hoặc việc cần làm mới..."
            className="flex-1 rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3.5 py-2.5 text-sm text-[#F4ECE1] placeholder:text-[#B5A596]/60 focus:border-[#E59A38] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!title.trim() || isSubmitting}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#E59A38] px-4 py-2.5 text-sm font-semibold text-[#18120F] transition-colors hover:bg-[#F2AC4E] disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            {isSubmitting ? 'Đang tạo...' : 'Thêm & Tạo hồ sơ'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#B5A596]">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[#F4ECE1]">
            <input
              type="checkbox"
              checked={isGoal}
              onChange={(e) => setIsGoal(e.target.checked)}
              className="h-4 w-4 rounded border-[#F4ECE1]/30 bg-[#1C1512] accent-[#E59A38]"
            />
            Đánh dấu là mục tiêu lớn
          </label>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            aria-label="Độ ưu tiên"
            className="rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-1.5 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
          >
            <option value="high">Ưu tiên cao</option>
            <option value="medium">Trung bình</option>
            <option value="low">Thư thả</option>
          </select>

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Ngày hạn"
            className="rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-1.5 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
          />

          <input
            type="time"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
            aria-label="Giờ thực hiện"
            className="rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-1.5 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setShowDossierCustomizer((v) => !v)}
            className="whitespace-nowrap shrink-0 text-xs font-medium text-[#E59A38] hover:underline"
          >
            {showDossierCustomizer ? 'Ẩn tùy chỉnh hồ sơ' : 'Chọn màu & biểu tượng hồ sơ'}
          </button>

          {googleToken && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[#F4ECE1]">
              <input
                type="checkbox"
                checked={syncToGoogle}
                onChange={(e) => setSyncToGoogle(e.target.checked)}
                className="h-4 w-4 rounded border-[#F4ECE1]/30 bg-[#1C1512] accent-[#E59A38]"
              />
              Đẩy lên Google Calendar
            </label>
          )}
        </div>

        {showDossierCustomizer && (
          <div className="rounded-lg border border-[#F4ECE1]/10 bg-[#1C1512] p-3.5 space-y-3">
            <div>
              <p className="text-xs font-medium text-[#B5A596]">Màu phân loại tập hồ sơ tự động</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {DOSSIER_COLOR_LIST.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setDossierColor(c.key)}
                    title={c.label}
                    className={`h-6 w-6 rounded-full transition-transform ${
                      dossierColor === c.key
                        ? 'scale-110 ring-2 ring-[#F4ECE1] ring-offset-2 ring-offset-[#1C1512]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.swatch }}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-[#B5A596]">Biểu tượng đại diện</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DOSSIER_ICON_KEYS.map((iconKey) => {
                  const IconComp = DOSSIER_ICON_MAP[iconKey].Icon;
                  const active = dossierIcon === iconKey;
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      onClick={() => setDossierIcon(iconKey)}
                      title={DOSSIER_ICON_MAP[iconKey].label}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                        active
                          ? 'border-[#E59A38] bg-[#E59A38]/20 text-[#E59A38]'
                          : 'border-[#F4ECE1]/10 text-[#B5A596] hover:text-[#F4ECE1]'
                      }`}
                    >
                      <IconComp className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[#F4ECE1]/15 p-6 text-center text-xs text-[#B5A596]">
          Không có công việc nào trong mục này. Thêm việc mới ở trên để hệ thống tự tạo tập hồ sơ đi kèm.
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-[#F4ECE1]/10">
          {filteredTasks.map((task) => {
            const linkedDossier = dossiers.find((d) => d.id === task.linkedDossierId);
            const colorTheme = linkedDossier
              ? DOSSIER_COLORS[linkedDossier.color] || DOSSIER_COLORS.amber
              : DOSSIER_COLORS.amber;
            const DossierIcon = linkedDossier
              ? DOSSIER_ICON_MAP[linkedDossier.icon]?.Icon || FolderOpen
              : FolderOpen;

            return (
              <li
                key={task.id}
                className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={task.completed ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                      task.completed
                        ? 'border-[#4ADE80] bg-[#4ADE80] text-[#18120F]'
                        : 'border-[#F4ECE1]/30 bg-transparent hover:border-[#E59A38]'
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium leading-snug ${
                        task.completed ? 'line-through text-[#B5A596]' : 'text-[#F4ECE1]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#B5A596]">
                      <span>{task.isGoal ? 'Mục tiêu' : 'Công việc'}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          task.priority === 'high'
                            ? 'text-[#F2AC4E]'
                            : 'text-[#B5A596]'
                        }
                      >
                        {PRIORITY_LABEL[task.priority]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {task.dueDate}
                        {task.dueTime ? ` ${task.dueTime}` : ''}
                      </span>
                      {task.googleEventId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#87C9C5]">Đã đồng bộ Google</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-8 sm:pl-0 shrink-0">
                  {linkedDossier && (
                    <button
                      type="button"
                      onClick={() => openDossier(linkedDossier.id)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-1.5 text-xs font-medium text-[#F4ECE1] transition-colors hover:border-[#E59A38]/50 hover:text-[#E59A38]"
                      title={`Mở tập hồ sơ "${linkedDossier.name}"`}
                    >
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded"
                        style={{ backgroundColor: `${colorTheme.swatch}28`, color: colorTheme.swatch }}
                      >
                        <DossierIcon className="h-3 w-3" />
                      </span>
                      <span>Mở hồ sơ</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    className="rounded-lg p-1.5 text-[#B5A596] transition-colors hover:bg-[#F4ECE1]/10 hover:text-[#F87171]"
                    title="Xóa công việc"
                    aria-label={`Xóa ${task.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
