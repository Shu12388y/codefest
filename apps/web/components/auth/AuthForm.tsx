"use client";

import { useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpenCheck, Code2, LoaderCircle } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AppDispatch, RootState } from "@/store/store";
import {
  clearAuthFeedback,
  login,
  signUp,
} from "@/store/authReducer";
import { saveAuthCookie } from "@/lib/auth";

type AuthFormProps = {
  mode: "login" | "signup";
};

export function AuthForm({ mode }: AuthFormProps) {
  const isSignup = mode === "signup";
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { status, error } = useSelector((state: RootState) => state.auth);
  const isLoading = status === "loading";

  useEffect(() => {
    dispatch(clearAuthFeedback());
  }, [dispatch, mode]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    if (isSignup) {
      const result = await dispatch(
        signUp({
          firstname: String(formData.get("firstname") || "").trim(),
          lastname: String(formData.get("lastname") || "").trim() || undefined,
          email,
          password,
        }),
      );
      if (signUp.fulfilled.match(result)) {
        router.replace("/sign-in");
      }
      return;
    }

    const result = await dispatch(login({ email, password }));
    if (login.fulfilled.match(result)) {
      saveAuthCookie(result.payload.token);
      router.replace("/");
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_80px_-40px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-[#10213a] p-10 text-white lg:flex">
          <div className="absolute -right-24 -top-20 h-72 w-72 rounded-full border border-blue-300/15" />
          <div className="absolute -right-10 -top-6 h-44 w-44 rounded-full border border-blue-300/15" />
          <Link href="/" className="relative z-10 inline-flex w-fit items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-sm font-bold tracking-tight">
              CC
            </span>
            <span className="text-sm font-semibold tracking-wide">
              The Code Concept
            </span>
          </Link>

          <div className="relative z-10">
            <p className="max-w-sm text-4xl font-semibold leading-[1.12] tracking-tight">
              Practice with purpose. Progress with proof.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-6 text-blue-100/70">
              Pick a problem, work through the details, and build a habit that
              lasts beyond the next test.
            </p>

            <div className="mt-10 overflow-hidden rounded-xl border border-white/10 bg-[#0b172a] shadow-2xl shadow-black/20">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-blue-100/70">
                  <Code2 className="h-4 w-4 text-sky-300" />
                  two-sum.ts
                </div>
                <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-medium text-emerald-300">
                  practice
                </span>
              </div>
              <pre className="overflow-x-auto px-4 py-5 font-mono text-xs leading-6 text-blue-100/80">
                <code>
                  <span className="text-violet-300">function</span> solve(
                  numbers, target) {"{"}
                  {"\n"}  <span className="text-violet-300">const</span> seen =
                  <span className="text-sky-300"> new Map</span>();
                  {"\n"}
                  {"\n"}  <span className="text-violet-300">for</span> (
                  <span className="text-violet-300">const</span> [i, value]
                  {" "}
                  <span className="text-violet-300">of</span> numbers.entries())
                  {" {"}
                  {"\n"}    <span className="text-slate-400">
                    // Find the complement
                  </span>
                  {"\n"}  {"}"}
                  {"\n"}{"}"}
                </code>
              </pre>
              <div className="flex items-center gap-2 border-t border-white/10 px-4 py-3 text-xs text-blue-100/60">
                <BookOpenCheck className="h-4 w-4 text-emerald-300" />
                One focused session at a time
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-blue-100/45">
            Your next step starts here.
          </p>
        </aside>

        <section className="flex min-h-[620px] flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
          <Link href="/" className="mb-9 inline-flex w-fit items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#10213a] text-xs font-bold text-white">
              CC
            </span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              The Code Concept
            </span>
          </Link>

          <div className="max-w-md">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
              {isSignup ? "Start your practice" : "Welcome back"}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {isSignup ? "Create your account" : "Sign in to continue"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
              {isSignup
                ? "Save your progress and keep your learning in one place."
                : "Your practice space is ready when you are."}
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              {isSignup && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label
                      htmlFor="firstname"
                      className="text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      First name
                    </label>
                    <Input
                      id="firstname"
                      name="firstname"
                      autoComplete="given-name"
                      placeholder="Aarav"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="lastname"
                      className="text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      Last name
                    </label>
                    <Input
                      id="lastname"
                      name="lastname"
                      autoComplete="family-name"
                      placeholder="Sharma"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  placeholder={isSignup ? "At least 8 characters" : "Your password"}
                  minLength={isSignup ? 8 : undefined}
                  required
                />
              </div>

              {error && (
                <p
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                  role="alert"
                  aria-live="polite"
                >
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="h-11 w-full rounded-lg bg-blue-700 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:ring-blue-700"
              >
                {isLoading ? (
                  <>
                    <LoaderCircle className="animate-spin" />
                    {isSignup ? "Creating account..." : "Signing in..."}
                  </>
                ) : (
                  <>
                    {isSignup ? "Create account" : "Sign in"}
                    <ArrowRight className="ml-auto" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-600 dark:text-slate-400">
              {isSignup ? "Already have an account?" : "New to The Code Concept?"}{" "}
              <Link
                href={isSignup ? "/sign-in" : "/signup"}
                className="font-semibold text-blue-700 underline-offset-4 hover:underline dark:text-blue-300"
              >
                {isSignup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </div>

          <p className="mt-12 text-center text-xs text-slate-400">
            By continuing, you agree to use your account responsibly.
          </p>
        </section>
      </div>
    </div>
  );
}
