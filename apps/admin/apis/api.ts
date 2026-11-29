import axios from "axios";
import { getStoredAuthToken } from "../utils/auth-storage";

export const api = axios.create({
    baseURL:
        (import.meta as ImportMeta & { env?: { VITE_API_URL?: string } }).env
            ?.VITE_API_URL || "http://localhost:4000",
});

api.interceptors.request.use((config) => {
    const token = getStoredAuthToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});