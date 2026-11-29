import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Archive,
  Check,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../../components/ui/sheet";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  createPyqTest,
  deletePyqTest,
  getPyqTest,
  getPyqTests,
  updatePyqTest,
  type PyqTest,
  type PyqTestPayload,
} from "../../handlers/handler";
import PyqPdfImporter from "./pyqPdfImporter";

type PyqTestDraft = {
  name: string;
  description: string;
  testType: string;
  price: string;
  isActive: boolean;
  questions: string;
  metaTag: string;
};

const emptyDraft: PyqTestDraft = {
  name: "",
  description: "",
  testType: "FREE",
  price: "0",
  isActive: true,
  questions: "",
  metaTag: "",
};

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function toDraft(test: PyqTest): PyqTestDraft {
  return {
    name: test.name ?? "",
    description: test.description ?? "",
    testType: test.testType ?? "FREE",
    price: test.price ?? "0",
    isActive: test.isActive ?? true,
    questions: test.questions ?? "",
    metaTag: test.metaTag ?? "",
  };
}

function formatDate(date?: string) {
  return date ? new Date(date).toLocaleDateString() : "—";
}

export default function PyqTestsManagement() {
  const [tests, setTests] = useState<PyqTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PyqTestDraft>(emptyDraft);
  const [formError, setFormError] = useState("");

  const loadTests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTests(await getPyqTests());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getPyqTests()
      .then((loadedTests) => {
        if (active) setTests(loadedTests);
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
  }, []);

  const filteredTests = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return tests;
    return tests.filter((test) =>
      [test.name, test.testType, test.metaTag]
        .filter(Boolean)
        .some((value) => value?.toLocaleLowerCase().includes(query)),
    );
  }, [search, tests]);

  const openCreate = () => {
    setEditingId(null);
    setDraft({ ...emptyDraft });
    setFormError("");
    setEditorOpen(true);
  };

  const openEdit = async (id: string) => {
    setEditingId(id);
    setFormError("");
    setEditorOpen(true);
    setLoadingRecord(true);
    try {
      setDraft(toDraft(await getPyqTest(id)));
    } catch (loadError) {
      setEditorOpen(false);
      setError(getErrorMessage(loadError));
    } finally {
      setLoadingRecord(false);
    }
  };

  const closeEditor = () => {
    if (saving) return;
    setEditorOpen(false);
  };

  const saveTest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setFormError("Enter a test name.");
      return;
    }

    const payload: PyqTestPayload = {
      ...draft,
      name,
      questions: draft.questions?.trim() || undefined,
    };

    setSaving(true);
    setFormError("");
    setError("");
    try {
      if (editingId) {
        await updatePyqTest(editingId, payload);
        setNotice("Test changes saved.");
      } else {
        await createPyqTest(payload);
        setNotice("Test created.");
      }
      setEditorOpen(false);
      await loadTests();
    } catch (saveError) {
      setFormError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const removeTest = async (test: PyqTest) => {
    if (!window.confirm(`Delete "${test.name}"? This cannot be undone.`)) return;

    setDeletingId(test._id);
    setError("");
    setNotice("");
    try {
      await deletePyqTest(test._id);
      setTests((current) => current.filter((item) => item._id !== test._id));
      setNotice("Test deleted.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  };

  const activeCount = tests.filter((test) => test.isActive).length;

  const handlePdfTestSaved = async () => {
    setNotice("Test saved to the library.");
    await loadTests();
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl border bg-muted/50">
            <Archive className="size-5 text-muted-foreground" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Past-paper tests</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Build and maintain test sets from previous questions.
            </p>
            <p className="mt-2 text-sm">
              <span className="font-medium">{tests.length}</span>
              <span className="text-muted-foreground">
                {" "}in the register · {activeCount} active
              </span>
            </p>
          </div>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus aria-hidden="true" />
          Create test
        </Button>
      </header>

      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Check className="size-4 text-foreground" aria-hidden="true" />
          {notice}
        </p>
      )}

      <PyqPdfImporter onSaved={handlePdfTestSaved} />

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium">Test register</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Search by test name, type, or tag.
            </p>
          </div>
          <div className="flex gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                aria-label="Search PYQ tests"
                className="pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tests"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void loadTests()}
              disabled={loading}
              aria-label="Refresh tests"
              title="Refresh tests"
            >
              <RefreshCw className={loading ? "animate-spin" : ""} />
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Test</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Question set</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    Loading tests…
                  </span>
                </TableCell>
              </TableRow>
            ) : filteredTests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center">
                  <p className="font-medium">
                    {search ? "No matching tests" : "No tests in the register"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {search
                      ? "Try a different search term."
                      : "Create a test to start organizing past questions."}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filteredTests.map((test) => (
                <TableRow key={test._id}>
                  <TableCell className="min-w-52">
                    <p className="max-w-sm truncate font-medium">{test.name}</p>
                    <p className="mt-0.5 max-w-sm truncate text-xs text-muted-foreground">
                      {test.metaTag || test.description || "No description"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{test.testType || "FREE"}</Badge>
                  </TableCell>
                  <TableCell>
                    {!test.price || test.price === "0" ? "Free" : test.price}
                  </TableCell>
                  <TableCell>
                    {test.questions ? (
                      <span className="font-mono text-xs text-muted-foreground" title={test.questions}>
                        {test.questions.slice(0, 8)}…
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Not linked</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={test.isActive ? "default" : "outline"}>
                      {test.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(test.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void openEdit(test._id)}
                        aria-label={`Edit ${test.name}`}
                        title="Edit test"
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => void removeTest(test)}
                        disabled={deletingId === test._id}
                        aria-label={`Delete ${test.name}`}
                        title="Delete test"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      <Sheet
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open) closeEditor();
          else setEditorOpen(true);
        }}
      >
        <SheetContent
          side="right"
          className="data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
        >
          <SheetHeader className="border-b px-6 py-5">
            <SheetTitle>
              {editingId ? "Edit past-paper test" : "Create a test"}
            </SheetTitle>
            <SheetDescription>
              Set the details and availability for this question set.
            </SheetDescription>
          </SheetHeader>

          {loadingRecord ? (
            <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Loading test details…
            </div>
          ) : (
            <form className="flex min-h-0 flex-1 flex-col" onSubmit={saveTest}>
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {formError && (
                  <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" role="alert">
                    {formError}
                  </p>
                )}

                <div className="space-y-2">
                  <Label htmlFor="pyq-name">Test name</Label>
                  <Input
                    id="pyq-name"
                    autoFocus
                    required
                    maxLength={120}
                    value={draft.name}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="e.g. 2025 Mathematics Paper"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pyq-description">Description</Label>
                  <Textarea
                    id="pyq-description"
                    value={draft.description}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    placeholder="What this test covers"
                    rows={3}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="pyq-type">Test type</Label>
                    <Input
                      id="pyq-type"
                      value={draft.testType}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          testType: event.target.value,
                        }))
                      }
                      placeholder="FREE"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pyq-price">Price</Label>
                    <Input
                      id="pyq-price"
                      value={draft.price}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, price: event.target.value }))
                      }
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pyq-questions">Question set ID</Label>
                  <Input
                    id="pyq-questions"
                    value={draft.questions ?? ""}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        questions: event.target.value,
                      }))
                    }
                    placeholder="MongoDB ObjectId"
                    autoComplete="off"
                  />
                  <p className="text-xs text-muted-foreground">
                    Optional. Link the test-question set used by this test.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pyq-meta-tag">Tag</Label>
                  <Input
                    id="pyq-meta-tag"
                    value={draft.metaTag}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, metaTag: event.target.value }))
                    }
                    placeholder="e.g. Mathematics"
                  />
                </div>

                <label className="flex items-center gap-3 rounded-lg border p-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    checked={draft.isActive}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        isActive: event.target.checked,
                      }))
                    }
                  />
                  <span>
                    <span className="block font-medium">Available to students</span>
                    <span className="text-muted-foreground">
                      Inactive tests stay in the register but are not available.
                    </span>
                  </span>
                </label>
              </div>

              <SheetFooter className="flex-row justify-end border-t px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeEditor}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                  {saving ? "Saving…" : editingId ? "Save changes" : "Create test"}
                </Button>
              </SheetFooter>
            </form>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
