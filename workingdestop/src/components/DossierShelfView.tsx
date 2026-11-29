import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Download,
  ExternalLink,
  FileText,
  FolderPlus,
  Link2,
  NotebookPen,
  Palette,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useDesk } from '../context/DeskContext';
import {
  DOSSIER_COLORS,
  DOSSIER_COLOR_LIST,
  DOSSIER_ICON_KEYS,
  DOSSIER_ICON_MAP,
} from '../lib/dossierPalette';
import type { DossierColorKey, DossierDocument, DossierIconKey } from '../types/desk';
import { ConfirmDialog } from './ConfirmDialog';

type DossierInnerTab = 'documents' | 'links' | 'notebook';

export function DossierShelfView() {
  const {
    dossiers,
    tasks,
    selectedDossierId,
    openDossier,
    createDossier,
    updateDossier,
    deleteDossier,
    addDossierDocument,
    updateDossierDocument,
    deleteDossierDocument,
    addDossierLink,
    deleteDossierLink,
    toggleTask,
  } = useDesk();

  const [searchQuery, setSearchQuery] = useState('');
  const [innerTab, setInnerTab] = useState<DossierInnerTab>('documents');
  const [showAppearancePicker, setShowAppearancePicker] = useState(false);

  // Create new standalone dossier
  const [showNewDossierForm, setShowNewDossierForm] = useState(false);
  const [newDossierName, setNewDossierName] = useState('');
  const [newDossierColor, setNewDossierColor] = useState<DossierColorKey>('amber');
  const [newDossierIcon, setNewDossierIcon] = useState<DossierIconKey>('folder');

  // Document creation & editing
  const [showNewDocForm, setShowNewDocForm] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docContent, setDocContent] = useState('');
  const [activeDocId, setActiveDocId] = useState<string | null>(null);

  // Link creation
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkDesc, setLinkDesc] = useState('');

  // Confirm delete dossier
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const activeDossier =
    dossiers.find((d) => d.id === selectedDossierId) || dossiers[0] || null;

  const [nameDraft, setNameDraft] = useState(activeDossier?.name || '');

  useEffect(() => {
    setNameDraft(activeDossier?.name || '');
    setActiveDocId(activeDossier?.documents[0]?.id || null);
    setShowAppearancePicker(false);
  }, [activeDossier?.id]);

  const filteredDossiers = dossiers.filter((d) =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const linkedTask = activeDossier?.linkedTaskId
    ? tasks.find((t) => t.id === activeDossier.linkedTaskId)
    : undefined;

  const handleCreateDossier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDossierName.trim()) return;
    const created = createDossier(newDossierName.trim(), newDossierColor, newDossierIcon);
    setNewDossierName('');
    setShowNewDossierForm(false);
    openDossier(created.id);
  };

  const handleRenameBlur = () => {
    if (!activeDossier) return;
    const trimmed = nameDraft.trim();
    if (trimmed && trimmed !== activeDossier.name) {
      updateDossier(activeDossier.id, { name: trimmed });
    } else {
      setNameDraft(activeDossier.name);
    }
  };

  const handleCreateDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDossier || !docTitle.trim()) return;
    addDossierDocument(activeDossier.id, {
      title: docTitle.trim(),
      docType: 'note',
      content: docContent,
    });
    setDocTitle('');
    setDocContent('');
    setShowNewDocForm(false);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDossier) return;
    const isTextLike =
      file.type.startsWith('text/') ||
      /\.(md|txt|json|csv|ts|tsx|js|html|css)$/i.test(file.name);

    let content = '';
    if (isTextLike && file.size <= 250_000) {
      content = await file.text();
    } else {
      content = `Tệp đính kèm: ${file.name}\nKích thước: ${(file.size / 1024).toFixed(1)} KB\nĐịnh dạng: ${file.type || 'Không xác định'}\n\n(Lưu thông tin tài liệu tham chiếu trong tập hồ sơ trên trình duyệt.)`;
    }

    addDossierDocument(activeDossier.id, {
      title: file.name,
      docType: 'file',
      content,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
    });
    e.target.value = '';
  };

  const handleDownloadDocument = (doc: DossierDocument) => {
    const blob = new Blob([doc.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName || `${doc.title}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDossier || !linkTitle.trim() || !linkUrl.trim()) return;
    addDossierLink(activeDossier.id, {
      title: linkTitle.trim(),
      url: linkUrl.trim(),
      description: linkDesc.trim() || undefined,
    });
    setLinkTitle('');
    setLinkUrl('');
    setLinkDesc('');
  };

  const insertNotebookSnippet = (snippet: string) => {
    if (!activeDossier) return;
    const current = activeDossier.notebookContent || '';
    const separator = current.endsWith('\n') || current.length === 0 ? '' : '\n';
    updateDossier(activeDossier.id, {
      notebookContent: `${current}${separator}${snippet}`,
    });
  };

  const selectedDoc =
    activeDossier?.documents.find((d) => d.id === activeDocId) ||
    activeDossier?.documents[0] ||
    null;

  return (
    <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
      {/* Left Dossier Shelf */}
      <aside className="flex flex-col rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F4ECE1]">
              Kệ Tập Hồ Sơ
            </h2>
            <p className="text-xs text-[#B5A596] font-mono-tabular">
              {dossiers.length} tập hồ sơ
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewDossierForm((v) => !v)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#E59A38] px-3 py-1.5 text-xs font-semibold text-[#18120F] transition-colors hover:bg-[#F2AC4E]"
          >
            <FolderPlus className="h-3.5 w-3.5" /> Tạo mới
          </button>
        </div>

        {showNewDossierForm && (
          <form
            onSubmit={handleCreateDossier}
            className="mt-3 space-y-2.5 border-b border-[#F4ECE1]/10 pb-3.5"
          >
            <input
              type="text"
              value={newDossierName}
              onChange={(e) => setNewDossierName(e.target.value)}
              placeholder="Tên tập hồ sơ bên ngoài..."
              className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] px-3 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {DOSSIER_COLOR_LIST.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setNewDossierColor(c.key)}
                  title={c.label}
                  className={`h-5 w-5 rounded-full ${
                    newDossierColor === c.key
                      ? 'ring-2 ring-[#F4ECE1] ring-offset-2 ring-offset-[#281F1A]'
                      : 'opacity-75'
                  }`}
                  style={{ backgroundColor: c.swatch }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {DOSSIER_ICON_KEYS.slice(0, 10).map((key) => {
                const IconComp = DOSSIER_ICON_MAP[key].Icon;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setNewDossierIcon(key)}
                    className={`flex h-7 w-7 items-center justify-center rounded border ${
                      newDossierIcon === key
                        ? 'border-[#E59A38] bg-[#E59A38]/20 text-[#E59A38]'
                        : 'border-[#F4ECE1]/10 text-[#B5A596]'
                    }`}
                  >
                    <IconComp className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewDossierForm(false)}
                className="rounded-lg border border-[#F4ECE1]/15 px-2.5 py-1 text-xs text-[#B5A596]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#E59A38] px-3 py-1 text-xs font-semibold text-[#18120F]"
              >
                Lưu tập hồ sơ
              </button>
            </div>
          </form>
        )}

        {/* Search box */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#B5A596]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tập hồ sơ..."
            className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#1C1512] py-2 pl-8 pr-3 text-xs text-[#F4ECE1] placeholder:text-[#B5A596]/60 focus:border-[#E59A38] focus:outline-none"
          />
        </div>

        {/* Colored Folder Cards on Shelf */}
        <div className="mt-3 space-y-2 overflow-y-auto pr-0.5 max-h-[620px]">
          {filteredDossiers.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#B5A596]">
              Không tìm thấy tập hồ sơ phù hợp.
            </p>
          ) : (
            filteredDossiers.map((dossier) => {
              const theme = DOSSIER_COLORS[dossier.color] || DOSSIER_COLORS.amber;
              const IconComp = DOSSIER_ICON_MAP[dossier.icon]?.Icon || FileText;
              const isSelected = activeDossier?.id === dossier.id;
              const task = dossier.linkedTaskId
                ? tasks.find((t) => t.id === dossier.linkedTaskId)
                : undefined;

              return (
                <button
                  key={dossier.id}
                  type="button"
                  onClick={() => openDossier(dossier.id)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-[#E59A38]/60 bg-[#312620]'
                      : 'border-[#F4ECE1]/10 bg-[#1F1814] hover:border-[#F4ECE1]/25'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Colored folder spine/icon marker */}
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: `${theme.swatch}26`,
                        color: theme.swatch,
                      }}
                    >
                      <IconComp className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#F4ECE1]">
                        {dossier.name}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#B5A596] font-mono-tabular">
                        <span>{dossier.documents.length} tài liệu</span>
                        <span aria-hidden="true">·</span>
                        <span>{dossier.links.length} link</span>
                        {task && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate text-[#E59A38]">
                              {task.completed ? 'Đã xong' : 'Đang mở'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Open Dossier Workspace */}
      <section className="rounded-xl border border-[#F4ECE1]/10 bg-[#281F1A] p-6">
        {!activeDossier ? (
          <div className="flex h-80 flex-col items-center justify-center text-center">
            <p className="font-display text-xl text-[#F4ECE1]">Chưa có tập hồ sơ nào được chọn</p>
            <p className="mt-2 max-w-md text-sm text-[#B5A596]">
              Hãy chọn một tập hồ sơ ở kệ bên trái hoặc tạo công việc mới để hệ thống tự mở tập hồ sơ lưu trữ cho bạn.
            </p>
          </div>
        ) : (
          <>
            {/* Folder Cover Header */}
            <div className="flex flex-col gap-4 border-b border-[#F4ECE1]/10 pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                {(() => {
                  const theme = DOSSIER_COLORS[activeDossier.color] || DOSSIER_COLORS.amber;
                  const IconComp = DOSSIER_ICON_MAP[activeDossier.icon]?.Icon || FileText;
                  return (
                    <button
                      type="button"
                      onClick={() => setShowAppearancePicker((v) => !v)}
                      title="Đổi màu và biểu tượng tập hồ sơ"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform hover:scale-105"
                      style={{
                        backgroundColor: `${theme.swatch}28`,
                        color: theme.swatch,
                        border: `1px solid ${theme.swatch}55`,
                      }}
                    >
                      <IconComp className="h-6 w-6" />
                    </button>
                  );
                })()}

                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onBlur={handleRenameBlur}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    }}
                    aria-label="Tên tập hồ sơ"
                    className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-display text-2xl font-semibold text-[#F4ECE1] transition-colors hover:border-[#F4ECE1]/15 focus:border-[#E59A38] focus:bg-[#1C1512] focus:outline-none"
                  />
                  <div className="mt-1 flex flex-wrap items-center gap-2 px-1.5 text-xs text-[#B5A596]">
                    <span>
                      Màu: {DOSSIER_COLORS[activeDossier.color]?.label || 'Hổ phách'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Biểu tượng: {DOSSIER_ICON_MAP[activeDossier.icon]?.label || 'Hồ sơ'}
                    </span>
                    {linkedTask && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => toggleTask(linkedTask.id)}
                          className="inline-flex items-center gap-1 font-medium text-[#E59A38] hover:underline"
                        >
                          <CheckSquare className="h-3.5 w-3.5" />
                          {linkedTask.completed ? 'Việc liên kết: Đã xong' : 'Việc liên kết: Đánh dấu xong'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAppearancePicker((v) => !v)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#F4ECE1]/15 px-3 py-2 text-xs font-medium text-[#F4ECE1] transition-colors hover:border-[#E59A38]/50 hover:text-[#E59A38]"
                >
                  <Palette className="h-3.5 w-3.5" /> Tùy chỉnh bìa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#F4ECE1]/15 px-3 py-2 text-xs font-medium text-[#B5A596] transition-colors hover:border-[#F87171]/40 hover:text-[#F87171]"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Xóa hồ sơ
                </button>
              </div>
            </div>

            {/* Color & Icon Customizer Drawer */}
            {showAppearancePicker && (
              <div className="mt-4 rounded-xl border border-[#F4ECE1]/10 bg-[#1C1512] p-4 space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#B5A596]">Chọn màu phân loại bên ngoài</p>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {DOSSIER_COLOR_LIST.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => updateDossier(activeDossier.id, { color: c.key })}
                        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                          activeDossier.color === c.key
                            ? 'border-[#F4ECE1]/50 bg-[#281F1A] text-[#F4ECE1]'
                            : 'border-[#F4ECE1]/10 text-[#B5A596] hover:text-[#F4ECE1]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: c.swatch }}
                        />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#B5A596]">Chọn biểu tượng nhận diện</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {DOSSIER_ICON_KEYS.map((key) => {
                      const { Icon, label } = DOSSIER_ICON_MAP[key];
                      const active = activeDossier.icon === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => updateDossier(activeDossier.id, { icon: key })}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                            active
                              ? 'border-[#E59A38] bg-[#E59A38]/20 text-[#E59A38]'
                              : 'border-[#F4ECE1]/10 text-[#B5A596] hover:text-[#F4ECE1]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" /> {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Inner 3-Section Tabs: Documents | Links | Notebook */}
            <div className="mt-5 flex flex-wrap items-center gap-1 rounded-lg bg-[#1C1512] p-1">
              <button
                type="button"
                onClick={() => setInnerTab('documents')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  innerTab === 'documents'
                    ? 'bg-[#E59A38] text-[#18120F]'
                    : 'text-[#B5A596] hover:text-[#F4ECE1]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" /> Tài liệu ({activeDossier.documents.length})
              </button>
              <button
                type="button"
                onClick={() => setInnerTab('links')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  innerTab === 'links'
                    ? 'bg-[#E59A38] text-[#18120F]'
                    : 'text-[#B5A596] hover:text-[#F4ECE1]'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" /> Đường link ({activeDossier.links.length})
              </button>
              <button
                type="button"
                onClick={() => setInnerTab('notebook')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  innerTab === 'notebook'
                    ? 'bg-[#E59A38] text-[#18120F]'
                    : 'text-[#B5A596] hover:text-[#F4ECE1]'
                }`}
              >
                <NotebookPen className="h-3.5 w-3.5" /> Notebook ghi chép
              </button>
            </div>

            {/* TAB 1: DOCUMENTS */}
            {innerTab === 'documents' && (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#B5A596]">
                    Soạn tài liệu trực tiếp hoặc nạp tệp từ máy tính vào tập hồ sơ này
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#F4ECE1]/15 px-3 py-1.5 text-xs font-medium text-[#F4ECE1] transition-colors hover:border-[#E59A38]/50 hover:text-[#E59A38]">
                      <Upload className="h-3.5 w-3.5" /> Nạp tệp từ máy
                      <input
                        type="file"
                        onChange={handleUploadFile}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNewDocForm((v) => !v)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#E59A38] px-3 py-1.5 text-xs font-semibold text-[#18120F] hover:bg-[#F2AC4E]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Viết tài liệu mới
                    </button>
                  </div>
                </div>

                {showNewDocForm && (
                  <form
                    onSubmit={handleCreateDocument}
                    className="space-y-3 rounded-xl border border-[#F4ECE1]/15 bg-[#1C1512] p-4"
                  >
                    <input
                      type="text"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder="Tiêu đề tài liệu..."
                      className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#281F1A] px-3 py-2 text-sm text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                    />
                    <textarea
                      rows={5}
                      value={docContent}
                      onChange={(e) => setDocContent(e.target.value)}
                      placeholder="Nội dung tài liệu, đề cương hoặc tóm tắt kiến thức..."
                      className="w-full rounded-lg border border-[#F4ECE1]/15 bg-[#281F1A] p-3 text-sm leading-relaxed text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowNewDocForm(false)}
                        className="rounded-lg border border-[#F4ECE1]/15 px-3 py-1.5 text-xs text-[#B5A596]"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        disabled={!docTitle.trim()}
                        className="rounded-lg bg-[#E59A38] px-3.5 py-1.5 text-xs font-semibold text-[#18120F] disabled:opacity-45"
                      >
                        Lưu tài liệu
                      </button>
                    </div>
                  </form>
                )}

                {activeDossier.documents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#F4ECE1]/15 p-8 text-center text-sm text-[#B5A596]">
                    Chưa có tài liệu nào trong tập hồ sơ này. Hãy viết tài liệu mới hoặc nạp tệp từ máy.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-[240px_1fr]">
                    <ul className="space-y-1.5">
                      {activeDossier.documents.map((doc) => {
                        const selected = selectedDoc?.id === doc.id;
                        return (
                          <li key={doc.id}>
                            <button
                              type="button"
                              onClick={() => setActiveDocId(doc.id)}
                              className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                                selected
                                  ? 'border-[#E59A38]/50 bg-[#1C1512] text-[#F4ECE1]'
                                  : 'border-[#F4ECE1]/10 bg-[#1F1814] text-[#B5A596] hover:text-[#F4ECE1]'
                              }`}
                            >
                              <p className="truncate text-xs font-semibold">{doc.title}</p>
                              <p className="mt-0.5 text-[11px] opacity-75">
                                {doc.docType === 'file' ? 'Tệp đính kèm' : 'Tài liệu soạn thảo'}
                              </p>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    {selectedDoc && (
                      <div className="rounded-xl border border-[#F4ECE1]/10 bg-[#1C1512] p-4">
                        <div className="flex items-start justify-between gap-3 border-b border-[#F4ECE1]/10 pb-3">
                          <div className="min-w-0">
                            <h3 className="truncate font-display text-base font-semibold text-[#F4ECE1]">
                              {selectedDoc.title}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-[#B5A596] font-mono-tabular">
                              Cập nhật: {new Date(selectedDoc.updatedAt).toLocaleString('vi-VN')}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(selectedDoc)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#F4ECE1]/15 px-2.5 py-1 text-xs text-[#F4ECE1] hover:border-[#E59A38]/50 hover:text-[#E59A38]"
                            >
                              <Download className="h-3.5 w-3.5" /> Tải về
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteDossierDocument(activeDossier.id, selectedDoc.id)}
                              className="rounded-lg p-1.5 text-[#B5A596] hover:text-[#F87171]"
                              title="Xóa tài liệu"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={9}
                          value={selectedDoc.content}
                          onChange={(e) =>
                            updateDossierDocument(activeDossier.id, selectedDoc.id, {
                              content: e.target.value,
                            })
                          }
                          className="mt-3 w-full resize-y bg-transparent text-sm leading-relaxed text-[#F4ECE1] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: LINKS */}
            {innerTab === 'links' && (
              <div className="mt-5 space-y-4">
                <form
                  onSubmit={handleAddLink}
                  className="grid gap-2.5 rounded-xl border border-[#F4ECE1]/10 bg-[#1C1512] p-4 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="Tên gợi nhớ của đường link..."
                    className="rounded-lg border border-[#F4ECE1]/15 bg-[#281F1A] px-3 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="rounded-lg border border-[#F4ECE1]/15 bg-[#281F1A] px-3 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={linkDesc}
                    onChange={(e) => setLinkDesc(e.target.value)}
                    placeholder="Ghi chú ngắn về đường link (không bắt buộc)"
                    className="sm:col-span-2 rounded-lg border border-[#F4ECE1]/15 bg-[#281F1A] px-3 py-2 text-xs text-[#F4ECE1] focus:border-[#E59A38] focus:outline-none"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={!linkTitle.trim() || !linkUrl.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E59A38] px-4 py-2 text-xs font-semibold text-[#18120F] hover:bg-[#F2AC4E] disabled:opacity-45"
                    >
                      <Plus className="h-3.5 w-3.5" /> Lưu đường link
                    </button>
                  </div>
                </form>

                {activeDossier.links.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#F4ECE1]/15 p-8 text-center text-sm text-[#B5A596]">
                    Chưa có đường link nào được lưu trong tập hồ sơ này.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F4ECE1]/10 rounded-xl border border-[#F4ECE1]/10 bg-[#1C1512]">
                    {activeDossier.links.map((link) => (
                      <li
                        key={link.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F4ECE1] hover:text-[#E59A38]"
                          >
                            <span className="truncate">{link.title}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#E59A38]" />
                          </a>
                          <p className="truncate text-xs text-[#B5A596]">{link.url}</p>
                          {link.description && (
                            <p className="mt-0.5 text-xs text-[#B5A596]/90">{link.description}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteDossierLink(activeDossier.id, link.id)}
                          className="shrink-0 rounded-lg p-1.5 text-[#B5A596] hover:text-[#F87171]"
                          aria-label={`Xóa link ${link.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* TAB 3: NOTEBOOK */}
            {innerTab === 'notebook' && (
              <div className="mt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F4ECE1]/10 bg-[#1C1512] px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => insertNotebookSnippet('## Tiêu đề mục\n')}
                      className="rounded px-2.5 py-1 text-xs font-medium text-[#B5A596] hover:bg-[#281F1A] hover:text-[#F4ECE1]"
                    >
                      + Tiêu đề
                    </button>
                    <button
                      type="button"
                      onClick={() => insertNotebookSnippet('- Ý chính: ')}
                      className="rounded px-2.5 py-1 text-xs font-medium text-[#B5A596] hover:bg-[#281F1A] hover:text-[#F4ECE1]"
                    >
                      + Gạch đầu dòng
                    </button>
                    <button
                      type="button"
                      onClick={() => insertNotebookSnippet('[ ] Việc cần làm: ')}
                      className="rounded px-2.5 py-1 text-xs font-medium text-[#B5A596] hover:bg-[#281F1A] hover:text-[#F4ECE1]"
                    >
                      + Checklist
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertNotebookSnippet(
                          `\n--- Ghi chú lúc ${new Date().toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })} ---\n`
                        )
                      }
                      className="rounded px-2.5 py-1 text-xs font-medium text-[#B5A596] hover:bg-[#281F1A] hover:text-[#F4ECE1]"
                    >
                      + Dấu thời gian
                    </button>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#B5A596]">
                    Tự động lưu ·{' '}
                    {activeDossier.notebookContent.trim()
                      ? activeDossier.notebookContent.trim().split(/\s+/).length
                      : 0}{' '}
                    từ
                  </span>
                </div>

                <textarea
                  rows={14}
                  value={activeDossier.notebookContent}
                  onChange={(e) =>
                    updateDossier(activeDossier.id, { notebookContent: e.target.value })
                  }
                  placeholder="Viết nhật ký học tập, tóm tắt bài giảng hoặc dàn ý công việc vào sổ tay của tập hồ sơ này..."
                  className="w-full rounded-xl border border-[#F4ECE1]/10 bg-[#1C1512] p-5 text-sm leading-relaxed text-[#F4ECE1] placeholder:text-[#B5A596]/50 focus:border-[#E59A38] focus:outline-none"
                />
              </div>
            )}
          </>
        )}
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Xóa tập hồ sơ này?"
        description={`Tập hồ sơ "${activeDossier?.name || ''}" cùng toàn bộ tài liệu, đường link và notebook bên trong sẽ bị xóa khỏi trình duyệt.`}
        confirmLabel="Xóa tập hồ sơ"
        destructive
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          if (activeDossier) deleteDossier(activeDossier.id);
          setConfirmDeleteOpen(false);
        }}
      />
    </div>
  );
}
