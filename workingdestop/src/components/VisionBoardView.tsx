import { useState } from 'react';
import { Check, Compass, Plus, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import {
  VISION_CRAFT_IMAGE,
  VISION_MORNING_IMAGE,
  VISION_STUDY_IMAGE,
  getTodayDateStr,
} from '../data/initialDeskData';

const PRESET_COVERS = [
  { label: 'Góc học tập buổi tối', url: VISION_STUDY_IMAGE },
  { label: 'Thư viện bình minh', url: VISION_MORNING_IMAGE },
  { label: 'Kệ hồ sơ ngăn nắp', url: VISION_CRAFT_IMAGE },
];

export function VisionBoardView() {
  const {
    visionCards,
    dailyIntention,
    setDailyIntention,
    addVisionCard,
    deleteVisionCard,
    toggleVisionDailyHabit,
  } = useDesk();

  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [affirmation, setAffirmation] = useState('');
  const [category, setCategory] = useState('Phát triển bản thân');
  const [targetDate, setTargetDate] = useState('2026-12-31');
  const [imageUrl, setImageUrl] = useState(VISION_STUDY_IMAGE);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const today = getTodayDateStr();
  const checkedTodayCount = visionCards.filter((c) =>
    c.dailyCompletedDates.includes(today)
  ).length;

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setImageUrl(canvas.toDataURL('image/jpeg', 0.8));
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !affirmation.trim()) return;
    addVisionCard({
      title: title.trim(),
      affirmation: affirmation.trim(),
      category: category.trim() || 'Mục tiêu cá nhân',
      targetDate,
      imageUrl,
    });
    setTitle('');
    setAffirmation('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Daily Intention & Motivation Hero */}
      <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl flex-1">
            <p className="text-xs font-medium text-[#E59A38]">
              Bảng tầm nhìn & Ý định mỗi ngày
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#F4ECE1] sm:text-3xl">
              Giữ mục tiêu lớn trong tầm mắt
            </h1>
            <label className="mt-4 block text-xs text-[#B5A596]">
              Ý định trọng tâm hôm nay ({today})
              <input
                type="text"
                value={dailyIntention}
                onChange={(e) => setDailyIntention(e.target.value)}
                placeholder="Hôm nay bạn muốn nuôi dưỡng điều gì nhất?"
                className="mt-1.5 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-4 py-2.5 text-sm text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-[#F4ECE1]/10 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <p className="text-xs text-[#B5A596]">Thực hành hôm nay</p>
              <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#F4ECE1]">
                {checkedTodayCount} / {visionCards.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#E59A38] px-4 py-2.5 text-sm font-semibold text-[#18120F] transition-colors hover:bg-[#F2AC4E]"
            >
              <Plus className="h-4 w-4" /> Thêm thẻ tầm nhìn
            </button>
          </div>
        </div>
      </section>

      {/* Vision Cards Pinboard */}
      {visionCards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#F4ECE1]/15 bg-[#281F1A] p-10 text-center">
          <Compass className="mx-auto h-8 w-8 text-[#E59A38]" />
          <p className="mt-3 font-display text-lg text-[#F4ECE1]">
            Bảng tầm nhìn đang trống
          </p>
          <p className="mt-1 text-sm text-[#B5A596]">
            Hãy ghim mục tiêu cá nhân và lời nhắc động lực đầu tiên của bạn.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#E59A38] px-4 py-2 text-xs font-semibold text-[#18120F]"
          >
            <Plus className="h-4 w-4" /> Tạo thẻ tầm nhìn
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visionCards.map((card) => {
            const doneToday = card.dailyCompletedDates.includes(today);
            const hasBrokenImage = brokenImages[card.id];

            return (
              <article
                key={card.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1C1512]">
                  {!hasBrokenImage && card.imageUrl ? (
                    <img
                      src={card.imageUrl}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [card.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#2E231C] to-[#1A1411] p-4 text-center">
                      <Sparkles className="h-7 w-7 text-[#E59A38]" />
                      <span className="mt-2 font-display text-sm text-[#F4ECE1]">
                        {card.title}
                      </span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#18120F]/90 to-transparent" />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#B5A596]">
                      <span>{card.category}</span>
                      <span className="font-mono-tabular">Mốc {card.targetDate}</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold text-[#F4ECE1]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm italic leading-relaxed text-[#D8CBB8]">
                      “{card.affirmation}”
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#F4ECE1]/10 pt-3.5">
                    <button
                      type="button"
                      onClick={() => toggleVisionDailyHabit(card.id)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        doneToday
                          ? 'bg-[#4ADE80]/20 text-[#4ADE80]'
                          : 'border border-[#F4ECE1]/15 text-[#F4ECE1] hover:border-[#E59A38]/50 hover:text-[#E59A38]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {doneToday ? 'Đã giữ nhịp hôm nay' : 'Điểm danh hôm nay'}
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-xs text-[#B5A596]">
                        {card.dailyCompletedDates.length} ngày
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteVisionCard(card.id)}
                        className="rounded-lg p-1.5 text-[#B5A596] hover:text-[#F87171]"
                        title="Xóa thẻ tầm nhìn"
                        aria-label={`Xóa ${card.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Vision Card Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateCard}
            className="w-full max-w-lg rounded-xl border border-[#F4ECE1]/15 bg-[#281F1A] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F4ECE1]">
                Thêm thẻ Vision Board
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-[#B5A596] hover:text-[#F4ECE1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tên mục tiêu hoặc hình mẫu hướng tới..."
                className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3.5 py-2.5 text-sm text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
              />
              <textarea
                rows={3}
                required
                value={affirmation}
                onChange={(e) => setAffirmation(e.target.value)}
                placeholder="Lời nhắc tạo động lực cho chính bạn mỗi ngày..."
                className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] p-3 text-sm text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-xs text-[#B5A596]">
                  Lĩnh vực
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                  />
                </label>
                <label className="text-xs text-[#B5A596]">
                  Mốc thời gian
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-2 text-xs text-[#F4ECE1] font-mono-tabular focus:border-[#E59A38] focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-[#B5A596]">
                  <span>Hình ảnh minh họa</span>
                  <label className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#E59A38] hover:underline">
                    <Upload className="h-3.5 w-3.5" /> Tải ảnh từ máy
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {PRESET_COVERS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className={`overflow-hidden rounded-lg border transition-all ${
                        imageUrl === preset.url
                          ? 'border-[#E59A38] ring-2 ring-[#E59A38]/40'
                          : 'border-[#F4ECE1]/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="h-16 w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-[#F4ECE1]/15 px-4 py-2 text-xs font-medium text-[#B5A596]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#E59A38] px-4 py-2 text-xs font-semibold text-[#18120F] hover:bg-[#F2AC4E]"
              >
                Ghim lên bảng
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
