import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  FileText,
  FolderClosed,
  FolderPlus,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../../components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  clearNotesMutationError,
  createNotesFolder,
  editNotesFolder,
  fetchNotesFolders,
  removeNotesFile,
  removeNotesFolder,
  replaceNotesFile,
  selectNotesFolder,
  selectNotesFolderFiles,
  uploadNotesFiles,
} from "../../reducers/notesReducer";
import type {
  NotesFile,
  NotesFolder,
  NotesFolderPayload,
} from "../../handlers/handler";
import type { AppDispatch, RootState } from "../../store/store";

type FolderDraft = {
  folderName: string;
  hasFolder: boolean;
  subfolderName: string;
};

const emptyFolderDraft: FolderDraft = {
  folderName: "",
  hasFolder: false,
  subfolderName: "",
};

const MAX_PDF_SIZE = 10 * 1024 * 1024;
const MAX_PDF_COUNT = 10;

function formatDate(date?: string) {
  if (!date) return "—";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
}

function getPdfName(pdfLink: string) {
  try {
    const path = new URL(pdfLink).pathname;
    return decodeURIComponent(path.split("/").pop() || "PDF document");
  } catch {
    return "PDF document";
  }
}

function validatePdfs(files: File[]) {
  if (files.length === 0) return "Choose at least one PDF to upload.";
  if (files.length > MAX_PDF_COUNT) {
    return `Upload no more than ${MAX_PDF_COUNT} PDFs at a time.`;
  }
  for (const file of files) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return `${file.name} is not a PDF file.`;
    }
    if (file.size === 0) return `${file.name} is empty.`;
    if (file.size > MAX_PDF_SIZE) {
      return `${file.name} is larger than 10 MB.`;
    }
  }
  return null;
}

export default function NotesManagement() {
  const dispatch = useDispatch<AppDispatch>();
  const {
    folders,
    files,
    selectedFolderId,
    foldersLoading,
    filesLoading,
    savingFolder,
    deletingFolderId,
    uploadingFiles,
    mutatingFileId,
    foldersError,
    filesError,
    mutationError,
  } = useSelector((state: RootState) => state.notes);

  const [folderSearch, setFolderSearch] = useState("");
  const [folderEditorOpen, setFolderEditorOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<NotesFolder | null>(null);
  const [folderDraft, setFolderDraft] = useState<FolderDraft>(emptyFolderDraft);
  const [folderFormError, setFolderFormError] = useState("");
  const [selectedPdfs, setSelectedPdfs] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [notice, setNotice] = useState("");
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetRef = useRef<NotesFile | null>(null);

  useEffect(() => {
    void dispatch(fetchNotesFolders());
  }, [dispatch]);

  useEffect(() => {
    if (!selectedFolderId && folders.length > 0) {
      dispatch(selectNotesFolder(folders[0]._id));
    }
  }, [dispatch, folders, selectedFolderId]);

  useEffect(() => {
    if (selectedFolderId) void dispatch(selectNotesFolderFiles(selectedFolderId));
  }, [dispatch, selectedFolderId]);

  const selectedFolder =
    folders.find((folder) => folder._id === selectedFolderId) ?? null;
  const filteredFolders = useMemo(() => {
    const query = folderSearch.trim().toLocaleLowerCase();
    if (!query) return folders;
    return folders.filter((folder) =>
      [folder.folderName, folder.subfolderName]
        .filter(Boolean)
        .some((value) => value?.toLocaleLowerCase().includes(query)),
    );
  }, [folderSearch, folders]);

  function clearUploadSelection() {
    setSelectedPdfs([]);
    setUploadError("");
    if (uploadInputRef.current) uploadInputRef.current.value = "";
  }

  function selectFolder(folderId: string) {
    clearUploadSelection();
    setNotice("");
    dispatch(selectNotesFolder(folderId));
  }

  function openCreateFolder() {
    dispatch(clearNotesMutationError());
    setEditingFolder(null);
    setFolderDraft({ ...emptyFolderDraft });
    setFolderFormError("");
    setFolderEditorOpen(true);
  }

  function openEditFolder(folder: NotesFolder) {
    dispatch(clearNotesMutationError());
    setEditingFolder(folder);
    setFolderDraft({
      folderName: folder.folderName,
      hasFolder: folder.hasFolder,
      subfolderName: folder.subfolderName ?? "",
    });
    setFolderFormError("");
    setFolderEditorOpen(true);
  }

  function closeFolderEditor(open: boolean) {
    if (!open && savingFolder) return;
    setFolderEditorOpen(open);
    if (!open) setFolderFormError("");
  }

  async function saveFolder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const folderName = folderDraft.folderName.trim();
    if (!folderName) {
      setFolderFormError("Enter a folder name.");
      return;
    }

    const payload: NotesFolderPayload = {
      folderName,
      hasFolder: folderDraft.hasFolder,
      ...(folderDraft.subfolderName.trim()
        ? { subfolderName: folderDraft.subfolderName.trim() }
        : {}),
    };
    setFolderFormError("");
    setNotice("");

    if (editingFolder) {
      const result = await dispatch(
        editNotesFolder({ id: editingFolder._id, payload }),
      );
      if (editNotesFolder.fulfilled.match(result)) {
        setFolderEditorOpen(false);
        setNotice("Folder updated.");
      }
      return;
    }

    const result = await dispatch(createNotesFolder(payload));
    if (createNotesFolder.fulfilled.match(result)) {
      setFolderEditorOpen(false);
      selectFolder(result.payload._id);
      setNotice("Folder created. Select it to add PDFs.");
    }
  }

  async function deleteFolder(folder: NotesFolder) {
    if (!window.confirm(`Delete "${folder.folderName}"? Folders with PDFs cannot be deleted.`)) {
      return;
    }
    setNotice("");
    const result = await dispatch(removeNotesFolder(folder._id));
    if (removeNotesFolder.fulfilled.match(result)) setNotice("Folder deleted.");
    if (
      removeNotesFolder.fulfilled.match(result) &&
      selectedFolderId === folder._id
    ) {
      clearUploadSelection();
    }
  }

  function onPdfsSelected(fileList: FileList | null) {
    const selected = fileList ? Array.from(fileList) : [];
    setSelectedPdfs(selected);
    setUploadError(validatePdfs(selected) ?? "");
    dispatch(clearNotesMutationError());
  }

  async function submitPdfs(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFolder) {
      setUploadError("Create or select a folder before uploading PDFs.");
      return;
    }
    const validationError = validatePdfs(selectedPdfs);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError("");
    setNotice("");
    const result = await dispatch(
      uploadNotesFiles({ folderId: selectedFolder._id, files: selectedPdfs }),
    );
    if (uploadNotesFiles.fulfilled.match(result)) {
      setSelectedPdfs([]);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
      setNotice(
        `${result.payload.length} PDF${result.payload.length === 1 ? "" : "s"} uploaded to ${selectedFolder.folderName}.`,
      );
    }
  }

  function requestFileReplacement(file: NotesFile) {
    replaceTargetRef.current = file;
    if (replaceInputRef.current) {
      replaceInputRef.current.value = "";
      replaceInputRef.current.click();
    }
  }

  async function onReplacementSelected(file: File | undefined) {
    const target = replaceTargetRef.current;
    replaceTargetRef.current = null;
    if (!file || !target || !selectedFolderId) return;
    const validationError = validatePdfs([file]);
    if (validationError) {
      dispatch(clearNotesMutationError());
      setUploadError(validationError);
      return;
    }

    setUploadError("");
    setNotice("");
    const result = await dispatch(
      replaceNotesFile({
        folderId: selectedFolderId,
        id: target._id,
        file,
      }),
    );
    if (replaceNotesFile.fulfilled.match(result)) setNotice("PDF replaced.");
  }

  async function deleteFile(file: NotesFile) {
    if (!selectedFolderId) return;
    const fileName = getPdfName(file.pdfLink);
    if (!window.confirm(`Delete "${fileName}" from this folder?`)) return;
    setNotice("");
    const result = await dispatch(
      removeNotesFile({ folderId: selectedFolderId, id: file._id }),
    );
    if (removeNotesFile.fulfilled.match(result)) setNotice("PDF deleted.");
  }

  const pdfCount = files.length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl border bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300">
            <BookOpenCheck className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Notes library</h1>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              Create a folder first, then add and manage its PDF files.
            </p>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span><strong className="font-semibold text-foreground">{folders.length}</strong> folders</span>
              <span><strong className="font-semibold text-foreground">{pdfCount}</strong> PDFs in selected folder</span>
            </p>
          </div>
        </div>
        <Button type="button" onClick={openCreateFolder}>
          <FolderPlus aria-hidden="true" />
          New folder
        </Button>
      </header>

      {foldersError && (
        <div
          className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>{foldersError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void dispatch(fetchNotesFolders())}
            disabled={foldersLoading}
          >
            Try again
          </Button>
        </div>
      )}
      {!folderEditorOpen && mutationError && (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {mutationError}
        </p>
      )}
      {notice && (
        <p
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200"
          role="status"
        >
          {notice}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(260px,0.78fr)_minmax(0,1.7fr)]">
        <section className="overflow-hidden rounded-xl border bg-card">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <div>
              <h2 className="font-medium">Folders</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Choose where the PDFs belong.
              </p>
            </div>
            <Badge variant="secondary">{folders.length}</Badge>
          </header>
          <div className="border-b p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={folderSearch}
                onChange={(event) => setFolderSearch(event.target.value)}
                placeholder="Find a folder"
                aria-label="Find a notes folder"
                className="pl-9"
              />
            </div>
          </div>

          {foldersLoading && folders.length === 0 ? (
            <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Loading folders
            </div>
          ) : filteredFolders.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <FolderClosed className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <p className="mt-3 font-medium">
                {folderSearch ? "No matching folders" : "No folders yet"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {folderSearch
                  ? "Try a different name."
                  : "Create a folder before uploading files."}
              </p>
              {!folderSearch && (
                <Button type="button" className="mt-4" onClick={openCreateFolder}>
                  <Plus aria-hidden="true" />
                  Create folder
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {filteredFolders.map((folder) => {
                const isSelected = selectedFolderId === folder._id;
                return (
                  <div
                    key={folder._id}
                    className={`flex items-center gap-1 rounded-lg border border-transparent p-1 ${isSelected ? "border-teal-200 bg-teal-50/70 dark:border-teal-900 dark:bg-teal-950/30" : "hover:bg-muted/60"}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        selectFolder(folder._id);
                      }}
                      aria-current={isSelected ? "true" : undefined}
                      className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <FolderClosed
                        className={`size-4 shrink-0 ${isSelected ? "text-teal-800 dark:text-teal-300" : "text-muted-foreground"}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{folder.folderName}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {folder.subfolderName || (folder.hasFolder ? "Contains subfolders" : "Folder")}
                        </span>
                      </span>
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => openEditFolder(folder)}
                      aria-label={`Edit ${folder.folderName}`}
                      title="Edit folder"
                    >
                      <Pencil aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive hover:text-destructive"
                      onClick={() => void deleteFolder(folder)}
                      disabled={deletingFolderId !== null}
                      aria-label={`Delete ${folder.folderName}`}
                      title="Delete folder"
                    >
                      {deletingFolderId === folder._id ? (
                        <LoaderCircle className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
          {!selectedFolder ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
              <FolderPlus className="size-9 text-muted-foreground" aria-hidden="true" />
              <h2 className="mt-3 font-medium">Choose a folder to continue</h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Create a folder, select it here, and upload one or more PDF files.
              </p>
            </div>
          ) : (
            <>
              <header className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <FolderClosed className="size-4 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-medium">{selectedFolder.folderName}</h2>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {selectedFolder.subfolderName || (selectedFolder.hasFolder ? "Folder with subfolders" : "Folder")}
                    </p>
                  </div>
                </div>
                <Badge variant="outline">
                  {files.length} {files.length === 1 ? "PDF" : "PDFs"}
                </Badge>
              </header>

              <form
                onSubmit={(event) => void submitPdfs(event)}
                className="space-y-3 border-b bg-muted/20 px-4 py-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Label htmlFor="notes-pdf-upload">Add PDF files</Label>
                    <Input
                      ref={uploadInputRef}
                      id="notes-pdf-upload"
                      type="file"
                      accept="application/pdf,.pdf"
                      multiple
                      onChange={(event) => onPdfsSelected(event.target.files)}
                      aria-describedby="notes-upload-help"
                    />
                    <p id="notes-upload-help" className="text-xs text-muted-foreground">
                      Up to {MAX_PDF_COUNT} files per upload; each PDF must be 10 MB or smaller.
                    </p>
                  </div>
                  <Button type="submit" disabled={uploadingFiles || selectedPdfs.length === 0}>
                    {uploadingFiles ? (
                      <LoaderCircle className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload aria-hidden="true" />
                    )}
                    {uploadingFiles
                      ? "Uploading…"
                      : selectedPdfs.length > 0
                        ? `Upload ${selectedPdfs.length} PDFs`
                        : "Choose PDFs"}
                  </Button>
                </div>
                {selectedPdfs.length > 0 && (
                  <p className="text-xs text-muted-foreground" role="status">
                    Selected: {selectedPdfs.map((file) => file.name).join(", ")}
                  </p>
                )}
                {uploadError && (
                  <p className="text-sm text-destructive" role="alert">{uploadError}</p>
                )}
                {mutationError && (
                  <p className="text-sm text-destructive" role="alert">{mutationError}</p>
                )}
              </form>

              <input
                ref={replaceInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                tabIndex={-1}
                aria-label="Choose a replacement PDF"
                onChange={(event) => void onReplacementSelected(event.target.files?.[0])}
              />

              {filesError && (
                <div className="flex items-center justify-between gap-3 border-b px-4 py-3 text-sm text-destructive" role="alert">
                  <span>{filesError}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void dispatch(selectNotesFolderFiles(selectedFolder._id))}
                    disabled={filesLoading}
                  >
                    Try again
                  </Button>
                </div>
              )}

              {filesLoading && files.length === 0 ? (
                <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  Loading PDFs
                </div>
              ) : files.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <FileText className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-3 font-medium">No PDFs in this folder</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Choose one or more files above to add them here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table className="min-w-[540px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>PDF file</TableHead>
                        <TableHead>Added</TableHead>
                        <TableHead className="w-28 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {files.map((file) => (
                        <TableRow key={file._id}>
                          <TableCell>
                            <a
                              href={file.pdfLink}
                              target="_blank"
                              rel="noreferrer"
                              className="flex min-w-0 items-center gap-2.5 text-sm font-medium text-teal-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:text-teal-300"
                            >
                              <FileText className="size-4 shrink-0" aria-hidden="true" />
                              <span className="truncate">{getPdfName(file.pdfLink)}</span>
                            </a>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(file.createdAt)}
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => requestFileReplacement(file)}
                                disabled={mutatingFileId !== null}
                                aria-label={`Replace ${getPdfName(file.pdfLink)}`}
                                title="Replace PDF"
                              >
                                {mutatingFileId === file._id ? (
                                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                                ) : (
                                  <Upload aria-hidden="true" />
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive"
                                onClick={() => void deleteFile(file)}
                                disabled={mutatingFileId !== null}
                                aria-label={`Delete ${getPdfName(file.pdfLink)}`}
                                title="Delete PDF"
                              >
                                {mutatingFileId === file._id ? (
                                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                                ) : (
                                  <Trash2 aria-hidden="true" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <Sheet open={folderEditorOpen} onOpenChange={closeFolderEditor}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader className="border-b px-5 py-5">
            <SheetTitle>{editingFolder ? "Edit folder" : "Create a folder"}</SheetTitle>
            <SheetDescription>
              {editingFolder
                ? "Update the folder details. Files already in the folder stay attached."
                : "Create the destination first; you can upload PDFs after selecting it."}
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={(event) => void saveFolder(event)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="space-y-5 px-5 py-5">
              {folderFormError && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive" role="alert">
                  {folderFormError}
                </p>
              )}
              {mutationError && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive" role="alert">
                  {mutationError}
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="notes-folder-name">Folder name</Label>
                <Input
                  id="notes-folder-name"
                  value={folderDraft.folderName}
                  onChange={(event) =>
                    setFolderDraft((current) => ({
                      ...current,
                      folderName: event.target.value,
                    }))
                  }
                  placeholder="For example, Operating Systems"
                  maxLength={120}
                  required
                  autoFocus
                />
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={folderDraft.hasFolder}
                  onChange={(event) =>
                    setFolderDraft((current) => ({
                      ...current,
                      hasFolder: event.target.checked,
                    }))
                  }
                  className="mt-0.5 size-4 accent-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                <span>
                  <span className="block text-sm font-medium">This folder contains subfolders</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    Mark this as a parent folder in the notes library.
                  </span>
                </span>
              </label>
              <div className="space-y-2">
                <Label htmlFor="notes-subfolder-name">Subfolder name</Label>
                <Input
                  id="notes-subfolder-name"
                  value={folderDraft.subfolderName}
                  onChange={(event) =>
                    setFolderDraft((current) => ({
                      ...current,
                      subfolderName: event.target.value,
                    }))
                  }
                  placeholder="Optional"
                  maxLength={120}
                />
              </div>
            </div>
            <SheetFooter className="mt-auto border-t px-5 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => closeFolderEditor(false)}
                disabled={savingFolder}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingFolder}>
                {savingFolder ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : editingFolder ? (
                  <Pencil aria-hidden="true" />
                ) : (
                  <FolderPlus aria-hidden="true" />
                )}
                {savingFolder ? "Saving…" : editingFolder ? "Save changes" : "Create folder"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <div className="sr-only" aria-live="polite">
        {foldersLoading || filesLoading ? "Refreshing notes library." : ""}
      </div>
      {(foldersLoading && folders.length > 0) || (filesLoading && files.length > 0) ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
          Refreshing notes library
        </p>
      ) : null}
    </div>
  );
}
