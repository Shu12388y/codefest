import { useState } from "react";
import axios from "axios";
import { FileUp, LoaderCircle, Sparkles } from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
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
  extractPyqQuestions,
  type PyqQuestionSet,
} from "../../handlers/handler";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function filenameToTestName(filename: string) {
  return filename.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();
}

export default function PyqPdfImporter({
  onSaved,
}: {
  onSaved: () => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [questionSet, setQuestionSet] = useState<PyqQuestionSet | null>(null);
  const [testName, setTestName] = useState("");
  const [tag, setTag] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectFile = (selected: File | null) => {
    setError("");
    setFile(selected);
    setQuestionSet(null);
    setTestName(selected ? filenameToTestName(selected.name) : "");
    setTag("");
  };

  const extractQuestions = async () => {
    if (!file) {
      setError("Choose a PDF before extracting questions.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Choose a file with a .pdf extension.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("The PDF must be 10 MB or smaller.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const extracted = await extractPyqQuestions(file);
      setQuestionSet(extracted);
      setTag(extracted.questions.find((question) => question.topic)?.topic ?? "");
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  };

  const saveToLibrary = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!questionSet) return;

    const name = testName.trim();
    if (!name) {
      setError("Enter a name for this test.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await createPyqTest({
        name,
        testType: "FREE",
        price: "0",
        isActive: true,
        questions: questionSet._id,
        metaTag: tag.trim(),
        description: "",
      });
      setQuestionSet(null);
      setFile(null);
      setTestName("");
      setTag("");
      await onSaved();
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
            <FileUp className="size-4 text-muted-foreground" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-medium">Import questions from a PDF</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Extract a selectable-text past paper, review the generated questions,
              then add the test to the library.
            </p>
          </div>
        </div>
        <Badge variant="outline">PDF · up to 10 MB</Badge>
      </div>

      <div className="space-y-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="pyq-pdf">Past-paper PDF</Label>
            <Input
              id="pyq-pdf"
              type="file"
              accept=".pdf,application/pdf"
              disabled={uploading || saving}
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
            />
            {file && (
              <p className="truncate text-xs text-muted-foreground">
                {file.name} · {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            )}
          </div>
          <Button
            type="button"
            onClick={() => void extractQuestions()}
            disabled={!file || uploading || saving}
          >
            {uploading ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles aria-hidden="true" />
            )}
            {uploading ? "Extracting…" : "Extract questions"}
          </Button>
        </div>

        {error && (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        )}

        {questionSet && (
          <div className="space-y-4 border-t pt-5">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-medium">Review extracted questions</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Check the prompts and answer keys before saving this test.
                </p>
              </div>
              <Badge variant="secondary">
                {questionSet.questions.length} questions
              </Badge>
            </div>

            <div className="max-h-96 overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Question</TableHead>
                    <TableHead>Choices and answer</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {questionSet.questions.map((question, index) => (
                    <TableRow key={`${question.title}-${index}`}>
                      <TableCell className="align-top text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell className="min-w-64 whitespace-normal align-top">
                        <p className="font-medium">{question.title}</p>
                        {question.description && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {question.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Badge variant="outline">{question.questionType}</Badge>
                          {question.topic && (
                            <Badge variant="secondary">{question.topic}</Badge>
                          )}
                          {question.subtopic && (
                            <Badge variant="outline">{question.subtopic}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="min-w-56 whitespace-normal align-top">
                        {question.answerOptions.length > 0 ? (
                          <ul className="space-y-1">
                            {question.answerOptions.map((option, optionIndex) => (
                              <li
                                key={`${option}-${optionIndex}`}
                                className={
                                  option === question.correctOption
                                    ? "font-medium text-foreground"
                                    : "text-muted-foreground"
                                }
                              >
                                {option === question.correctOption ? "✓ " : ""}
                                {option}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            Open-ended
                          </span>
                        )}
                        {!question.answerOptions.length && question.correctOption && (
                          <p className="mt-1 text-sm">
                            Answer: {question.correctOption}
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <form
              className="grid gap-4 border-t pt-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
              onSubmit={saveToLibrary}
            >
              <div className="space-y-2">
                <Label htmlFor="pyq-import-name">Test name</Label>
                <Input
                  id="pyq-import-name"
                  required
                  maxLength={120}
                  value={testName}
                  onChange={(event) => setTestName(event.target.value)}
                  disabled={saving}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pyq-import-tag">Tag</Label>
                <Input
                  id="pyq-import-tag"
                  value={tag}
                  onChange={(event) => setTag(event.target.value)}
                  placeholder="e.g. Mathematics"
                  disabled={saving}
                />
              </div>
              <Button type="submit" disabled={saving || uploading}>
                {saving && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                {saving ? "Saving…" : "Save to test library"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
