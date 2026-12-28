"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderClosed,
  LoaderCircle,
  Search,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  fetchNotes,
  selectNotesFolder,
  selectNotesPdf,
  type NotesFolder,
  type NotesPdf,
} from "@/store/notesReducer";
import type { AppDispatch, RootState } from "@/store/store";

type BrowseStep = "folders" | "pdfs" | "preview";

type FolderGroup = {
  folderName: string;
  folders: NotesFolder[];
};

type PdfEntry = {
  file: NotesPdf;
  folder: NotesFolder;
};

const FOLDERS_PER_PAGE = 12;
const PDFS_PER_PAGE = 10;

function getPdfName(pdfLink: string) {
  try {
    const fileName = new URL(pdfLink).pathname.split("/").pop();
    return fileName ? decodeURIComponent(fileName) : "PDF document";
  } catch {
    return "PDF document";
  }
}

function formatDate(date?: string) {
  if (!date) return "—";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString();
}

function groupFolders(folders: NotesFolder[]): FolderGroup[] {
  const groups = new Map<string, NotesFolder[]>();
  for (const folder of folders) {
    const group = groups.get(folder.folderName) ?? [];
    group.push(folder);
    groups.set(folder.folderName, group);
  }
  return [...groups.entries()].map(([folderName, items]) => ({
    folderName,
    folders: items,
  }));
}

function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;

  return (
    <footer className="flex items-center justify-between border-t px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
      <span>
        Page {page} of {pageCount}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}

export default function NotesPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { token } = useSelector((state: RootState) => state.auth);
  const {
    folders,
    selectedFileId,
    status,
    error,
  } = useSelector((state: RootState) => state.notes);
  const [step, setStep] = useState<BrowseStep>("folders");
  const [currentFolderName, setCurrentFolderName] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [folderPage, setFolderPage] = useState(1);
  const [pdfPage, setPdfPage] = useState(1);

  useEffect(() => {
    if (token) void dispatch(fetchNotes());
  }, [dispatch, token]);

  const groups = useMemo(() => groupFolders(folders), [folders]);
  const visibleGroups = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query
      ? groups.filter((group) =>
          group.folderName.toLocaleLowerCase().includes(query),
        )
      : groups;
  }, [groups, search]);

  const currentGroup =
    groups.find((group) => group.folderName === currentFolderName) ?? null;
  const pdfEntries = useMemo<PdfEntry[]>(() => {
    if (!currentGroup) return [];
    return currentGroup.folders.flatMap((folder) =>
      folder.files.map((file) => ({ file, folder })),
    );
  }, [currentGroup]);
  const selectedEntry =
    pdfEntries.find((entry) => entry.file._id === selectedFileId) ?? null;
  const totalPdfs = folders.reduce((total, folder) => total + folder.files.length, 0);

  const folderPageCount = Math.max(1, Math.ceil(visibleGroups.length / FOLDERS_PER_PAGE));
  const safeFolderPage = Math.min(folderPage, folderPageCount);
  const visibleFolderPage = visibleGroups.slice(
    (safeFolderPage - 1) * FOLDERS_PER_PAGE,
    safeFolderPage * FOLDERS_PER_PAGE,
  );

  const pdfPageCount = Math.max(1, Math.ceil(pdfEntries.length / PDFS_PER_PAGE));
  const safePdfPage = Math.min(pdfPage, pdfPageCount);
  const visiblePdfPage = pdfEntries.slice(
    (safePdfPage - 1) * PDFS_PER_PAGE,
    safePdfPage * PDFS_PER_PAGE,
  );

  function showFolders() {
    setStep("folders");
    setCurrentFolderName(null);
  }

  function openFolder(group: FolderGroup) {
    setCurrentFolderName(group.folderName);
    setPdfPage(1);
    const firstFolder = group.folders[0];
    if (firstFolder) dispatch(selectNotesFolder(firstFolder._id));
    setStep("pdfs");
  }

  function openPdf(entry: PdfEntry) {
    dispatch(selectNotesFolder(entry.folder._id));
    dispatch(selectNotesPdf(entry.file._id));
    setStep("preview");
  }

  function goBack() {
    if (step === "preview") {
      setStep("pdfs");
      return;
    }
    showFolders();
  }

  const folderSearchHeader = token && step === "folders" ? (
    <div className="relative w-full max-w-xs">
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setFolderPage(1);
        }}
        placeholder="Search folders"
        aria-label="Search folders"
        className="border-slate-200 bg-white pl-9 dark:border-slate-700 dark:bg-slate-900"
      />
    </div>
  ) : null;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-6 dark:bg-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
         <div></div>
          {folderSearchHeader}
        </header>

        {!token ? (
          <section className="rounded-xl border bg-white px-6 py-14 text-center dark:bg-slate-900">
            <BookOpenCheck className="mx-auto size-9 text-slate-400" aria-hidden="true" />
            <h2 className="mt-4 font-semibold text-slate-900 dark:text-slate-100">
              Sign in to view study notes
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              The notes library is available to signed-in learners.
            </p>
            <Link
              href="/sign-in"
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-primary-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              Sign in
            </Link>
          </section>
        ) : (
          <>
            {error && (
              <div
                className="mb-4 flex flex-col gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                role="alert"
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => void dispatch(fetchNotes())}
                  disabled={status === "loading"}
                  className="min-h-8 rounded-md border border-current px-3 font-medium hover:bg-red-100 disabled:opacity-50 dark:hover:bg-red-900/40"
                >
                  Try again
                </button>
              </div>
            )}

            {(status === "idle" || status === "loading") && folders.length === 0 ? (
              <div className="flex min-h-60 items-center justify-center gap-2 rounded-xl border bg-white text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-400" role="status">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Loading study notes
              </div>
            ) : folders.length === 0 ? (
              <div className="rounded-xl border bg-white px-6 py-14 text-center dark:bg-slate-900">
                <FolderClosed className="mx-auto size-9 text-slate-400" aria-hidden="true" />
                <h2 className="mt-4 font-semibold text-slate-900 dark:text-slate-100">
                  No study notes yet
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Notes will appear here when they are added to the library.
                </p>
              </div>
            ) : (
              <section className="overflow-hidden rounded-xl border bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <header className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b px-4 py-3 dark:border-slate-800 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2 text-sm">
                    {step !== "folders" && (
                      <button
                        type="button"
                        onClick={goBack}
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        aria-label="Go back"
                      >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={showFolders}
                      className={`truncate ${step === "folders" ? "font-semibold text-slate-900 dark:text-slate-100" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"}`}
                    >
                      My notes
                    </button>
                    {step !== "folders" && currentFolderName && (
                      <>
                        <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="truncate text-slate-700 dark:text-slate-300">
                          {currentFolderName}
                        </span>
                      </>
                    )}
                    {step === "preview" && selectedEntry && (
                      <>
                        <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {getPdfName(selectedEntry.file.pdfLink)}
                        </span>
                      </>
                    )}
                  </div>
                  {step === "folders" ? (
                    <Badge variant="secondary">
                      {visibleGroups.length} {visibleGroups.length === 1 ? "folder" : "folders"}
                    </Badge>
                  ) : step === "pdfs" ? (
                    <Badge variant="secondary">
                      {pdfEntries.length} {pdfEntries.length === 1 ? "PDF" : "PDFs"}
                    </Badge>
                  ) : null}
                </header>

                {step === "folders" && (
                  <>
                    {visibleFolderPage.length === 0 ? (
                      <div className="px-6 py-14 text-center">
                        <Search className="mx-auto size-8 text-slate-400" aria-hidden="true" />
                        <h2 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
                          No matching folders
                        </h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                          Try a different folder name.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 md:grid-cols-3 lg:grid-cols-4">
                        {visibleFolderPage.map((group) => {
                          const itemCount = group.folders.reduce(
                            (total, folder) => total + folder.files.length,
                            0,
                          );
                          return (
                            <button
                              key={group.folderName}
                              type="button"
                              onClick={() => openFolder(group)}
                              className="group flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-5 text-center transition-colors hover:border-teal-300 hover:bg-teal-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-900 dark:hover:bg-teal-950/30"
                            >
                              <FolderClosed
                                className="size-12 fill-amber-100 text-amber-500 transition-colors group-hover:text-teal-700 dark:fill-amber-950 dark:text-amber-400 dark:group-hover:text-teal-300"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              <span className="max-w-full truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                {group.folderName}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {itemCount} {itemCount === 1 ? "PDF" : "PDFs"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <Pagination
                      page={safeFolderPage}
                      pageCount={folderPageCount}
                      onChange={setFolderPage}
                    />
                  </>
                )}

                {step === "pdfs" && (
                  <>
                    {pdfEntries.length === 0 ? (
                      <div className="px-6 py-14 text-center">
                        <FileText className="mx-auto size-8 text-slate-400" aria-hidden="true" />
                        <h2 className="mt-3 font-semibold text-slate-900 dark:text-slate-100">
                          No PDFs in this folder
                        </h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                          PDFs added to this folder will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {visiblePdfPage.map((entry) => (
                          <button
                            key={entry.file._id}
                            type="button"
                            onClick={() => openPdf(entry)}
                            className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-teal-50/50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-700 dark:hover:bg-teal-950/20 sm:px-5"
                          >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300">
                              <FileText className="size-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                {getPdfName(entry.file.pdfLink)}
                              </span>
                              <span className="mt-1 block truncate text-xs text-slate-500 dark:text-slate-400">
                                {entry.folder.subfolderName
                                  ? `${currentFolderName} / ${entry.folder.subfolderName}`
                                  : currentFolderName}
                              </span>
                            </span>
                            <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                              {formatDate(entry.file.createdAt)}
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    )}
                    <Pagination
                      page={safePdfPage}
                      pageCount={pdfPageCount}
                      onChange={setPdfPage}
                    />
                  </>
                )}

                {step === "preview" && selectedEntry && (
                  <div>
                    <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2 dark:border-slate-800">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="size-4 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {getPdfName(selectedEntry.file.pdfLink)}
                        </p>
                      </div>
                      <a
                        href={selectedEntry.file.pdfLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-teal-800 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-teal-300 dark:hover:bg-teal-950/40"
                      >
                        Open separately
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                    <iframe
                      key={selectedEntry.file._id}
                      src={selectedEntry.file.pdfLink}
                      title={`PDF preview: ${getPdfName(selectedEntry.file.pdfLink)}`}
                      className="h-[72vh] min-h-[440px] w-full bg-slate-100 dark:bg-slate-950"
                    />
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
