import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export type AuthUser = {
  id: string;
  firstname: string;
  lastname?: string;
  email: string;
};

export type AuthSession = {
  token: string;
  user: AuthUser;
};

type SignUpInput = {
  firstname: string;
  lastname?: string;
  email: string;
  password: string;
};

type LoginInput = {
  email: string;
  password: string;
};

type AuthApiResponse = {
  message?: string;
  data?: string;
  user?: AuthUser;
};

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

const initialState: AuthState = {
  token: null,
  user: null,
  status: "idle",
  error: null,
};

async function readResponse(response: Response) {
  let payload: AuthApiResponse;
  try {
    payload = (await response.json()) as AuthApiResponse;
  } catch {
    throw new Error("The authentication service returned an unreadable response");
  }
  return payload;
}

export const signUp = createAsyncThunk<
  void,
  SignUpInput,
  { rejectValue: string }
>("auth/signUp", async (input, { rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/api/v1/user-auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const payload = await readResponse(response);
    if (!response.ok) {
      return rejectWithValue(payload.message || "Unable to create your account");
    }
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Unable to reach the authentication service",
    );
  }
});

export const login = createAsyncThunk<
  AuthSession,
  LoginInput,
  { rejectValue: string }
>("auth/login", async (input, { rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/api/v1/user-auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const payload = await readResponse(response);
    if (
      !response.ok ||
      typeof payload.data !== "string" ||
      !payload.user ||
      typeof payload.user.id !== "string" ||
      typeof payload.user.firstname !== "string" ||
      typeof payload.user.email !== "string"
    ) {
      return rejectWithValue(payload.message || "Unable to sign in");
    }

    return { token: payload.data, user: payload.user };
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Unable to reach the authentication service",
    );
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    restoreSession: (state, action: { payload: AuthSession }) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.status = "succeeded";
      state.error = null;
    },
    clearAuth: () => initialState,
    clearAuthFeedback: (state) => {
      state.status = "idle";
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signUp.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(signUp.fulfilled, (state) => {
        state.status = "succeeded";
      })
      .addCase(signUp.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message || "Unable to create your account";
      })
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.status = "succeeded";
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error.message || "Unable to sign in";
      });
  },
});

export const { clearAuth, clearAuthFeedback, restoreSession } = authSlice.actions;
export default authSlice.reducer;
