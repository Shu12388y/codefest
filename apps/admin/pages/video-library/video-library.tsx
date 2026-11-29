import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  BookOpenText,
  Check,
  FileText,
  Folder,
  FolderPlus,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { useSelector } from "react-redux";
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
import { Textarea } from "../../components/ui/textarea";
import {
  createVideoFolder,
  deleteVideoFolder,
  getVideoFolders,
  updateVideoFolder,
  type VideoFolder,
} from "../../handlers/handler";
import type { RootState } from "../../store/store";

type FolderFormMode =
  | "create-folder"
  | "create-subfolder"
  | "edit-folder"
  | "edit-subfolder"
  | null;

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function VideoLibraryManagement() {
  const token = useSelector((state: RootState) => state.auth.token);
  const [folders, setFolders] = useState<VideoFolder[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [contentEdit, setContentEdit] = useState<{
    folderId: string;
    value: string;
  } | null>(null);
  const [folderMode, setFolderMode] = useState<FolderFormMode>(null);
  const [folderParent, setFolderParent] = useState<VideoFolder | null>(null);
  const [editingFolder, setEditingFolder] = useState<VideoFolder | null>(null);
  const [folderNameDraft, setFolderNameDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingFolder, setSavingFolder] = useState(false);
  const [savingContent, setSavingContent] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const applyFolders = useCallback((loadedFolders: VideoFolder[], preferredId?: string) => {
    setFolders(loadedFolders);
    setSelectedId((current) => {
      if (preferredId && loadedFolders.some((folder) => folder._id === preferredId)) {
        return preferredId;
      }
      if (current && loadedFolders.some((folder) => folder._id === current)) {
        return current;
      }
      return (
        loadedFolders.find((folder) => !folder.isSubFolder)?._id ??
        loadedFolders[0]?._id ??
        null
      );
    });
  }, []);

  const loadFolders = useCallback(async (preferredId?: string) => {
    if (!token) {
      setLoading(false);
      setError("Your admin session has expired. Sign in again to manage video folders.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const loadedFolders = await getVideoFolders(token);
      applyFolders(loadedFolders, preferredId);
      setContentEdit(null);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [applyFolders, token]);

  useEffect(() => {
    if (!token) return;

    let active = true;
    getVideoFolders(token)
      .then((loadedFolders) => {
        if (!active) return;
        applyFolders(loadedFolders);
        setError("");
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyFolders, token]);

  const selectedFolder = useMemo(
    () => folders.find((folder) => folder._id === selectedId) ?? null,
    [folders, selectedId],
  );
  const rootFolders = useMemo(
    () => folders.filter((folder) => !folder.isSubFolder),
    [folders],
  );
  const subfolders = useMemo(
    () => folders.filter((folder) => folder.isSubFolder),
    [folders],
  );
  const orphanedSubfolders = useMemo(
    () =>
      subfolders.filter(
        (subfolder) =>
          !rootFolders.some((folder) => folder.folderName === subfolder.folderName),
      ),
    [rootFolders, subfolders],
  );
  const contentDraft =
    selectedFolder && contentEdit?.folderId === selectedFolder._id
      ? contentEdit.value
      : selectedFolder?.content ?? "";
  const contentChanged =
    selectedFolder !== null &&
    contentDraft !== (selectedFolder.content ?? "");

  function selectFolder(id: string) {
    setSelectedId(id);
    setContentEdit(null);
  }

  function openCreateFolder() {
    setFolderMode("create-folder");
    setFolderParent(null);
    setEditingFolder(null);
    setFolderNameDraft("");
    setFormError("");
  }

  function openCreateSubfolder(parent: VideoFolder) {
    setFolderMode("create-subfolder");
    setFolderParent(parent);
    setEditingFolder(null);
    setFolderNameDraft("");
    setFormError("");
  }

  function openEditFolder(folder: VideoFolder) {
    setFolderMode(folder.isSubFolder ? "edit-subfolder" : "edit-folder");
    setFolderParent(null);
    setEditingFolder(folder);
    setFolderNameDraft(
      folder.isSubFolder ? folder.subFolderName ?? "" : folder.folderName,
    );
    setFormError("");
  }

  function closeFolderForm() {
    if (!savingFolder) setFolderMode(null);
  }

  async function saveFolder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!folderMode) return;
    if (!token) {
      setFormError("Your admin session has expired. Sign in again.");
      return;
    }

    const isSubfolder =
      folderMode === "create-subfolder" || folderMode === "edit-subfolder";
    const isEditing = folderMode === "edit-folder" || folderMode === "edit-subfolder";
    const name = folderNameDraft.trim();
    if (!name) {
      setFormError(isSubfolder ? "Enter a subfolder name." : "Enter a folder name.");
      return;
    }

    setSavingFolder(true);
    setFormError("");
    setError("");
    setNotice("");
    try {
      let savedFolder: VideoFolder;
      if (folderMode === "edit-subfolder") {
        if (!editingFolder) throw new Error("Choose a subfolder to edit.");
        savedFolder = await updateVideoFolder(token, editingFolder._id, {
          subFolderName: name,
        });
      } else if (folderMode === "edit-folder") {
        if (!editingFolder) throw new Error("Choose a folder to edit.");
        savedFolder = await updateVideoFolder(token, editingFolder._id, {
          folderName: name,
        });
      } else if (folderMode === "create-subfolder") {
        if (!folderParent) throw new Error("Choose a parent folder before creating a subfolder.");
        savedFolder = await createVideoFolder(token, {
          folderName: folderParent.folderName,
          isSubFolder: true,
          subFolderName: name,
        });
      } else {
        savedFolder = await createVideoFolder(token, {
          folderName: name,
          isSubFolder: false,
        });
      }
      setFolderMode(null);
      setEditingFolder(null);
      setNotice(
        isEditing
          ? `${isSubfolder ? "Subfolder" : "Folder"} updated.`
          : `${isSubfolder ? "Subfolder" : "Folder"} created.`,
      );
      await loadFolders(savedFolder._id);
    } catch (saveError) {
      setFormError(getErrorMessage(saveError));
    } finally {
      setSavingFolder(false);
    }
  }

  async function removeFolder(folder: VideoFolder) {
    if (!token) {
      setError("Your admin session has expired. Sign in again to manage video folders.");
      return;
    }

    const childCount = folder.isSubFolder ? 0 : subfoldersFor(folder).length;
    const itemName = folder.isSubFolder
      ? folder.subFolderName ?? "this subfolder"
      : folder.folderName;
    const message = childCount > 0
      ? `Delete "${itemName}" and its ${childCount} subfolder${childCount === 1 ? "" : "s"}? This cannot be undone.`
      : `Delete "${itemName}"? This cannot be undone.`;
    if (!window.confirm(message)) return;

    setDeletingId(folder._id);
    setError("");
    setNotice("");
    try {
      await deleteVideoFolder(token, folder._id);
      setNotice(childCount > 0 ? "Folder and subfolders deleted." : `${folder.isSubFolder ? "Subfolder" : "Folder"} deleted.`);
      await loadFolders();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  async function saveContent() {
    if (!token || !selectedFolder || !contentChanged) return;

    setSavingContent(true);
    setError("");
    setNotice("");
    try {
      const updatedFolder = await updateVideoFolder(token, selectedFolder._id, {
        content: contentDraft,
      });
      setFolders((current) =>
        current.map((folder) =>
          folder._id === updatedFolder._id ? updatedFolder : folder,
        ),
      );
      setContentEdit(null);
      setNotice("Content saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingContent(false);
    }
  }

  function subfoldersFor(folder: VideoFolder) {
    return subfolders.filter((subfolder) => subfolder.folderName === folder.folderName);
  }

  const formIsSubfolder =
    folderMode === "create-subfolder" || folderMode === "edit-subfolder";
  const formIsEditing = folderMode === "edit-folder" || folderMode === "edit-subfolder";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl border bg-muted/50">
            <BookOpenText className="size-5 text-muted-foreground" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Video library</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Organize video content into folders and subfolders.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {rootFolders.length} {rootFolders.length === 1 ? "folder" : "folders"} ·{" "}
              {subfolders.length} {subfolders.length === 1 ? "subfolder" : "subfolders"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => void loadFolders()}
            disabled={loading}
            aria-label="Refresh video folders"
            title="Refresh video folders"
          >
            <RefreshCw className={loading ? "animate-spin" : ""} />
          </Button>
          <Button type="button" onClick={openCreateFolder}>
            <Plus aria-hidden="true" />
            New folder
          </Button>
        </div>
      </header>

      {error && (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Check className="size-4 text-foreground" aria-hidden="true" />
          {notice}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.5fr)]">
        <section className="overflow-hidden rounded-xl border bg-card">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <div>
              <h2 className="font-medium">Folders</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Select an item to edit its content.</p>
            </div>
            <Badge variant="secondary">{folders.length}</Badge>
          </header>

          {loading ? (
            <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Loading folders…
            </div>
          ) : folders.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Folder className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <p className="mt-3 font-medium">No folders yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Create a folder to start organizing videos.</p>
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {rootFolders.map((folder) => {
                const children = subfoldersFor(folder);
                return (
                  <div key={folder._id}>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => selectFolder(folder._id)}
                        aria-current={selectedId === folder._id ? "true" : undefined}
                        className={`flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 text-left text-sm transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${selectedId === folder._id ? "bg-muted font-medium" : ""}`}
                      >
                        <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="truncate">{folder.folderName}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{children.length}</span>
                      </button>
                      <div className="flex shrink-0 items-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => openCreateSubfolder(folder)}
                          aria-label={`Add subfolder to ${folder.folderName}`}
                          title="Add subfolder"
                        >
                          <FolderPlus />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => openEditFolder(folder)}
                          aria-label={`Rename ${folder.folderName}`}
                          title="Rename folder"
                        >
                          <Pencil />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          onClick={() => void removeFolder(folder)}
                          disabled={deletingId !== null}
                          aria-label={`Delete ${folder.folderName} and its subfolders`}
                          title="Delete folder"
                        >
                          {deletingId === folder._id ? (
                            <LoaderCircle className="animate-spin" />
                          ) : (
                            <Trash2 />
                          )}
                        </Button>
                      </div>
                    </div>
                    {children.length > 0 && (
                      <div className="ml-5 border-l pl-2">
                        {children.map((subfolder) => (
                          <div key={subfolder._id} className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => selectFolder(subfolder._id)}
                              aria-current={selectedId === subfolder._id ? "true" : undefined}
                              className={`flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${selectedId === subfolder._id ? "bg-muted font-medium text-foreground" : ""}`}
                            >
                              <Folder className="size-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{subfolder.subFolderName}</span>
                            </button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 shrink-0"
                              onClick={() => openEditFolder(subfolder)}
                              aria-label={`Rename ${subfolder.subFolderName}`}
                              title="Rename subfolder"
                            >
                              <Pencil />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 shrink-0 text-destructive hover:text-destructive"
                              onClick={() => void removeFolder(subfolder)}
                              disabled={deletingId !== null}
                              aria-label={`Delete ${subfolder.subFolderName}`}
                              title="Delete subfolder"
                            >
                              {deletingId === subfolder._id ? (
                                <LoaderCircle className="animate-spin" />
                              ) : (
                                <Trash2 />
                              )}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {orphanedSubfolders.length > 0 && (
                <div className="mt-3 border-t px-2 pt-3">
                  <p className="px-2 text-xs font-medium text-muted-foreground">Unlinked subfolders</p>
                  {orphanedSubfolders.map((subfolder) => (
                    <div key={subfolder._id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => selectFolder(subfolder._id)}
                        className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                      >
                        <Folder className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{subfolder.subFolderName}</span>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0"
                        onClick={() => openEditFolder(subfolder)}
                        aria-label={`Rename ${subfolder.subFolderName}`}
                        title="Rename subfolder"
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 text-destructive hover:text-destructive"
                        onClick={() => void removeFolder(subfolder)}
                        disabled={deletingId !== null}
                        aria-label={`Delete ${subfolder.subFolderName}`}
                        title="Delete subfolder"
                      >
                        {deletingId === subfolder._id ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <Trash2 />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="min-h-80 overflow-hidden rounded-xl border bg-card">
          {selectedFolder ? (
            <>
              <header className="flex flex-col justify-between gap-3 border-b p-4 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{selectedFolder.folderName}</span>
                    {selectedFolder.isSubFolder && (
                      <>
                        <span aria-hidden="true">/</span>
                        <span>{selectedFolder.subFolderName}</span>
                      </>
                    )}
                  </p>
                  <h2 className="mt-1 truncate text-lg font-semibold">
                    {selectedFolder.isSubFolder
                      ? selectedFolder.subFolderName
                      : selectedFolder.folderName}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Add or update the content associated with this folder.
                  </p>
                </div>
                <Badge variant={selectedFolder.isSubFolder ? "outline" : "secondary"}>
                  {selectedFolder.isSubFolder ? "Subfolder" : "Folder"}
                </Badge>
              </header>
              <div className="space-y-3 p-4 sm:p-5">
                <Label htmlFor="video-folder-content">Content</Label>
                <Textarea
                  id="video-folder-content"
                  value={contentDraft}
                  onChange={(event) =>
                    setContentEdit({
                      folderId: selectedFolder._id,
                      value: event.target.value,
                    })
                  }
                  rows={12}
                  placeholder="Add video links, lesson notes, or other folder content."
                  className="min-h-56 resize-y"
                />
                <p className="text-xs text-muted-foreground">
                  Content is saved with the selected folder and can be edited later.
                </p>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    onClick={() => void saveContent()}
                    disabled={!contentChanged || savingContent}
                  >
                    {savingContent ? (
                      <LoaderCircle className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Save aria-hidden="true" />
                    )}
                    {savingContent ? "Saving…" : "Save content"}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-80 flex-col items-center justify-center px-6 text-center">
              <FileText className="size-8 text-muted-foreground" aria-hidden="true" />
              <h2 className="mt-3 font-medium">Choose a folder</h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Select a folder or subfolder to add and manage its content.
              </p>
            </div>
          )}
        </section>
      </div>

      <Sheet
        open={folderMode !== null}
        onOpenChange={(open) => {
          if (!open) closeFolderForm();
        }}
      >
        <SheetContent side="right" className="data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
          <SheetHeader className="border-b px-6 py-5">
            <SheetTitle>
              {formIsEditing
                ? `Rename ${formIsSubfolder ? "subfolder" : "folder"}`
                : `Create ${formIsSubfolder ? "a subfolder" : "a folder"}`}
            </SheetTitle>
            <SheetDescription>
              {formIsEditing && editingFolder
                ? formIsSubfolder
                  ? `Rename this subfolder inside ${editingFolder.folderName}.`
                  : "Rename this folder. Its subfolders will stay linked."
                : folderMode === "create-subfolder" && folderParent
                ? `Add a subfolder inside ${folderParent.folderName}.`
                : "Create a top-level folder in the video library."}
            </SheetDescription>
          </SheetHeader>
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={saveFolder}>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {formError && (
                <p
                  className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                  role="alert"
                >
                  {formError}
                </p>
              )}
              {folderMode === "create-subfolder" && folderParent && (
                <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                  <p className="text-xs font-medium text-muted-foreground">Parent folder</p>
                  <p className="mt-1 font-medium">{folderParent.folderName}</p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="video-folder-name">
                  {formIsSubfolder ? "Subfolder name" : "Folder name"}
                </Label>
                <Input
                  id="video-folder-name"
                  autoFocus
                  required
                  maxLength={120}
                  value={folderNameDraft}
                  onChange={(event) => setFolderNameDraft(event.target.value)}
                  placeholder={formIsSubfolder ? "e.g. React fundamentals" : "e.g. Frontend development"}
                />
              </div>
            </div>
            <SheetFooter className="flex-row justify-end border-t px-6 py-4">
              <Button type="button" variant="outline" onClick={closeFolderForm} disabled={savingFolder}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingFolder}>
                {savingFolder ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : formIsSubfolder ? (
                  <FolderPlus aria-hidden="true" />
                ) : (
                  <Plus aria-hidden="true" />
                )}
                {savingFolder ? "Saving…" : formIsEditing ? "Save name" : formIsSubfolder ? "Create subfolder" : "Create folder"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
