import axios from "axios";
import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  createNotesFolder as createFolderRequest,
  deleteNotesFile as deleteFileRequest,
  deleteNotesFolder as deleteFolderRequest,
  getNotesFiles,
  getNotesFolders,
  replaceNotesFile as replaceFileRequest,
  updateNotesFolder as updateFolderRequest,
  uploadNotesFiles as uploadFilesRequest,
  type NotesFile,
  type NotesFolder,
  type NotesFolderPayload,
} from "../handlers/handler";

type NotesState = {
  folders: NotesFolder[];
  files: NotesFile[];
  selectedFolderId: string | null;
  foldersLoading: boolean;
  filesLoading: boolean;
  savingFolder: boolean;
  deletingFolderId: string | null;
  uploadingFiles: boolean;
  mutatingFileId: string | null;
  foldersError: string | null;
  filesError: string | null;
  mutationError: string | null;
};

type ApiErrorResponse = {
  message?: string;
};

const initialState: NotesState = {
  folders: [],
  files: [],
  selectedFolderId: null,
  foldersLoading: false,
  filesLoading: false,
  savingFolder: false,
  deletingFolderId: null,
  uploadingFiles: false,
  mutatingFileId: null,
  foldersError: null,
  filesError: null,
  mutationError: null,
};

function errorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export const fetchNotesFolders = createAsyncThunk<
  NotesFolder[],
  void,
  { rejectValue: string }
>("notes/fetchFolders", async (_, { rejectWithValue }) => {
  try {
    return await getNotesFolders();
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to load notes folders."));
  }
});

export const createNotesFolder = createAsyncThunk<
  NotesFolder,
  NotesFolderPayload,
  { rejectValue: string }
>("notes/createFolder", async (payload, { rejectWithValue }) => {
  try {
    return await createFolderRequest(payload);
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to create the folder."));
  }
});

export const editNotesFolder = createAsyncThunk<
  NotesFolder,
  { id: string; payload: Partial<NotesFolderPayload> },
  { rejectValue: string }
>("notes/updateFolder", async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await updateFolderRequest(id, payload);
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to update the folder."));
  }
});

export const removeNotesFolder = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("notes/deleteFolder", async (id, { rejectWithValue }) => {
  try {
    return await deleteFolderRequest(id);
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to delete the folder."));
  }
});

export const selectNotesFolderFiles = createAsyncThunk<
  NotesFile[],
  string,
  { rejectValue: string }
>("notes/fetchFolderFiles", async (folderId, { rejectWithValue }) => {
  try {
    return await getNotesFiles(folderId);
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to load files in this folder."));
  }
});

export const uploadNotesFiles = createAsyncThunk<
  NotesFile[],
  { folderId: string; files: File[] },
  { rejectValue: string }
>("notes/uploadFiles", async ({ folderId, files }, { rejectWithValue }) => {
  try {
    return await uploadFilesRequest(folderId, files);
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to upload the selected PDFs."));
  }
});

export const replaceNotesFile = createAsyncThunk<
  NotesFile,
  { folderId: string; id: string; file: File },
  { rejectValue: string }
>("notes/replaceFile", async ({ id, file }, { rejectWithValue }) => {
  try {
    return await replaceFileRequest(id, file);
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to replace this PDF."));
  }
});

export const removeNotesFile = createAsyncThunk<
  { folderId: string; id: string },
  { folderId: string; id: string },
  { rejectValue: string }
>("notes/deleteFile", async ({ folderId, id }, { rejectWithValue }) => {
  try {
    await deleteFileRequest(id);
    return { folderId, id };
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Unable to delete this PDF."));
  }
});

const notesSlice = createSlice({
  name: "notes",
  initialState,
  reducers: {
    selectNotesFolder: (state, action: PayloadAction<string | null>) => {
      state.selectedFolderId = action.payload;
      state.files = [];
      state.filesLoading = false;
      state.filesError = null;
      state.mutationError = null;
    },
    clearNotesMutationError: (state) => {
      state.mutationError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotesFolders.pending, (state) => {
        state.foldersLoading = true;
        state.foldersError = null;
      })
      .addCase(fetchNotesFolders.fulfilled, (state, action) => {
        state.foldersLoading = false;
        state.folders = action.payload;
        if (
          state.selectedFolderId &&
          !action.payload.some((folder) => folder._id === state.selectedFolderId)
        ) {
          state.selectedFolderId = null;
          state.files = [];
        }
      })
      .addCase(fetchNotesFolders.rejected, (state, action) => {
        state.foldersLoading = false;
        state.foldersError =
          action.payload || action.error.message || "Unable to load notes folders.";
      })
      .addCase(createNotesFolder.pending, (state) => {
        state.savingFolder = true;
        state.mutationError = null;
      })
      .addCase(createNotesFolder.fulfilled, (state, action) => {
        state.savingFolder = false;
        state.folders.unshift(action.payload);
      })
      .addCase(createNotesFolder.rejected, (state, action) => {
        state.savingFolder = false;
        state.mutationError =
          action.payload || action.error.message || "Unable to create the folder.";
      })
      .addCase(editNotesFolder.pending, (state) => {
        state.savingFolder = true;
        state.mutationError = null;
      })
      .addCase(editNotesFolder.fulfilled, (state, action) => {
        state.savingFolder = false;
        state.folders = state.folders.map((folder) =>
          folder._id === action.payload._id ? action.payload : folder,
        );
      })
      .addCase(editNotesFolder.rejected, (state, action) => {
        state.savingFolder = false;
        state.mutationError =
          action.payload || action.error.message || "Unable to update the folder.";
      })
      .addCase(removeNotesFolder.pending, (state, action) => {
        state.deletingFolderId = action.meta.arg;
        state.mutationError = null;
      })
      .addCase(removeNotesFolder.fulfilled, (state, action) => {
        state.deletingFolderId = null;
        state.folders = state.folders.filter((folder) => folder._id !== action.payload);
        if (state.selectedFolderId === action.payload) {
          state.selectedFolderId = null;
          state.files = [];
        }
      })
      .addCase(removeNotesFolder.rejected, (state, action) => {
        state.deletingFolderId = null;
        state.mutationError =
          action.payload || action.error.message || "Unable to delete the folder.";
      })
      .addCase(selectNotesFolderFiles.pending, (state, action) => {
        if (state.selectedFolderId === action.meta.arg) {
          state.filesLoading = true;
          state.filesError = null;
        }
      })
      .addCase(selectNotesFolderFiles.fulfilled, (state, action) => {
        if (state.selectedFolderId === action.meta.arg) {
          state.files = action.payload;
          state.filesLoading = false;
          state.filesError = null;
        }
      })
      .addCase(selectNotesFolderFiles.rejected, (state, action) => {
        if (state.selectedFolderId === action.meta.arg) {
          state.filesLoading = false;
          state.filesError =
            action.payload || action.error.message || "Unable to load files in this folder.";
        }
      })
      .addCase(uploadNotesFiles.pending, (state) => {
        state.uploadingFiles = true;
        state.mutationError = null;
      })
      .addCase(uploadNotesFiles.fulfilled, (state, action) => {
        state.uploadingFiles = false;
        if (state.selectedFolderId === action.meta.arg.folderId) {
          state.files = [...action.payload, ...state.files];
        }
      })
      .addCase(uploadNotesFiles.rejected, (state, action) => {
        state.uploadingFiles = false;
        state.mutationError =
          action.payload || action.error.message || "Unable to upload the selected PDFs.";
      })
      .addCase(replaceNotesFile.pending, (state, action) => {
        state.mutatingFileId = action.meta.arg.id;
        state.mutationError = null;
      })
      .addCase(replaceNotesFile.fulfilled, (state, action) => {
        state.mutatingFileId = null;
        if (state.selectedFolderId === action.meta.arg.folderId) {
          state.files = state.files.map((file) =>
            file._id === action.payload._id ? action.payload : file,
          );
        }
      })
      .addCase(replaceNotesFile.rejected, (state, action) => {
        state.mutatingFileId = null;
        state.mutationError =
          action.payload || action.error.message || "Unable to replace this PDF.";
      })
      .addCase(removeNotesFile.pending, (state, action) => {
        state.mutatingFileId = action.meta.arg.id;
        state.mutationError = null;
      })
      .addCase(removeNotesFile.fulfilled, (state, action) => {
        state.mutatingFileId = null;
        if (state.selectedFolderId === action.payload.folderId) {
          state.files = state.files.filter((file) => file._id !== action.payload.id);
        }
      })
      .addCase(removeNotesFile.rejected, (state, action) => {
        state.mutatingFileId = null;
        state.mutationError =
          action.payload || action.error.message || "Unable to delete this PDF.";
      });
  },
});

export const { clearNotesMutationError, selectNotesFolder } = notesSlice.actions;
export default notesSlice.reducer;
