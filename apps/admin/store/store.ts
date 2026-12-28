import {configureStore, createListenerMiddleware} from "@reduxjs/toolkit";
import authReducer, {login, logout} from "../reducers/authReducer";
import {AUTH_TOKEN_STORAGE_KEY} from "../utils/auth-storage";
import blogReducer from "../reducers/blogReducer";
import jobReducer from "../reducers/jobReducer";
import analyticsReducer from "../reducers/analyticsReducer";
import questionReducer from "../reducers/questionReducer";
import submissionReducer from "../reducers/submissionReducer";
import notesReducer from "../reducers/notesReducer";

const authPersistence = createListenerMiddleware();

authPersistence.startListening({
    actionCreator: login.fulfilled,
    effect: (action) => {
        if (typeof window !== "undefined") {
            window.sessionStorage.setItem(
                AUTH_TOKEN_STORAGE_KEY,
                action.payload.data,
            );
        }
    },
});

authPersistence.startListening({
    actionCreator: logout,
    effect: () => {
        if (typeof window !== "undefined") {
            window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        }
    },
});

export const store = configureStore({
    reducer:{
        auth: authReducer,
        blogs: blogReducer,
        jobs: jobReducer,
        analytics: analyticsReducer,
        questions: questionReducer,
        submissions: submissionReducer,
        notes: notesReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().prepend(authPersistence.middleware),
});


export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch