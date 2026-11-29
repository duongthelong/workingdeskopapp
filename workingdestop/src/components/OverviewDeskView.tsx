import { ArrowUpRight, CalendarDays, Compass, FolderOpen } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { DESK_TEXTURE_IMAGE, getTodayDateStr } from '../data/initialDeskData';
import { DOSSIER_COLORS, DOSSIER_ICON_MAP } from '../lib/dossierPalette';
import { MusicPlayerWidget } from './MusicPlayerWidget';
import { QuickNotesWidget } from './QuickNotesWidget';
import { TodoDeskWidget } from './TodoDeskWidget';

export function OverviewDeskView() {
  const {
    dossiers,
    tasks,
    localEvents,
    googleEvents,
    visionCards,
    dailyIntention,
    openDossier,
    setActiveTab,
  } = useDesk();

  const today = getTodayDateStr();
  const todayFormatted = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const todayScheduleCount =
    localEvents.filter((e) => e.date === today).length +
    googleEvents.filter((g) => (g.start.date || g.start.dateTime || '').startsWith(today)).length +
    tasks.filter((t) => t.dueDate === today && !t.completed).length;

  const spotlightVision = visionCards[0];

  return (
    <div className="space-y-6">
      {/* Warm Evening Study Desk Header Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage: `url(${DESK_TEXTURE_IMAGE})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#18120F]/95 via-[#18120F]/80 to-[#18120F]/60" />

        <div className="relative flex flex-col gap-5 p-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium capitalize text-[#E59A38]">{todayFormatted}</p>
            <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#F4ECE1] sm:text-3xl">
              Góc bàn làm việc buổi tối
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#D8CBB8]">
              Ý định hôm nay: “{dailyIntention}”
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#B5A596]">
            <div>
              <span>Hồ sơ đang mở</span>
              <p className="mt-0.5 font-mono-tabular text-lg font-semibold text-[#F4ECE1]">
                {dossiers.length}
              </p>
            </div>
            <div className="h-8 w-px bg-[#F4ECE1]/10" aria-hidden="true" />
            <div>
              <span>Lịch trình hôm nay</span>
              <p className="mt-0.5 font-mono-tabular text-lg font-semibold text-[#F4ECE1]">
                {todayScheduleCount} mục
              </p>
            </div>
            <div className="h-8 w-px bg-[#F4ECE1]/10" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512]/80 px-3.5 py-2 text-xs font-medium text-[#F4ECE1] transition-colors hover:border-[#E59A38]/60 hover:text-[#E59A38]"
            >
              <CalendarDays className="h-3.5 w-3.5" /> Xem toàn bộ lịch
            </button>
          </div>
        </div>
      </section>

      {/* Main Desk Surface Grid */}
      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        {/* Left Primary Work Area: To-Do + Dossier Strip */}
        <div className="space-y-6">
          <TodoDeskWidget />

          {/* Quick Shelf Preview of Colored Dossiers */}
          <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F4ECE1]">
                  Tập hồ sơ gần đây
                </h2>
                <p className="mt-0.5 text-xs text-[#B5A596]">
                  Mở nhanh tài liệu, đường link và notebook theo từng công việc
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('dossiers')}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#E59A38] hover:underline"
              >
                Mở kệ hồ sơ <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {dossiers.length === 0 ? (
              <p className="mt-4 text-xs text-[#B5A596]">Chưa có tập hồ sơ nào.</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {dossiers.slice(0, 6).map((dossier) => {
                  const theme = DOSSIER_COLORS[dossier.color] || DOSSIER_COLORS.amber;
                  const IconComp = DOSSIER_ICON_MAP[dossier.icon]?.Icon || FolderOpen;
                  return (
                    <button
                      key={dossier.id}
                      type="button"
                      onClick={() => openDossier(dossier.id)}
                      className="flex items-start gap-2.5 rounded-lg border border-[#F4ECE1]/10 bg-[#1C1512] p-3 text-left transition-colors hover:border-[#E59A38]/50"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${theme.swatch}26`,
                          color: theme.swatch,
                        }}
                      >
                        <IconComp className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#F4ECE1]">
                          {dossier.name}
                        </p>
                        <p className="mt-0.5 font-mono-tabular text-[11px] text-[#B5A596]">
                          {dossier.documents.length} tài liệu · {dossier.links.length} link
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Desk Companions: Quick Notes, Music Player, Vision Spotlight */}
        <div className="space-y-6">
          <QuickNotesWidget />
          <MusicPlayerWidget />

          {spotlightVision && (
            <section className="overflow-hidden rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A]">
              <div className="relative h-36 w-full overflow-hidden bg-[#1C1512]">
                <img
                  src={spotlightVision.imageUrl}
                  alt={spotlightVision.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#281F1A] via-[#281F1A]/35 to-transparent" />
              </div>
              <div className="p-5 pt-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#B5A596]">
                  <span className="inline-flex items-center gap-1 text-[#E59A38]">
                    <Compass className="h-3.5 w-3.5" /> Động lực mỗi ngày
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('vision')}
                    className="font-medium text-[#F4ECE1] hover:text-[#E59A38]"
                  >
                    Xem Vision Board
                  </button>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F4ECE1]">
                  {spotlightVision.title}
                </h3>
                <p className="mt-1 text-xs italic leading-relaxed text-[#D8CBB8]">
                  “{spotlightVision.affirmation}”
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
