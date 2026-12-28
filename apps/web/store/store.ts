import { configureStore } from "@reduxjs/toolkit";
import workspaceReducer from "./workspaceReducer";
import quizReducer from "./quizReducer";
import pyqReducer from "./pyqReducer";
import authReducer from "./authReducer";
import notesReducer from "./notesReducer";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    workspace: workspaceReducer,
    quiz: quizReducer,
    pyq: pyqReducer,
    notes: notesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
