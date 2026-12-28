"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calculator as CalculatorIcon,
  Check,
  CircleHelp,
  Clock3,
  LoaderCircle,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/store";
import {
  clearAnswer,
  fetchPyqTest,
  selectAnswer,
  submitPyqTest,
  tickTimer,
  toggleReview,
  visitQuestion,
} from "@/store/pyqReducer";
import { ScientificCalculator } from "./ScientificCalculator";

type QuestionStatus = "answered" | "unanswered" | "review" | "answeredReview" | "notVisited";

const statusStyles: Record<QuestionStatus, string> = {
  answered: "border-emerald-700 bg-emerald-700 text-white",
  unanswered: "border-[#cbd4df] bg-white text-slate-700",
  review: "border-amber-500 bg-amber-400 text-[#283244]",
  answeredReview: "border-emerald-700 bg-emerald-700 text-white",
  notVisited: "border-[#cbd4df] bg-[#e8edf2] text-slate-600",
};

function formatTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function getQuestionStatus(
  index: number,
  answers: Record<number, string>,
  visited: number[],
  marked: number[],
): QuestionStatus {
  const answered = Boolean(answers[index]?.trim());
  const forReview = marked.includes(index);
  if (answered && forReview) return "answeredReview";
  if (answered) return "answered";
  if (forReview) return "review";
  if (visited.includes(index)) return "unanswered";
  return "notVisited";
}

export function PyqTestRunner() {
  const params = useParams<{ testId: string }>();
  const testId = params.testId;
  const dispatch = useDispatch<AppDispatch>();
  const token = useSelector((state: RootState) => state.auth.token);
  const pyq = useSelector((state: RootState) => state.pyq);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const test = pyq.activeTest;
  const question = test?.questions[pyq.currentQuestion];

  useEffect(() => {
    if (testId && token) void dispatch(fetchPyqTest(testId));
  }, [dispatch, testId, token]);

  useEffect(() => {
    if (pyq.testStatus !== "succeeded" || pyq.result) return;
    const timer = setInterval(() => dispatch(tickTimer()), 1000);
    return () => clearInterval(timer);
  }, [dispatch, pyq.result, pyq.testStatus]);

  useEffect(() => {
    if (
      pyq.remainingSeconds === 0 &&
      test &&
      pyq.submissionStatus === "idle"
    ) {
      void dispatch(submitPyqTest({ id: test._id, answers: pyq.answers }));
    }
  }, [dispatch, pyq.answers, pyq.remainingSeconds, pyq.submissionStatus, test]);

  const statuses = useMemo(() => {
    if (!test) return [];
    return test.questions.map((_, index) =>
      getQuestionStatus(index, pyq.answers, pyq.visitedQuestions, pyq.markedForReview),
    );
  }, [pyq.answers, pyq.markedForReview, pyq.visitedQuestions, test]);

  const answeredCount = statuses.filter((status) =>
    status === "answered" || status === "answeredReview",
  ).length;
  const reviewCount = statuses.filter((status) =>
    status === "review" || status === "answeredReview",
  ).length;
  const unansweredCount = statuses.filter((status) => status === "unanswered").length;
  const notVisitedCount = statuses.filter((status) => status === "notVisited").length;
  const unansweredOnSubmit = (test?.questions.length ?? 0) - answeredCount;

  function submitAnswers() {
    if (!test || pyq.submissionStatus === "loading") return;
    setConfirmSubmit(false);
    void dispatch(submitPyqTest({ id: test._id, answers: pyq.answers }));
  }

  function markForReviewAndContinue() {
    if (!test) return;
    dispatch(toggleReview());
    if (pyq.currentQuestion < test.questions.length - 1) {
      dispatch(visitQuestion(pyq.currentQuestion + 1));
    }
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#edf2f7] px-4 text-center">
        <section className="max-w-md border border-[#cfd8e3] bg-white p-8">
          <h1 className="text-xl font-bold text-[#13263d]">Sign in to open this paper</h1>
          <Link
            href="/sign-in"
            className="mt-5 inline-flex min-h-10 items-center rounded-md bg-[#1761a0] px-4 text-sm font-semibold text-white hover:bg-[#124e83]"
          >
            Sign in
          </Link>
        </section>
      </main>
    );
  }

  if (pyq.testStatus === "loading" || pyq.testStatus === "idle") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#edf2f7] text-slate-600">
        <div className="flex items-center gap-3 text-sm font-medium">
          <LoaderCircle className="h-5 w-5 animate-spin text-[#1761a0]" />
          Loading your paper
        </div>
      </main>
    );
  }

  if (pyq.testError || !test) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#edf2f7] px-4 text-center">
        <section className="max-w-md border border-[#cfd8e3] bg-white p-8">
          <CircleHelp className="mx-auto h-9 w-9 text-[#1761a0]" />
          <h1 className="mt-4 text-xl font-bold text-[#13263d]">This paper is unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{pyq.testError || "No paper was found for this link."}</p>
          <Link
            href="/gate/pyq"
            className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-md bg-[#1761a0] px-4 text-sm font-semibold text-white hover:bg-[#124e83] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse papers
          </Link>
        </section>
      </main>
    );
  }

  if (pyq.result) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#edf2f7] px-4 py-10">
        <section className="w-full max-w-xl border border-[#cfd8e3] bg-white p-7 shadow-[0_12px_36px_rgba(27,52,79,0.08)] sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center bg-emerald-100 text-emerald-800">
            <Check className="h-6 w-6" />
          </div>
          <p className="mt-6 text-sm font-semibold text-[#1761a0]">Paper submitted</p>
          <h1 className="mt-1 text-2xl font-bold text-[#13263d]">{test.name}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Your responses have been evaluated.</p>
          <div className="mt-7 grid grid-cols-2 gap-px border border-[#d9e1e9] bg-[#d9e1e9] sm:grid-cols-5">
            {[
              ["Score", `${pyq.result.score} / ${pyq.result.maxScore}`],
              ["Correct", String(pyq.result.correct)],
              ["Incorrect", String(pyq.result.incorrect)],
              ["Unanswered", String(pyq.result.unanswered)],
              ["Needs review", String(pyq.result.ungraded)],
            ].map(([label, value]) => (
              <div key={label} className="bg-white p-4">
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-lg font-bold text-[#13263d]">{value}</p>
              </div>
            ))}
          </div>
          <Link
            href="/gate/pyq"
            className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-md bg-[#1761a0] px-5 text-sm font-semibold text-white transition hover:bg-[#124e83] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
          >
            Back to papers
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </section>
      </main>
    );
  }

  if (!question) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#edf2f7] px-4">
        <section className="max-w-md border border-[#cfd8e3] bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-[#13263d]">This paper has no questions</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Choose another paper to begin practice.</p>
          <Link href="/gate/pyq" className="mt-5 inline-flex font-semibold text-[#1761a0] hover:underline">
            Browse papers
          </Link>
        </section>
      </main>
    );
  }

  const currentAnswer = pyq.answers[pyq.currentQuestion] ?? "";
  const isReviewed = pyq.markedForReview.includes(pyq.currentQuestion);
  const isLastQuestion = pyq.currentQuestion === test.questions.length - 1;
  const timeIsLow = pyq.remainingSeconds <= 5 * 60;
  let reviewButtonLabel = "Mark for review";
  if (isReviewed) {
    reviewButtonLabel = isLastQuestion ? "Unmark review" : "Unmark & next";
  } else if (!isLastQuestion) {
    reviewButtonLabel = "Mark for review & next";
  }

  return (
    <main className="min-h-screen bg-[#edf2f7] text-[#15263b]">
      <header className="border-b border-[#d3dce6] bg-white">
        <div className="mx-auto flex min-h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="min-w-0">
            <Link href="/gate/pyq" className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-[#1761a0] hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" />
              PYQ PAPERS
            </Link>
            <h1 className="mt-0.5 truncate text-sm font-bold text-[#13263d] sm:text-base">{test.name}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label={calculatorOpen ? "Close scientific calculator" : "Open scientific calculator"}
              aria-expanded={calculatorOpen}
              aria-controls="pyq-scientific-calculator"
              onClick={() => setCalculatorOpen((open) => !open)}
              className="inline-flex min-h-10 items-center gap-2 border border-[#cbd4df] bg-white px-3 text-sm font-semibold text-[#174b79] transition-colors hover:bg-[#eef5fb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
            >
              <CalculatorIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Calculator</span>
            </button>
            <div className={`flex items-center gap-2 border px-3 py-2 text-sm font-semibold tabular-nums ${timeIsLow ? "border-red-300 bg-red-50 text-red-800" : "border-[#d3dce6] bg-[#f7f9fb] text-[#13263d]"}`}>
              <Clock3 className="h-4 w-4" />
              <span className="hidden text-xs font-medium sm:inline">Time left</span>
              <span aria-live="polite">{formatTime(pyq.remainingSeconds)}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="bg-[#1d2b3b] text-white">
        <div className="mx-auto flex min-h-11 max-w-[1600px] items-center justify-between gap-3 px-4 text-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 font-semibold text-[#a9c9e6]">GATE practice</span>
            <span className="text-slate-500">/</span>
            <span className="truncate">{question.topic || test.metaTag || "Previous-year questions"}</span>
          </div>
          <span className="shrink-0 text-slate-300">Question {pyq.currentQuestion + 1} of {test.questions.length}</span>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1600px] gap-4 px-3 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-5 lg:py-5">
        <section className="flex min-w-0 flex-col border border-[#d3dce6] bg-white shadow-[0_8px_24px_rgba(27,52,79,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e8ee] px-5 py-3 sm:px-7">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
              <span className="font-semibold text-[#13263d]">{question.questionType || "OPTIONS"}</span>
              {question.subtopic && <span className="text-slate-500">{question.subtopic}</span>}
            </div>
            <p className="text-xs text-slate-600">
              Marks: <span className="font-semibold text-emerald-700">+{question.correctAnswerScore}</span>
              <span className="mx-1.5 text-slate-400">|</span>
              Negative: <span className="font-semibold text-red-700">{question.wrongAnswerScore}</span>
            </p>
          </div>

          <article className="min-h-90 flex-1 px-5 py-7 sm:px-8 sm:py-9 lg:px-10">
            <div className="flex items-start gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#eaf2f9] text-sm font-bold text-[#174b79]">
                {pyq.currentQuestion + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="whitespace-pre-wrap text-base font-medium leading-8 text-[#1b2b3d] sm:text-lg">
                  {question.title}
                </h2>
                {question.description && (
                  <p className="mt-4 whitespace-pre-wrap border-l-2 border-[#c7d7e6] pl-4 text-sm leading-7 text-slate-600">
                    {question.description}
                  </p>
                )}

                {question.questionType === "SUBJECTIVE" ? (
                  <label className="mt-8 block max-w-2xl">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">Your answer</span>
                    <textarea
                      value={currentAnswer}
                      onChange={(event) => dispatch(selectAnswer({ index: pyq.currentQuestion, answer: event.target.value }))}
                      rows={5}
                      maxLength={10_000}
                      className="w-full resize-y border border-[#cbd4df] bg-white p-4 text-sm leading-6 text-[#15263b] outline-none focus-visible:border-[#1761a0] focus-visible:ring-2 focus-visible:ring-[#1761a0]/20"
                      aria-label="Your answer"
                    />
                  </label>
                ) : (
                  <fieldset className="mt-8 grid max-w-3xl gap-3">
                    <legend className="sr-only">Choose one answer</legend>
                    {question.answerOptions.map((option, index) => {
                      const choiceLabel = String.fromCharCode(65 + index);
                      const selected = currentAnswer === option;
                      return (
                        <label
                          key={`${index}-${option}`}
                          className={`flex cursor-pointer items-start gap-3 border px-4 py-3.5 text-sm leading-6 transition-colors focus-within:ring-2 focus-within:ring-[#1761a0]/30 ${selected ? "border-[#1761a0] bg-[#eef5fb] text-[#173c61]" : "border-[#dce3ea] bg-white text-slate-700 hover:border-[#9db6cc]"}`}
                        >
                          <input
                            type="radio"
                            name={`pyq-question-${pyq.currentQuestion}`}
                            value={option}
                            checked={selected}
                            onChange={() => dispatch(selectAnswer({ index: pyq.currentQuestion, answer: option }))}
                            className="sr-only"
                          />
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center border text-xs font-bold ${selected ? "border-[#1761a0] bg-[#1761a0] text-white" : "border-[#cbd4df] bg-[#f7f9fb] text-slate-600"}`}>
                            {choiceLabel}
                          </span>
                          <span className="pt-0.5 whitespace-pre-wrap">{option}</span>
                        </label>
                      );
                    })}
                    {question.answerOptions.length === 0 && (
                      <p className="border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                        No answer options were provided for this question.
                      </p>
                    )}
                  </fieldset>
                )}
              </div>
            </div>
          </article>

          {pyq.submissionError && (
            <p role="alert" className="mx-5 mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-7">
              {pyq.submissionError}
            </p>
          )}

          <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#d3dce6] bg-[#f8fafc] px-4 py-3 sm:px-6">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={markForReviewAndContinue}
                className={`inline-flex min-h-10 items-center gap-2 border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0] sm:px-4 sm:text-sm ${isReviewed ? "border-amber-400 bg-amber-100 text-amber-950" : "border-[#cbd4df] bg-white text-slate-700 hover:bg-slate-50"}`}
              >
                <CircleHelp className="h-4 w-4" />
                {reviewButtonLabel}
              </button>
              <button
                type="button"
                onClick={() => dispatch(clearAnswer())}
                disabled={!currentAnswer}
                className="inline-flex min-h-10 items-center gap-2 border border-[#cbd4df] bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0] sm:px-4 sm:text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear response
              </button>
            </div>
            <div className="flex w-full justify-between gap-2 sm:w-auto sm:justify-end">
              <button
                type="button"
                disabled={pyq.currentQuestion === 0}
                onClick={() => dispatch(visitQuestion(pyq.currentQuestion - 1))}
                className="min-h-10 border border-[#cbd4df] bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
              >
                Previous
              </button>
              {pyq.currentQuestion < test.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => dispatch(visitQuestion(pyq.currentQuestion + 1))}
                  className="inline-flex min-h-10 items-center gap-2 bg-[#1761a0] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#124e83] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
                >
                  Save &amp; next
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  disabled={pyq.submissionStatus === "loading"}
                  className="inline-flex min-h-10 items-center gap-2 bg-[#1761a0] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#124e83] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
                >
                  {pyq.submissionStatus === "loading" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Submit paper
                </button>
              )}
            </div>
          </footer>
        </section>

        <aside className="border border-[#d3dce6] bg-white shadow-[0_8px_24px_rgba(27,52,79,0.05)] lg:sticky lg:top-5 lg:self-start">
          <div className="border-b border-[#e3e8ee] px-5 py-4">
            <p className="text-sm font-bold text-[#13263d]">Question palette</p>
            <p className="mt-1 text-xs text-slate-500">Select a number to move through the paper.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 px-5 py-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-2"><i className="h-3 w-3 bg-emerald-700" />Answered <b>{answeredCount}</b></span>
            <span className="flex items-center gap-2"><i className="h-3 w-3 border border-[#cbd4df] bg-white" />Not answered <b>{unansweredCount}</b></span>
            <span className="flex items-center gap-2"><i className="h-3 w-3 bg-amber-400" />Review <b>{reviewCount}</b></span>
            <span className="flex items-center gap-2"><i className="h-3 w-3 bg-[#e8edf2]" />Not visited <b>{notVisitedCount}</b></span>
          </div>
          <div className="border-t border-[#e3e8ee] px-5 py-5">
            <div className="grid grid-cols-5 gap-2">
              {statuses.map((status, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Question ${index + 1}, ${status === "answeredReview" ? "answered and marked for review" : status === "review" ? "marked for review" : status === "unanswered" ? "not answered" : status === "answered" ? "answered" : "not visited"}`}
                  aria-current={index === pyq.currentQuestion ? "step" : undefined}
                  onClick={() => dispatch(visitQuestion(index))}
                  className={`relative flex aspect-square items-center justify-center border text-xs font-bold tabular-nums transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0] ${statusStyles[status]} ${index === pyq.currentQuestion ? "ring-2 ring-[#1761a0] ring-offset-2" : ""}`}
                >
                  {index + 1}
                  {status === "answeredReview" && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border border-white bg-amber-400" />}
                </button>
              ))}
            </div>
          </div>
          <div className="border-t border-[#e3e8ee] bg-[#f8fafc] p-5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Answered</span>
              <span className="font-semibold text-[#13263d]">{answeredCount} / {test.questions.length}</span>
            </div>
            <div className="mt-2 h-1.5 bg-[#dbe3eb]">
              <div className="h-full bg-emerald-700 transition-[width]" style={{ width: `${test.questions.length ? (answeredCount / test.questions.length) * 100 : 0}%` }} />
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              disabled={pyq.submissionStatus === "loading"}
              className="mt-5 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-[#1761a0] bg-white px-4 text-sm font-semibold text-[#174b79] transition-colors hover:bg-[#eef5fb] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
            >
              {pyq.submissionStatus === "loading" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit paper
            </button>
          </div>
        </aside>
      </div>

      {confirmSubmit && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-[#14263a]/55 p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-title"
            className="w-full max-w-md border border-[#d3dce6] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="submit-title" className="text-lg font-bold text-[#13263d]">Submit this paper?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {unansweredOnSubmit > 0
                    ? `${unansweredOnSubmit} question${unansweredOnSubmit === 1 ? " is" : "s are"} unanswered. You can return to the paper or submit now.`
                    : "Your responses are ready to be evaluated."}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close submission confirmation"
                onClick={() => setConfirmSubmit(false)}
                className="p-1 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#1761a0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="min-h-10 border border-[#cbd4df] px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
              >
                Return to paper
              </button>
              <button
                type="button"
                onClick={submitAnswers}
                disabled={pyq.submissionStatus === "loading"}
                className="inline-flex min-h-10 items-center gap-2 bg-[#1761a0] px-4 text-sm font-semibold text-white hover:bg-[#124e83] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
              >
                {pyq.submissionStatus === "loading" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Confirm submit
              </button>
            </div>
          </section>
        </div>
      )}
      {calculatorOpen && (
        <div id="pyq-scientific-calculator">
          <ScientificCalculator onClose={() => setCalculatorOpen(false)} />
        </div>
      )}
    </main>
  );
}
