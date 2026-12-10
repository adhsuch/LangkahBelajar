// Every call from the app to the LangkahBelajar core API goes through this file.
// Partner data (NusaJejak, Senandika Sunyi, Wikipedia) arrives through the core, which calls
// the integration service on Vercel, so the app never holds a partner API key.
import * as SecureStore from "expo-secure-store";

export const API_URL = "https://nex.stei.site/api";
export const WEB_APP_URL = "https://nex.stei.site/api/app/";
const TOKEN_KEY = "lb_session_token";
const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  /**
   * @param {number} status HTTP status, or 0 when the server could not be reached.
   * @param {string} code Error code from the API, or NETWORK / TIMEOUT.
   * @param {string} message
   * @param {{ path: string; message: string }[]} [fields]
   */
  constructor(status, code, message, fields = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

/** @type {string | null} */
let token = null;
/** @type {() => void} */
let onUnauthorized = () => {};

/** AuthContext registers this so an expired session sends the user back to the login screen. */
export function setUnauthorizedHandler(/** @type {() => void} */ handler) {
  onUnauthorized = handler;
}

export async function loadToken() {
  token = await SecureStore.getItemAsync(TOKEN_KEY);
  return token;
}

async function saveToken(/** @type {string | null} */ value) {
  token = value;
  if (value) await SecureStore.setItemAsync(TOKEN_KEY, value);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

/**
 * @template T
 * @param {string} path Path below /api, for example "/children".
 * @param {{ method?: string; body?: unknown; headers?: Record<string, string>; timeoutMs?: number }} [options]
 * @returns {Promise<T>}
 */
export async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? TIMEOUT_MS);
  /** @type {Response} */
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        "X-Client": "mobile",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw controller.signal.aborted ? new ApiError(0, "TIMEOUT", "Request timed out") : new ApiError(0, "NETWORK", "Network error");
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return /** @type {T} */ (undefined);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new ApiError(response.status, data?.error?.code ?? "UNKNOWN", data?.error?.message ?? "Request failed", data?.error?.fields);
    if (error.code === "UNAUTHENTICATED") {
      await saveToken(null);
      onUnauthorized();
    }
    throw error;
  }
  return data;
}

/** Not a secret: it only stops one answer from being recorded twice when a send is retried. */
export function newIdempotencyKey() {
  let key = "";
  for (let i = 0; i < 32; i++) key += Math.floor(Math.random() * 16).toString(16);
  return key;
}

const json = (/** @type {string} */ method, /** @type {unknown} */ body) => ({ method, body });

export const ApiService = {
  // Identity and access
  async login(/** @type {{ email: string; password: string }} */ input) {
    /** @type {{ user: import("../types").User; token: string }} */
    const result = await request("/auth/login", json("POST", input));
    await saveToken(result.token);
    return result.user;
  },
  async register(/** @type {{ email: string; password: string; displayName: string }} */ input) {
    /** @type {{ user: import("../types").User; token: string }} */
    const result = await request("/auth/register", json("POST", input));
    await saveToken(result.token);
    return result.user;
  },
  async logout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      await saveToken(null);
    }
  },
  /** @returns {Promise<{ user: import("../types").User }>} */
  me: () => request("/auth/me"),

  // Learning profile
  /** @returns {Promise<{ children: import("../types").Child[] }>} */
  children: () => request("/children"),
  /** @returns {Promise<{ child: import("../types").Child }>} */
  createChild: (/** @type {unknown} */ input) => request("/children", json("POST", input)),
  /** @returns {Promise<{ caregivers: import("../types").Caregiver[] }>} */
  caregivers: (/** @type {string} */ childId) => request(`/children/${childId}/caregivers`),
  /** @returns {Promise<unknown>} */
  shareChild: (/** @type {string} */ childId, /** @type {{ email: string; role: "PARENT" | "TEACHER" }} */ input) => request(`/children/${childId}/caregivers`, json("POST", input)),
  /** @returns {Promise<void>} */
  removeCaregiver: (/** @type {string} */ childId, /** @type {string} */ caregiverId) => request(`/children/${childId}/caregivers/${caregiverId}`, { method: "DELETE" }),

  // Caregiver support
  /** @returns {Promise<{ children: import("../types").DashboardChild[] }>} */
  dashboard: () => request("/dashboard"),

  // Stepwise learning
  /** @returns {Promise<{ progress: import("../types").SkillProgress[] }>} */
  progress: (/** @type {string} */ childId) => request(`/children/${childId}/progress`),
  /** @returns {Promise<{ progress: import("../types").SkillProgress[] }>} */
  reviewMastery: (/** @type {string} */ childId, /** @type {string} */ skillCode, /** @type {"ADVANCE" | "KEEP_PRACTICING"} */ decision) =>
    request(`/children/${childId}/progress/${skillCode}/review`, json("POST", { decision })),
  /** @returns {Promise<{ routine: import("../types").Routine }>} */
  routine: (/** @type {string} */ childId) => request(`/children/${childId}/routines`),
  /** @returns {Promise<{ session: import("../types").LearningSession | null }>} */
  resumableSession: (/** @type {string} */ childId) => request(`/children/${childId}/sessions/resumable`),
  /** @returns {Promise<{ session: import("../types").LearningSession }>} */
  createSession: (/** @type {string} */ childId, /** @type {number} */ durationMinutes) =>
    request(`/children/${childId}/sessions`, json("POST", { durationMinutes })),
  /** @returns {Promise<{ session: import("../types").LearningSession }>} */
  session: (/** @type {string} */ sessionId) => request(`/sessions/${sessionId}`),
  /** @returns {Promise<{ session: import("../types").LearningSession }>} */
  transition: (/** @type {string} */ sessionId, /** @type {"start" | "pause" | "resume" | "stop"} */ action) =>
    request(`/sessions/${sessionId}/${action}`, { method: "PATCH" }),
  /** @returns {Promise<{ session: import("../types").LearningSession }>} */
  advance: (/** @type {string} */ sessionId, /** @type {string} */ stepId) => request(`/sessions/${sessionId}/steps/${stepId}/advance`, { method: "POST" }),
  /** @returns {Promise<{ result: { isCorrect: boolean } }>} */
  submitResult: (/** @type {string} */ sessionId, /** @type {string} */ stepId, /** @type {unknown} */ body, /** @type {string} */ key) =>
    request(`/sessions/${sessionId}/steps/${stepId}/results`, { method: "POST", body, headers: { "Idempotency-Key": key } }),

  // Partner content through the integration service
  /** @returns {Promise<{ materials: import("../types").Material[]; source: "live" | "cache"; degraded: boolean }>} */
  materials: (/** @type {string} */ skill, /** @type {number} */ level) => request(`/materials?skill=${skill}&level=${level}`),
  /** @returns {Promise<import("../types").IntegrationStatus>} */
  integrationStatus: () => request("/integrations/status"),
};
