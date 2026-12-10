import { DEFAULT_PREFERENCES, childCreateSchema, loginSchema, registerSchema } from "@langkahbelajar/shared";
import { errorMessage, partnerOf } from "../copy";
import { materialImage, materialText } from "../materialText";
import { ApiError } from "../services/ApiService";
import { countableObjects, graphemes } from "../session/responses";
import { validate } from "../validation";
import { pickIndonesianVoice } from "../voice";

describe("form validation", () => {
  it("rejects an invalid login with Indonesian messages per field", () => {
    const { data, errors } = validate(loginSchema, { email: "bukan-email", password: "" });
    expect(data).toBeUndefined();
    expect(errors.email).toBe("Masukkan alamat email yang valid.");
    expect(errors.password).toBe("Kata sandi minimal 10 karakter.");
  });

  it("requires a name and a password of at least 10 characters to register", () => {
    const { errors } = validate(registerSchema, { displayName: " ", email: "a@example.test", password: "pendek" });
    expect(errors.displayName).toBe("Masukkan nama Anda.");
    expect(errors.password).toBe("Kata sandi minimal 10 karakter.");
    expect(errors.email).toBeUndefined();
  });

  it("requires a nickname and at least one skill for a child profile", () => {
    const { errors } = validate(childCreateSchema, { nickname: "", targets: [], preferences: DEFAULT_PREFERENCES, initialNotes: "" });
    expect(errors.nickname).toBe("Masukkan nama panggilan, maksimal 30 karakter.");
    expect(errors.targets).toBe("Pilih minimal satu kemampuan.");
  });

  it("returns cleaned data when the form is valid", () => {
    const { data } = validate(loginSchema, { email: "Pendamping@Example.Test", password: "sample-password-123" });
    expect(data).toEqual({ email: "pendamping@example.test", password: "sample-password-123" });
  });
});

describe("messages and partner content", () => {
  it("shows a clear message for network, timeout, and unknown errors", () => {
    expect(errorMessage(new ApiError(0, "NETWORK", "x"))).toMatch(/Koneksi terputus/);
    expect(errorMessage(new ApiError(0, "TIMEOUT", "x"))).toMatch(/terlalu lama/);
    expect(errorMessage(new Error("boom"))).toBe("Permintaan belum berhasil. Coba lagi sebentar lagi.");
  });

  it("recognizes which partner group a material came from", () => {
    expect(partnerOf("nusajejak-txt-ubud")).toBe("NusaJejak");
    expect(partnerOf("senandika-vis-jalur-sawah")).toBe("Senandika Sunyi");
    expect(partnerOf("READING-1-m")).toBeNull();
  });

  it("decodes text materials and ignores images", () => {
    expect(materialText("data:text/plain;charset=utf-8,Pura%20di%20Bali")).toBe("Pura di Bali");
    expect(materialText("https://example.test/foto.jpg")).toBeNull();
  });

  it("names the app when loading partner images, which Wikimedia requires", () => {
    const source = materialImage("https://upload.wikimedia.org/wikipedia/commons/ubud.jpg");
    expect(source.uri).toBe("https://upload.wikimedia.org/wikipedia/commons/ubud.jpg");
    expect(source.headers["User-Agent"]).toMatch(/^LangkahBelajar\//);
  });
});

describe("counting pictures", () => {
  it("keeps emoji with their variation selector as one object", () => {
    expect(graphemes("⭐️⭐️🍎")).toEqual(["⭐️", "⭐️", "🍎"]);
  });

  it("counts pictures but not letters or digits", () => {
    expect(countableObjects("🍎🍎 + 🍎")).toEqual(["🍎", "🍎", "+", "🍎"]);
    expect(countableObjects("A B")).toEqual([]);
    expect(countableObjects(undefined)).toEqual([]);
  });
});

describe("device voice for partner texts", () => {
  it("picks an Indonesian voice, preferring one installed on the device", () => {
    const voices = [
      { identifier: "en-us-x-sfg-local", language: "en-US" },
      { identifier: "id-id-x-idd-network", language: "id-ID" },
      { identifier: "id-id-x-idd-local", language: "id-ID" },
    ];
    expect(pickIndonesianVoice(voices)).toBe("id-id-x-idd-local");
    expect(pickIndonesianVoice([{ identifier: "in-legacy", language: "in_ID" }])).toBe("in-legacy");
  });

  it("never falls back to another language", () => {
    expect(pickIndonesianVoice([{ identifier: "en-us-x-sfg-local", language: "en-US" }])).toBeNull();
    expect(pickIndonesianVoice([])).toBeNull();
  });
});
