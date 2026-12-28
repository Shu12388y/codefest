"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpenCheck, LoaderCircle, RefreshCw } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/store";
import { fetchPyqTests } from "@/store/pyqReducer";

export function PyqTestCatalog() {
  const dispatch = useDispatch<AppDispatch>();
  const token = useSelector((state: RootState) => state.auth.token);
  const { tests, listStatus, listError } = useSelector((state: RootState) => state.pyq);

  useEffect(() => {
    if (token && listStatus === "idle") void dispatch(fetchPyqTests());
  }, [dispatch, listStatus, token]);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#edf2f7] text-[#15263b]">
      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8 lg:py-12">
        <Link
          href="/gate"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#163b69] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          GATE preparation
        </Link>

        <header className="mt-7 flex flex-col justify-between gap-6 border-b border-[#cfd8e3] pb-7 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#1761a0]">Previous-year questions</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#13263d] sm:text-4xl">
              Practice the papers that shaped the exam.
            </h1>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Choose a paper to enter a timed exam workspace. Your answers stay with you until you submit.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start rounded-xl border border-[#cfd8e3] bg-white px-4 py-3 text-sm font-medium text-slate-600 shadow-sm sm:self-auto">
            <BookOpenCheck className="h-5 w-5 text-[#1761a0]" />
            <span>{tests.length} {tests.length === 1 ? "paper" : "papers"} available</span>
          </div>
        </header>

        {listStatus === "loading" && (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm font-medium text-slate-600">
            <LoaderCircle className="h-5 w-5 animate-spin text-[#1761a0]" />
            Loading available papers
          </div>
        )}

        {listStatus === "failed" && (
          <section className="mt-8 flex flex-col items-start gap-4 border border-red-200 bg-red-50 p-5 text-red-900 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">Papers could not be loaded</h2>
              <p className="mt-1 text-sm text-red-800">{listError}</p>
            </div>
            <button
              type="button"
              onClick={() => void dispatch(fetchPyqTests())}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#163b69] px-4 text-sm font-semibold text-white transition hover:bg-[#204d80] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163b69]"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </section>
        )}

        {!token && (
          <section className="mt-8 border border-[#cfd8e3] bg-white px-6 py-10 text-center">
            <h2 className="text-lg font-semibold">Sign in to browse test papers</h2>
            <p className="mt-2 text-sm text-slate-600">
              Your account is required to open and submit a practice paper.
            </p>
            <Link
              href="/sign-in"
              className="mt-4 inline-flex min-h-10 items-center rounded-md bg-[#1761a0] px-4 text-sm font-semibold text-white hover:bg-[#124e83]"
            >
              Sign in
            </Link>
          </section>
        )}

        {listStatus === "succeeded" && tests.length === 0 && (
          <section className="mt-8 border border-[#cfd8e3] bg-white px-6 py-14 text-center">
            <BookOpenCheck className="mx-auto h-9 w-9 text-[#1761a0]" />
            <h2 className="mt-4 text-lg font-semibold">No papers are available yet</h2>
            <p className="mt-2 text-sm text-slate-600">Check back after a paper has been published.</p>
          </section>
        )}

        {tests.length > 0 && (
          <section aria-label="Available PYQ papers" className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {tests.map((test) => (
              <article
                key={test._id}
                className="flex min-h-64 flex-col border border-[#cfd8e3] bg-white p-6 shadow-[0_8px_24px_rgba(27,52,79,0.06)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="inline-flex min-h-7 items-center border-l-2 border-[#1761a0] bg-[#edf5fb] px-3 text-xs font-semibold text-[#174b79]">
                    {test.metaTag || test.testType || "PYQ paper"}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {test.price && test.price !== "0" ? `₹${test.price}` : "Free"}
                  </span>
                </div>
                <h2 className="mt-5 text-xl font-bold leading-snug text-[#13263d]">{test.name}</h2>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                  {test.description || "A previous-year question set for focused GATE practice."}
                </p>
                <div className="mt-auto flex items-center justify-between border-t border-[#e4e9ef] pt-5">
                  <span className="text-xs font-medium text-slate-500">Timed practice</span>
                  <Link
                    href={`/gate/pyq/${encodeURIComponent(test._id)}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#1761a0] px-4 text-sm font-semibold text-white transition hover:bg-[#124e83] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1761a0]"
                  >
                    Start paper
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
