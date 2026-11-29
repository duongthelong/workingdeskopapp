import { useState } from 'react';
import { ArrowRightCircle, Check, Pencil, Pin, Plus, Trash2, X } from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import { NOTE_COLORS } from '../lib/dossierPalette';
import type { NoteColorKey } from '../types/desk';

const COLOR_KEYS: NoteColorKey[] = ['amber', 'cream', 'sage', 'terracotta'];

export function QuickNotesWidget() {
  const { notes, addQuickNote, updateQuickNote, deleteQuickNote, togglePinNote, convertNoteToTask } =
    useDesk();

  const [draft, setDraft] = useState('');
  const [draftColor, setDraftColor] = useState<NoteColorKey>('amber');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const sortedNotes = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addQuickNote(draft, draftColor);
    setDraft('');
  };

  const startEdit = (id: string, content: string) => {
    setEditingId(id);
    setEditingText(content);
  };

  const saveEdit = (id: string) => {
    if (editingText.trim()) {
      updateQuickNote(id, { content: editingText.trim() });
    }
    setEditingId(null);
  };

  return (
    <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F4ECE1]">
            Ghi chú nhanh
          </h2>
          <p className="mt-0.5 text-xs text-[#B5A596]">
            Ghi nhanh ý tưởng hoặc chuyển thẳng thành công việc
          </p>
        </div>
        <span className="font-mono-tabular text-xs text-[#B5A596]">{notes.length} thẻ</span>
      </div>

      {/* Add Quick Note Form */}
      <form onSubmit={handleCreate} className="mt-4 space-y-2.5">
        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Viết nhanh điều cần nhớ..."
          className="w-full resize-none rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-2.5 text-sm text-[#F4ECE1] placeholder:text-[#B5A596]/60 focus:border-[#E59A38] focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Chọn màu giấy nhớ">
            {COLOR_KEYS.map((key) => {
              const c = NOTE_COLORS[key];
              const selected = draftColor === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDraftColor(key)}
                  title={c.label}
                  aria-label={c.label}
                  className={`h-5 w-5 rounded-full transition-transform ${
                    selected ? 'scale-110 ring-2 ring-[#F4ECE1] ring-offset-2 ring-offset-[#281F1A]' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.swatch }}
                />
              );
            })}
          </div>
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#E59A38] px-3.5 py-1.5 text-xs font-semibold text-[#18120F] transition-colors hover:bg-[#F2AC4E] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" /> Ghim ghi chú
          </button>
        </div>
      </form>

      {/* Notes Grid */}
      {sortedNotes.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[#F4ECE1]/15 p-5 text-center text-xs text-[#B5A596]">
          Bàn làm việc đang sạch sẽ. Hãy ghim một ghi chú nhanh ở phía trên khi có ý tưởng mới.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3">
          {sortedNotes.map((note) => {
            const theme = NOTE_COLORS[note.color] || NOTE_COLORS.cream;
            const isEditing = editingId === note.id;

            return (
              <article
                key={note.id}
                className={`flex flex-col justify-between rounded-lg border p-3.5 transition-colors ${theme.bg} ${theme.border}`}
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full resize-none rounded border border-[#F4ECE1]/20 bg-[#18120F]/70 p-2 text-xs leading-relaxed text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded p-1 text-[#B5A596] hover:bg-black/20 hover:text-[#F4ECE1]"
                        aria-label="Hủy sửa"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(note.id)}
                        className="rounded bg-[#E59A38] p-1 text-[#18120F] hover:bg-[#F2AC4E]"
                        aria-label="Lưu ghi chú"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#F4ECE1]">
                    {note.content}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F4ECE1]/10 pt-2.5 text-[11px] text-[#B5A596]">
                  <button
                    type="button"
                    onClick={() => convertNoteToTask(note.id)}
                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 font-medium text-[#E59A38] transition-colors hover:text-[#F2AC4E]"
                    title="Chuyển ghi chú này thành công việc và tự động tạo tập hồ sơ"
                  >
                    <ArrowRightCircle className="h-3.5 w-3.5" /> Chuyển thành việc
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePinNote(note.id)}
                      title={note.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                      className={`rounded p-1 transition-colors hover:bg-black/20 ${
                        note.pinned ? 'text-[#E59A38]' : 'text-[#B5A596] hover:text-[#F4ECE1]'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(note.id, note.content)}
                      title="Chỉnh sửa"
                      className="rounded p-1 text-[#B5A596] transition-colors hover:bg-black/20 hover:text-[#F4ECE1]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuickNote(note.id)}
                      title="Xóa ghi chú"
                      className="rounded p-1 text-[#B5A596] transition-colors hover:bg-black/20 hover:text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
