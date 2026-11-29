import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ArrowUpRight, FileQuestion, RefreshCw, Search } from "lucide-react";
import { useNavigate } from "react-router";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  getPyqQuestionSets,
  type PyqQuestionSet,
} from "../../handlers/handler";

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatDate(date?: string) {
  return date ? new Date(date).toLocaleDateString() : "—";
}

export default function PyqQuestionSets() {
  const navigate = useNavigate();
  const [questionSets, setQuestionSets] = useState<PyqQuestionSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadQuestionSets = async () => {
    setLoading(true);
    setError("");
    try {
      setQuestionSets(await getPyqQuestionSets());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getPyqQuestionSets()
      .then((loadedSets) => {
        if (active) setQuestionSets(loadedSets);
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

  const filteredSets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return questionSets;
    return questionSets.filter((questionSet) =>
      questionSet.questions.some((question) =>
        [question.title, question.topic, question.subtopic]
          .filter(Boolean)
          .some((value) => value?.toLocaleLowerCase().includes(query)),
      ),
    );
  }, [questionSets, search]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl border bg-muted/50">
            <FileQuestion className="size-5 text-muted-foreground" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Extracted questions</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review and edit question sets generated from past-paper PDFs.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {questionSets.length} question sets ·{" "}
              {questionSets.reduce((total, set) => total + set.questions.length, 0)} questions
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadQuestionSets()} disabled={loading}>
          <RefreshCw className={loading ? "animate-spin" : ""} aria-hidden="true" />
          Refresh
        </Button>
      </header>

      {error && (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium">Question sets</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Open a set to review and edit its questions.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              aria-label="Search extracted questions"
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search questions or topics"
            />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Question set</TableHead>
              <TableHead>Questions</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-36 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="h-28 text-center text-muted-foreground">
                  Loading question sets…
                </TableCell>
              </TableRow>
            ) : filteredSets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center">
                  <p className="font-medium">
                    {search ? "No matching questions" : "No extracted question sets"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {search
                      ? "Try a different title or topic."
                      : "Upload a past-paper PDF from the PYQ tests page to get started."}
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              filteredSets.map((questionSet) => {
                const firstQuestion = questionSet.questions[0];
                const topics = [
                  ...new Set(
                    questionSet.questions
                      .map((question) => question.topic)
                      .filter(Boolean),
                  ),
                ];

                return (
                  <TableRow key={questionSet._id}>
                    <TableCell className="min-w-64">
                      <p className="max-w-xl truncate font-medium">
                        {firstQuestion?.title ?? "Untitled question set"}
                      </p>
                      <p className="mt-1 truncate font-mono text-xs text-muted-foreground">
                        {questionSet._id}
                      </p>
                      {topics.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {topics.slice(0, 3).map((topic) => (
                            <Badge key={topic} variant="secondary">{topic}</Badge>
                          ))}
                          {topics.length > 3 && (
                            <Badge variant="outline">+{topics.length - 3}</Badge>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{questionSet.questions.length}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(questionSet.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/pyq-questions/${questionSet._id}`)}
                        >
                          View & edit
                          <ArrowUpRight aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
