import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { authHeaders } from "@/lib/auth";

export type PyqTestSummary = {
  _id: string;
  name: string;
  description?: string;
  testType?: string;
  price?: string;
  isActive?: boolean;
  metaTag?: string;
};

export type PyqQuestion = {
  _id?: string;
  title: string;
  description: string;
  questionType: string;
  correctAnswerScore: string;
  wrongAnswerScore: string;
  answerOptions: string[];
  topic: string;
  subtopic: string;
};

export type PyqTest = PyqTestSummary & {
  questions: PyqQuestion[];
};

export type PyqSubmissionResult = {
  correct: number;
  incorrect: number;
  unanswered: number;
  ungraded: number;
  score: number;
  maxScore: number;
};

type PyqState = {
  tests: PyqTestSummary[];
  activeTest: PyqTest | null;
  currentQuestion: number;
  answers: Record<number, string>;
  visitedQuestions: number[];
  markedForReview: number[];
  remainingSeconds: number;
  listStatus: "idle" | "loading" | "succeeded" | "failed";
  testStatus: "idle" | "loading" | "succeeded" | "failed";
  submissionStatus: "idle" | "loading" | "succeeded" | "failed";
  listError: string | null;
  testError: string | null;
  submissionError: string | null;
  result: PyqSubmissionResult | null;
};

type ApiResponse<T> = {
  data?: T;
  message?: string;
};

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
const TEST_DURATION_SECONDS = 3 * 60 * 60;
type ClientAuthState = { auth: { token: string | null } };

const initialState: PyqState = {
  tests: [],
  activeTest: null,
  currentQuestion: 0,
  answers: {},
  visitedQuestions: [],
  markedForReview: [],
  remainingSeconds: TEST_DURATION_SECONDS,
  listStatus: "idle",
  testStatus: "idle",
  submissionStatus: "idle",
  listError: null,
  testError: null,
  submissionError: null,
  result: null,
};

async function requestData<T>(
  path: string,
  token: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: authHeaders(token, init?.headers),
    cache: "no-store",
  });

  let result: ApiResponse<T>;
  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error("The PYQ service returned an unreadable response");
  }

  if (!response.ok || result.data === undefined) {
    throw new Error(result.message || "Unable to load PYQ data");
  }

  return result.data;
}

export const fetchPyqTests = createAsyncThunk<
  PyqTestSummary[],
  void,
  { state: ClientAuthState }
>(
  "pyq/fetchTests",
  async (_, { getState }) => {
    const token = getState().auth.token;
    if (!token) throw new Error("Sign in to browse test series.");
    return requestData<PyqTestSummary[]>("/api/v1/pyq-tests", token);
  },
);

export const fetchPyqTest = createAsyncThunk<
  PyqTest,
  string,
  { state: ClientAuthState }
>(
  "pyq/fetchTest",
  async (id, { getState }) => {
    const token = getState().auth.token;
    if (!token) throw new Error("Sign in to open this test.");
    return requestData<PyqTest>(
      `/api/v1/pyq-tests/${encodeURIComponent(id)}`,
      token,
    );
  },
);

export const submitPyqTest = createAsyncThunk<
  PyqSubmissionResult,
  { id: string; answers: Record<number, string> },
  { state: ClientAuthState }
>(
  "pyq/submitTest",
  async ({ id, answers }, { getState }) => {
    const token = getState().auth.token;
    if (!token) throw new Error("Sign in to submit a test.");
    return requestData<PyqSubmissionResult>(
      `/api/v1/pyq-tests/${encodeURIComponent(id)}/submit`,
      token,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      },
    );
  },
);

const pyqSlice = createSlice({
  name: "pyq",
  initialState,
  reducers: {
    visitQuestion: (state, action: PayloadAction<number>) => {
      if (!state.activeTest || action.payload < 0 || action.payload >= state.activeTest.questions.length) return;
      state.currentQuestion = action.payload;
      if (!state.visitedQuestions.includes(action.payload)) {
        state.visitedQuestions.push(action.payload);
      }
    },
    selectAnswer: (state, action: PayloadAction<{ index: number; answer: string }>) => {
      const { index, answer } = action.payload;
      if (!state.activeTest || index !== state.currentQuestion) return;
      if (answer.trim()) state.answers[index] = answer;
      else delete state.answers[index];
      if (!state.visitedQuestions.includes(index)) state.visitedQuestions.push(index);
    },
    clearAnswer: (state) => {
      delete state.answers[state.currentQuestion];
    },
    toggleReview: (state) => {
      const index = state.currentQuestion;
      if (!state.visitedQuestions.includes(index)) state.visitedQuestions.push(index);
      if (state.markedForReview.includes(index)) {
        state.markedForReview = state.markedForReview.filter((question) => question !== index);
      } else {
        state.markedForReview.push(index);
      }
    },
    tickTimer: (state) => {
      if (state.activeTest && !state.result && state.remainingSeconds > 0) {
        state.remainingSeconds -= 1;
      }
    },
    resetPyqTest: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPyqTests.pending, (state) => {
        state.listStatus = "loading";
        state.listError = null;
      })
      .addCase(fetchPyqTests.fulfilled, (state, action) => {
        state.listStatus = "succeeded";
        state.tests = action.payload;
      })
      .addCase(fetchPyqTests.rejected, (state, action) => {
        state.listStatus = "failed";
        state.listError = action.error.message || "Unable to load PYQ tests";
      })
      .addCase(fetchPyqTest.pending, (state) => {
        state.testStatus = "loading";
        state.testError = null;
        state.submissionError = null;
        state.activeTest = null;
        state.result = null;
      })
      .addCase(fetchPyqTest.fulfilled, (state, action) => {
        state.testStatus = "succeeded";
        state.activeTest = action.payload;
        state.currentQuestion = 0;
        state.answers = {};
        state.visitedQuestions = action.payload.questions.length ? [0] : [];
        state.markedForReview = [];
        state.remainingSeconds = TEST_DURATION_SECONDS;
        state.submissionStatus = "idle";
        state.result = null;
      })
      .addCase(fetchPyqTest.rejected, (state, action) => {
        state.testStatus = "failed";
        state.testError = action.error.message || "Unable to load this PYQ test";
      })
      .addCase(submitPyqTest.pending, (state) => {
        state.submissionStatus = "loading";
        state.submissionError = null;
      })
      .addCase(submitPyqTest.fulfilled, (state, action) => {
        state.submissionStatus = "succeeded";
        state.result = action.payload;
      })
      .addCase(submitPyqTest.rejected, (state, action) => {
        state.submissionStatus = "failed";
        state.submissionError = action.error.message || "Unable to submit this PYQ test";
      });
  },
});

export const {
  visitQuestion,
  selectAnswer,
  clearAnswer,
  toggleReview,
  tickTimer,
  resetPyqTest,
} = pyqSlice.actions;
export default pyqSlice.reducer;
