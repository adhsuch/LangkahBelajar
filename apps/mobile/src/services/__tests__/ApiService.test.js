jest.mock("expo-secure-store", () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn(async (key) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key, value) => void store.set(key, value)),
    deleteItemAsync: jest.fn(async (key) => void store.delete(key)),
  };
});

import * as SecureStore from "expo-secure-store";
import { API_URL, ApiError, ApiService, loadToken, newIdempotencyKey, request, setUnauthorizedHandler } from "../ApiService";

const reply = (status, body) => Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body) });
const sent = (call = 0) => ({ url: global.fetch.mock.calls[call][0], init: global.fetch.mock.calls[call][1] });

beforeEach(async () => {
  global.fetch = jest.fn();
  global.fetch.mockReturnValueOnce(reply(204));
  await ApiService.logout();
  global.fetch.mockReset();
});

describe("ApiService", () => {
  it("logs in as the mobile client, stores the token securely, and sends it on later calls", async () => {
    global.fetch.mockReturnValueOnce(reply(200, { user: { id: "u1", email: "a@example.test", displayName: "A" }, token: "tok-123" }));
    global.fetch.mockReturnValueOnce(reply(200, { children: [] }));

    const user = await ApiService.login({ email: "a@example.test", password: "sample-password-123" });
    await ApiService.children();

    expect(user.displayName).toBe("A");
    expect(sent(0).url).toBe(`${API_URL}/auth/login`);
    expect(sent(0).init.method).toBe("POST");
    expect(sent(0).init.headers["X-Client"]).toBe("mobile");
    expect(JSON.parse(sent(0).init.body)).toEqual({ email: "a@example.test", password: "sample-password-123" });
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith("lb_session_token", "tok-123");
    expect(sent(1).init.headers.Authorization).toBe("Bearer tok-123");
    expect(await loadToken()).toBe("tok-123");
  });

  it("removes the token on logout even when the server cannot be reached", async () => {
    global.fetch.mockReturnValueOnce(reply(200, { user: { id: "u1", email: "a@example.test", displayName: "A" }, token: "tok-123" }));
    await ApiService.login({ email: "a@example.test", password: "sample-password-123" });
    global.fetch.mockRejectedValueOnce(new TypeError("Network request failed"));

    await expect(ApiService.logout()).rejects.toMatchObject({ code: "NETWORK" });
    expect(await loadToken()).toBeNull();
  });

  it("turns an API error body into an ApiError with its code", async () => {
    global.fetch.mockReturnValueOnce(reply(401, { error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect" } }));
    const error = await ApiService.login({ email: "a@example.test", password: "wrong-password" }).catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(401);
    expect(error.code).toBe("INVALID_CREDENTIALS");
  });

  it("reports a lost connection as NETWORK with status 0", async () => {
    global.fetch.mockRejectedValueOnce(new TypeError("Network request failed"));
    await expect(ApiService.children()).rejects.toMatchObject({ status: 0, code: "NETWORK" });
  });

  it("gives up after the timeout and reports TIMEOUT", async () => {
    global.fetch.mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => init.signal.addEventListener("abort", () => reject(new Error("aborted")))));
    await expect(request("/children", { timeoutMs: 20 })).rejects.toMatchObject({ status: 0, code: "TIMEOUT" });
  });

  it("clears the session and notifies the app when the server says the session ended", async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    global.fetch.mockReturnValueOnce(reply(200, { user: { id: "u1", email: "a@example.test", displayName: "A" }, token: "tok-123" }));
    await ApiService.login({ email: "a@example.test", password: "sample-password-123" });
    global.fetch.mockReturnValueOnce(reply(401, { error: { code: "UNAUTHENTICATED", message: "Please sign in" } }));

    await expect(ApiService.children()).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(await loadToken()).toBeNull();
  });

  it("sends an answer with its idempotency key", async () => {
    global.fetch.mockReturnValueOnce(reply(201, { result: { isCorrect: true } }));
    const key = newIdempotencyKey();
    await ApiService.submitResult("s1", "st1", { answer: { type: "choice", value: "A" }, supportUsed: [] }, key);
    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(sent().url).toBe(`${API_URL}/sessions/s1/steps/st1/results`);
    expect(sent().init.headers["Idempotency-Key"]).toBe(key);
  });

  it("asks the core for partner materials by skill and level", async () => {
    global.fetch.mockReturnValueOnce(reply(200, { materials: [], source: "cache", degraded: true }));
    const result = await ApiService.materials("READING", 2);
    expect(sent().url).toBe(`${API_URL}/materials?skill=READING&level=2`);
    expect(result.degraded).toBe(true);
  });
});
