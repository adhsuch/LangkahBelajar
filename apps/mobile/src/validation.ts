import type { z } from "zod";
import { FIELD_MESSAGES } from "./copy";

/** Validates with the same Zod schema the API uses, and returns one Indonesian message per field. */
export function validate<S extends z.ZodType>(schema: S, value: unknown): { data?: z.output<S>; errors: Record<string, string> } {
  const parsed = schema.safeParse(value);
  if (parsed.success) return { data: parsed.data, errors: {} };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= FIELD_MESSAGES[field] ?? "Periksa isian ini.";
  }
  return { errors };
}
