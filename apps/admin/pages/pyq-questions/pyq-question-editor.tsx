import { useEffect, useState } from "react";
import axios from "axios";
import { ArrowLeft, LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import {
  getPyqQuestionSet,
  updatePyqQuestionSet,
  type GeneratedPyqQuestion,
  type PyqQuestionSet,
} from "../../handlers/handler";

type EditableQuestion = GeneratedPyqQuestion & { _id?: string };

const emptyQuestion: GeneratedPyqQuestion = {
  title: "",
  description: "",
  questionType: "OPTIONS",
  correctAnswerScore: "4",
  wrongAnswerScore: "-1",
  answerOptions: [],
  correctOption: "",
  topic: "",
  subtopic: "",
};

function toEditableQuestion(
  question: PyqQuestionSet["questions"][number],
): EditableQuestion {
  return {
    title: question.title ?? "",
    description: question.description ?? "",
    questionType: question.questionType ?? "OPTIONS",
    correctAnswerScore: question.correctAnswerScore ?? "4",
    wrongAnswerScore: question.wrongAnswerScore ?? "-1",
    answerOptions: question.answerOptions ?? [],
    correctOption: question.correctOption ?? "",
    topic: question.topic ?? "",
    subtopic: question.subtopic ?? "",
    _id: question._id,
  };
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function PyqQuestionEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [questionSet, setQuestionSet] = useState<PyqQuestionSet | null>(null);
  const [questions, setQuestions] = useState<EditableQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;
    getPyqQuestionSet(id)
      .then((loadedSet) => {
        if (!active) return;
        setQuestionSet(loadedSet);
        setQuestions(loadedSet.questions.map(toEditableQuestion));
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
  }, [id]);

  const updateQuestion = (index: number, patch: Partial<EditableQuestion>) => {
    setQuestions((current) =>
      current.map((question, currentIndex) =>
        currentIndex === index ? { ...question, ...patch } : question,
      ),
    );
  };

  const saveQuestions = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;
    const emptyTitleIndex = questions.findIndex((question) => !question.title.trim());
    if (emptyTitleIndex !== -1) {
      setError(`Add a title to question ${emptyTitleIndex + 1} before saving.`);
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = questions.map(({ _id, ...question }) => ({
        ...question,
        title: question.title.trim(),
        answerOptions: question.answerOptions
          .map((option) => option.trim())
          .filter(Boolean),
      }));
      const updatedSet = await updatePyqQuestionSet(id, payload);
      setQuestionSet(updatedSet);
      setQuestions(updatedSet.questions.map(toEditableQuestion));
      setNotice("Question set saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  if (!id) {
    return <p className="text-sm text-destructive" role="alert">Question set ID is missing.</p>;
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 mb-2"
            onClick={() => navigate("/pyq-questions")}
          >
            <ArrowLeft aria-hidden="true" />
            All question sets
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Edit question set</h1>
          <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
            {id}
          </p>
        </div>
        {!loading && (
          <p className="text-sm text-muted-foreground">
            {questions.length} questions
          </p>
        )}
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
        <p className="text-sm text-muted-foreground" role="status">{notice}</p>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading questions…
        </div>
      ) : questionSet ? (
        <form className="space-y-5" onSubmit={saveQuestions}>
          {questions.map((question, index) => (
            <fieldset key={question._id ?? index} className="space-y-5 rounded-xl border bg-card p-5">
              <legend className="sr-only">Question {index + 1}</legend>
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="font-medium">Question {index + 1}</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() =>
                    setQuestions((current) =>
                      current.filter((_, currentIndex) => currentIndex !== index),
                    )
                  }
                  disabled={saving || questions.length <= 1}
                  aria-label={`Remove question ${index + 1}`}
                >
                  <Trash2 aria-hidden="true" />
                  Remove
                </Button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor={`question-title-${index}`}>Question</Label>
                  <Textarea
                    id={`question-title-${index}`}
                    required
                    rows={2}
                    value={question.title}
                    onChange={(event) => updateQuestion(index, { title: event.target.value })}
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor={`question-description-${index}`}>Description</Label>
                  <Textarea
                    id={`question-description-${index}`}
                    rows={2}
                    value={question.description}
                    onChange={(event) =>
                      updateQuestion(index, { description: event.target.value })
                    }
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`question-type-${index}`}>Question type</Label>
                  <Input
                    id={`question-type-${index}`}
                    value={question.questionType}
                    onChange={(event) =>
                      updateQuestion(index, { questionType: event.target.value })
                    }
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`question-topic-${index}`}>Topic</Label>
                  <Input
                    id={`question-topic-${index}`}
                    value={question.topic}
                    onChange={(event) => updateQuestion(index, { topic: event.target.value })}
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`question-subtopic-${index}`}>Subtopic</Label>
                  <Input
                    id={`question-subtopic-${index}`}
                    value={question.subtopic}
                    onChange={(event) =>
                      updateQuestion(index, { subtopic: event.target.value })
                    }
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`question-answer-options-${index}`}>
                    Answer options
                  </Label>
                  <Textarea
                    id={`question-answer-options-${index}`}
                    rows={3}
                    value={question.answerOptions.join("\n")}
                    onChange={(event) =>
                      updateQuestion(index, {
                        answerOptions: event.target.value.split(/\r?\n/),
                      })
                    }
                    placeholder="One option per line"
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`question-correct-option-${index}`}>
                    Correct option or answer
                  </Label>
                  <Input
                    id={`question-correct-option-${index}`}
                    value={question.correctOption}
                    onChange={(event) =>
                      updateQuestion(index, { correctOption: event.target.value })
                    }
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`question-correct-score-${index}`}>
                    Correct answer score
                  </Label>
                  <Input
                    id={`question-correct-score-${index}`}
                    value={question.correctAnswerScore}
                    onChange={(event) =>
                      updateQuestion(index, { correctAnswerScore: event.target.value })
                    }
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`question-wrong-score-${index}`}>
                    Wrong answer score
                  </Label>
                  <Input
                    id={`question-wrong-score-${index}`}
                    value={question.wrongAnswerScore}
                    onChange={(event) =>
                      updateQuestion(index, { wrongAnswerScore: event.target.value })
                    }
                    disabled={saving}
                  />
                </div>
              </div>
            </fieldset>
          ))}

          <div className="flex flex-col justify-between gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setQuestions((current) => [...current, { ...emptyQuestion }])
              }
              disabled={saving || questions.length >= 100}
            >
              <Plus aria-hidden="true" />
              Add question
            </Button>
            <Button type="submit" disabled={saving || questions.length === 0}>
              {saving ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {saving ? "Saving…" : "Save question set"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border bg-card p-8 text-center">
          <p className="font-medium">Question set not found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            It may have been deleted. Return to the question-set list.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => navigate("/pyq-questions")}
          >
            <ArrowLeft aria-hidden="true" />
            Back to question sets
          </Button>
        </div>
      )}
    </div>
  );
}
