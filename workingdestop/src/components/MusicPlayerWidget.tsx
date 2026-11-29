import { useState } from 'react';
import { Disc3, ExternalLink, Music2, Plus, Trash2 } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { parseMusicUrl } from '../lib/musicParser';

export function MusicPlayerWidget() {
  const { musicTracks, activeTrackId, setActiveTrackId, addMusicTrack, removeMusicTrack } =
    useDesk();

  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const activeTrack = musicTracks.find((t) => t.id === activeTrackId) || musicTracks[0] || null;

  const handleAddTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseMusicUrl(urlInput);
    if (!parsed.valid) {
      setError(parsed.error);
      return;
    }

    addMusicTrack({
      title: titleInput.trim() || parsed.suggestedTitle,
      platform: parsed.platform,
      originalUrl: urlInput.trim(),
      embedUrl: parsed.embedUrl,
    });
    setUrlInput('');
    setTitleInput('');
    setError(null);
    setShowAddForm(false);
  };

  return (
    <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Disc3 className="h-4 w-4 shrink-0 text-[#E59A38]" />
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="font-display text-base font-semibold text-[#F4ECE1] truncate">
              Nhạc thư giãn
            </h2>
            <span className="hidden sm:inline text-[11px] text-[#B5A596] whitespace-nowrap">
              · YT / Spotify
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((v) => !v);
            setError(null);
          }}
          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-[#F4ECE1]/15 px-2.5 py-1 text-[11px] font-medium text-[#F4ECE1] transition-colors hover:border-[#E59A38]/50 hover:text-[#E59A38]"
        >
          <Plus className="h-3 w-3" /> Dán link
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddTrack}
          className="mt-2.5 space-y-2 border-t border-[#F4ECE1]/10 pt-2.5"
        >
          <input
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Dán link YouTube hoặc Spotify..."
            className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-1.5 text-xs text-[#F4ECE1] placeholder:text-[#B5A596]/60 focus:border-[#E59A38] focus:outline-none"
          />
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="Tên gợi nhớ (không bắt buộc)"
            className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-2.5 py-1.5 text-xs text-[#F4ECE1] placeholder:text-[#B5A596]/60 focus:border-[#E59A38] focus:outline-none"
          />
          {error && <p className="text-[11px] text-[#F87171]">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-md border border-[#F4ECE1]/15 px-2.5 py-1 text-[11px] text-[#B5A596] hover:text-[#F4ECE1]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#E59A38] px-3 py-1 text-[11px] font-semibold text-[#18120F] hover:bg-[#F2AC4E]"
            >
              Thêm & Phát
            </button>
          </div>
        </form>
      )}

      {/* Embedded Player */}
      {activeTrack ? (
        <div className="mt-2.5">
          <div className="overflow-hidden rounded-lg border border-[#F4ECE1]/10 bg-[#18120F]">
            {activeTrack.platform === 'youtube' ? (
              <iframe
                key={activeTrack.id}
                src={activeTrack.embedUrl}
                title={activeTrack.title}
                className="h-28 w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <iframe
                key={activeTrack.id}
                src={activeTrack.embedUrl}
                title={activeTrack.title}
                className="h-[80px] w-full"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            )}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#B5A596]">
            <span className="truncate font-medium text-[#F4ECE1]">{activeTrack.title}</span>
            <a
              href={activeTrack.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[#E59A38] hover:underline"
            >
              Mở gốc <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      ) : (
        <div className="mt-2.5 rounded-lg border border-dashed border-[#F4ECE1]/15 p-3.5 text-center">
          <Music2 className="mx-auto h-5 w-5 text-[#B5A596]" />
          <p className="mt-1.5 text-[11px] text-[#B5A596]">
            Dán link YouTube hoặc Spotify để phát nhạc thư giãn.
          </p>
        </div>
      )}

      {/* Saved playlist queue */}
      {musicTracks.length > 0 && (
        <div className="mt-2.5 border-t border-[#F4ECE1]/10 pt-2">
          <ul className="max-h-24 space-y-1 overflow-y-auto pr-1">
            {musicTracks.map((track) => {
              const isActive = activeTrack?.id === track.id;
              return (
                <li
                  key={track.id}
                  className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[11px] transition-colors ${
                    isActive
                      ? 'bg-[#E59A38]/15 text-[#F4ECE1]'
                      : 'text-[#B5A596] hover:bg-[#F4ECE1]/5 hover:text-[#F4ECE1]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTrackId(track.id)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                  >
                    <span className="shrink-0 text-[10px] text-[#E59A38]">
                      {track.platform === 'youtube' ? 'YT' : 'SP'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{track.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMusicTrack(track.id)}
                    className="shrink-0 rounded p-0.5 text-[#B5A596] transition-colors hover:bg-[#F4ECE1]/10 hover:text-[#F87171]"
                    title="Xóa khỏi danh sách"
                    aria-label={`Xóa ${track.title}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
