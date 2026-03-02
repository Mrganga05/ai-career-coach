import axios from "axios";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const client = axios.create({
  baseURL: API_BASE,
  timeout: 8000,
});

// ── Request interceptor: inject JWT token ────────────────────────────────────
client.interceptors.request.use(
  (config) => {
    // Only access localStorage in the browser (not during SSR)
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle 401 globally ────────────────────────────────
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== "undefined" &&
      error?.response?.status === 401
    ) {
      // Token is missing, expired, or invalid — clear it and send to login
      localStorage.removeItem("token");
      // Only redirect if not already on an auth page (prevents redirect loops)
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/register") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const api = {
  /**
   * Login — backend expects OAuth2 form-data (username + password)
   * Returns: { access_token, token_type }
   */
  async login(email: string, password: string) {
    const body = new URLSearchParams();
    body.append("username", email);
    body.append("password", password);
    const res = await client.post("/auth/login", body, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    return res.data; // { access_token, token_type }
  },

  /**
   * Register — sends JSON body matching UserCreate schema
   * Returns: UserRead (id, email, full_name, role, created_at)
   */
  async register(
    email: string,
    password: string,
    fullName: string,
    role: string = "candidate"
  ) {
    const res = await client.post("/auth/register", {
      email,
      password,      // backend accepts plain-text and hashes it
      full_name: fullName,
      role,
    });
    return res.data; // UserRead
  },

  /**
   * Get the currently logged-in user from the backend.
   * Token is injected automatically by the request interceptor.
   * Returns: UserRead (id, email, full_name, role, created_at)
   */
  async getMe() {
    const res = await client.get("/users/me");
    return res.data;
  },

  // ── Resume ─────────────────────────────────────────────────────────────────
  async parseResume(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const res = await client.post("/resume/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  async getMyResume() {
    const res = await client.get("/resume/me");
    return res.data;
  },

  async getMyResumes() {
    const res = await client.get("/resume/all");
    return res.data; // { resumes: [...], count: number }
  },

  // ── Jobs / Recommendations ─────────────────────────────────────────────────
  async getRecommendations(email: string, top_k = 5) {
    const res = await client.get(`/recommend/${email}?top_k=${top_k}`);
    return res.data;
  },

  async getJobs() {
    const res = await client.get("/jobs/");
    return res.data;
  },

  async getSkillGapAnalysis() {
    const res = await client.get("/analysis/market-gap");
    return res.data;
  },

  // ── Interview Coach ────────────────────────────────────────────────────────
  async startInterview(role: string, description: string = "") {
    const res = await client.post("/interview/start", { role, description });
    return res.data;
  },

  async getInterviewFeedback(question: string, answer: string, role: string) {
    const res = await client.post("/interview/feedback", {
      question,
      answer,
      role,
    });
    return res.data;
  },
};

// Backwards-compat alias used by older components
export const authService = api;
