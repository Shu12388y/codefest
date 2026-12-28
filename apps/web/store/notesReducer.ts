import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { clearAuth } from "./authReducer";

export type NotesPdf = {
  _id: string;
  pdfLink: string;
  createdAt?: string;
  updatedAt?: string;
};

export type NotesFolder = {
  _id: string;
  folderName: string;
  hasFolder: boolean;
  subfolderName?: string;
  files: NotesPdf[];
  createdAt?: string;
  updatedAt?: string;
};

type NotesState = {
  folders: NotesFolder[];
  selectedFolderId: string | null;
  selectedFileId: string | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
};

type ApiResponse = {
  message?: unknown;
  data?: unknown;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

const initialState: NotesState = {
  folders: [],
  selectedFolderId: null,
  selectedFileId: null,
  status: "idle",
  error: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseNotesPdf(value: unknown): NotesPdf | null {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.pdfLink !== "string"
  ) {
    return null;
  }
  return {
    _id: value._id,
    pdfLink: value.pdfLink,
    ...(typeof value.createdAt === "string" ? { createdAt: value.createdAt } : {}),
    ...(typeof value.updatedAt === "string" ? { updatedAt: value.updatedAt } : {}),
  };
}

function parseNotesFolder(value: unknown): NotesFolder | null {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.folderName !== "string" ||
    !Array.isArray(value.files)
  ) {
    return null;
  }

  const files = value.files.map(parseNotesPdf);
  if (files.some((file) => file === null)) return null;
  return {
    _id: value._id,
    folderName: value.folderName,
    hasFolder: typeof value.hasFolder === "boolean" ? value.hasFolder : false,
    ...(typeof value.subfolderName === "string"
      ? { subfolderName: value.subfolderName }
      : {}),
    files: files.filter((file): file is NotesPdf => file !== null),
    ...(typeof value.createdAt === "string" ? { createdAt: value.createdAt } : {}),
    ...(typeof value.updatedAt === "string" ? { updatedAt: value.updatedAt } : {}),
  };
}

function responseMessage(payload: unknown, fallback: string) {
  return isRecord(payload) && typeof payload.message === "string"
    ? payload.message
    : fallback;
}

export const fetchNotes = createAsyncThunk<
  NotesFolder[],
  void,
  { state: { auth: { token: string | null } }; rejectValue: string }
>("notes/fetchAll", async (_, { getState, rejectWithValue }) => {
  const token = getState().auth.token;
  if (!token) return rejectWithValue("Sign in to browse the notes library.");

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1/notes`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (error) {
    return rejectWithValue(
      error instanceof Error
        ? error.message
        : "Unable to reach the notes service.",
    );
  }

  let payload: ApiResponse;
  try {
    const body: unknown = await response.json();
    if (!isRecord(body)) {
      return rejectWithValue("The notes service returned an invalid response.");
    }
    payload = body as ApiResponse;
  } catch {
    return rejectWithValue("The notes service returned an unreadable response.");
  }

  if (!response.ok) {
    return rejectWithValue(
      responseMessage(payload, "Unable to load the notes library."),
    );
  }
  if (!Array.isArray(payload.data)) {
    return rejectWithValue(
      responseMessage(payload, "The notes service returned invalid folder data."),
    );
  }

  const folders = payload.data.map(parseNotesFolder);
  if (folders.some((folder) => folder === null)) {
    return rejectWithValue("The notes service returned invalid folder or PDF data.");
  }
  return folders.filter((folder): folder is NotesFolder => folder !== null);
});

const notesSlice = createSlice({
  name: "notes",
  initialState,
  reducers: {
    selectNotesFolder: (state, action: PayloadAction<string>) => {
      const folder = state.folders.find((item) => item._id === action.payload);
      if (!folder) return;
      state.selectedFolderId = folder._id;
      state.selectedFileId = folder.files[0]?._id ?? null;
    },
    selectNotesPdf: (state, action: PayloadAction<string>) => {
      const folder = state.folders.find(
        (item) => item._id === state.selectedFolderId,
      );
      if (folder?.files.some((file) => file._id === action.payload)) {
        state.selectedFileId = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(clearAuth, () => initialState)
      .addCase(fetchNotes.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchNotes.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.folders = action.payload;
        const selectedFolder = action.payload.find(
          (folder) => folder._id === state.selectedFolderId,
        );
        if (!selectedFolder) {
          state.selectedFolderId = action.payload[0]?._id ?? null;
          state.selectedFileId =
            action.payload[0]?.files[0]?._id ?? null;
          return;
        }

        if (!selectedFolder.files.some((file) => file._id === state.selectedFileId)) {
          state.selectedFileId = selectedFolder.files[0]?._id ?? null;
        }
      })
      .addCase(fetchNotes.rejected, (state, action) => {
        state.status = "failed";
        state.error =
          action.payload || action.error.message || "Unable to load the notes library.";
      });
  },
});

export const { selectNotesFolder, selectNotesPdf } = notesSlice.actions;
export default notesSlice.reducer;
