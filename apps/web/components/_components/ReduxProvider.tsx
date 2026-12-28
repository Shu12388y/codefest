"use client";

import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { store } from "@/store/store";
import { clearAuth, restoreSession } from "@/store/authReducer";
import { useDispatch, useSelector } from "react-redux";
import type { AuthSession } from "@/store/authReducer";
import type { RootState } from "@/store/store";
import { clearAuthCookie, saveAuthCookie } from "@/lib/auth";

const SESSION_STORAGE_KEY = "code-concept-auth";

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<AuthSession>;
  return (
    typeof session.token === "string" &&
    typeof session.user === "object" &&
    session.user !== null &&
    typeof session.user.id === "string" &&
    typeof session.user.firstname === "string" &&
    typeof session.user.email === "string"
  );
}

function AuthPersistence({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state: RootState) => state.auth);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedSession = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (savedSession) {
        const parsed: unknown = JSON.parse(savedSession);
        if (isAuthSession(parsed)) {
          dispatch(restoreSession(parsed));
        } else {
          window.localStorage.removeItem(SESSION_STORAGE_KEY);
          dispatch(clearAuth());
        }
      }
    } catch (error) {
      console.error("Unable to restore the saved login session", error);
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      dispatch(clearAuth());
    } finally {
      setHydrated(true);
    }
  }, [dispatch]);

  useEffect(() => {
    if (!hydrated) return;
    if (token && user) {
      window.localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ token, user }),
      );
      saveAuthCookie(token);
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      clearAuthCookie();
    }
  }, [hydrated, token, user]);

  return children;
}

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AuthPersistence>{children}</AuthPersistence>
    </Provider>
  );
}
