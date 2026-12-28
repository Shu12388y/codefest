"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Code2, ListFilter, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { DsaQuestion } from "@/lib/dsaQuestions";

type DsaQuestionListProps = { questions: DsaQuestion[] };
const QUESTIONS_PER_PAGE = 10;

function questionHref(id: string) {
  return `/dsa-sheets/questions/${encodeURIComponent(id)}`;
}

export function DsaQuestionList({ questions }: DsaQuestionListProps) {
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("All");
  const [page, setPage] = useState(1);
  const tags = useMemo(
    () => Array.from(new Set(questions.flatMap((question) => question.tags.split(",").map((tag) => tag.trim()).filter(Boolean)))),
    [questions],
  );
  const filteredQuestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return questions.filter((question) => {
      const questionTags = question.tags.split(",").map((tag) => tag.trim());
      const matchesTag = activeTag === "All" || questionTags.includes(activeTag);
      const matchesSearch = !query || `${question.title} ${question.description} ${question.tags}`.toLowerCase().includes(query);
      return matchesTag && matchesSearch;
    });
  }, [activeTag, questions, search]);
  const pageCount = Math.max(1, Math.ceil(filteredQuestions.length / QUESTIONS_PER_PAGE));
  const visibleQuestions = filteredQuestions.slice((page - 1) * QUESTIONS_PER_PAGE, page * QUESTIONS_PER_PAGE);

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function updateTag(value: string) {
    setActiveTag(value);
    setPage(1);
  }

  return (
    <main className="min-h-screen bg-slate-50/70 dark:bg-slate-950/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <header className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 dark:border-slate-800 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-600 dark:text-primary-400">DSA Sheet</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-4xl">Practice like you mean it.</h1>
            <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-400">A focused set of coding problems to build patterns, speed, and interview confidence.</p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"><span className="block text-xl font-bold text-slate-950 dark:text-slate-50">{questions.length}</span>Problems</div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"><span className="block text-xl font-bold text-emerald-600">0</span>Solved</div>
          </div>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-2">
              <p className="mb-3 flex items-center gap-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400"><ListFilter className="h-3.5 w-3.5" />Study plan</p>
              <button type="button" onClick={() => updateTag("All")} className={`flex w-full justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium ${activeTag === "All" ? "bg-primary-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"}`}><span>All problems</span><span>{questions.length}</span></button>
              {tags.map((tag) => {
                const count = questions.filter((question) => question.tags.split(",").map((item) => item.trim()).includes(tag)).length;
                return <button key={tag} type="button" onClick={() => updateTag(tag)} className={`flex w-full justify-between rounded-lg px-3 py-2.5 text-left text-sm ${activeTag === tag ? "bg-primary-600 font-medium text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"}`}><span>{tag}</span><span>{count}</span></button>;
              })}
            </div>
          </aside>

          <section>
            <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div><h2 className="text-lg font-semibold text-slate-950 dark:text-slate-50">{activeTag === "All" ? "All problems" : activeTag}</h2><p className="mt-1 text-sm text-slate-500">{filteredQuestions.length} problems found</p></div>
              <div className="flex w-full gap-2 sm:max-w-sm">
                <select aria-label="Filter by topic" value={activeTag} onChange={(event) => updateTag(event.target.value)} className="max-w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 lg:hidden">
                  <option value="All">All topics</option>
                  {tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                </select>
                <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-900">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="sr-only">Search problems</span>
                  <input value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Search problems" className="min-w-0 flex-1 bg-transparent text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100" />
                </label>
              </div>
            </div>
            <div className="space-y-3">
              {visibleQuestions.map((question, index) => (
                <Link key={question._id || question.title} href={questionHref(question._id)} className="group block">
                  <Card className="border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary-200 group-hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:group-hover:border-primary-800 sm:p-6">
                    <div className="flex items-start gap-4">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400"><Code2 className="h-4 w-4" /></div>
                      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-medium text-slate-400">{String((page - 1) * QUESTIONS_PER_PAGE + index + 1).padStart(2, "0")}</span><h3 className="font-semibold text-slate-900 group-hover:text-primary-600 dark:text-slate-100 dark:group-hover:text-primary-400">{question.title}</h3>{page === 1 && index === 0 && <Badge variant="secondary">Easy start</Badge>}</div><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{question.description}</p><div className="mt-4 flex flex-wrap gap-2">{question.tags.split(",").map((tag) => <Badge key={tag} variant="outline">{tag.trim()}</Badge>)}</div></div>
                      <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-primary-500" />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
            {visibleQuestions.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-700">No problems match these filters.</p>}
            {pageCount > 1 && <nav aria-label="Problem pages" className="mt-6 flex items-center justify-between">
              <button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"><ChevronLeft className="h-4 w-4" />Previous</button>
              <span className="text-sm text-slate-500">Page {page} of {pageCount}</span>
              <button type="button" disabled={page === pageCount} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300">Next<ChevronRight className="h-4 w-4" /></button>
            </nav>}
            <p className="mt-5 flex items-center gap-2 text-xs text-slate-400"><CheckCircle2 className="h-4 w-4" />New problems will appear here as you add them from the admin panel.</p>
          </section>
        </div>
      </div>
    </main>
  );
}