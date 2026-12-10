// Response shapes of the core API, the same ones the web app uses.
import type { Material, Preferences, PublicActivity, SkillCode } from "@langkahbelajar/shared";

export type { Material, SkillCode };

export interface User {
  id: string;
  email: string;
  displayName: string;
}
export interface Child {
  id: string;
  nickname: string;
  isSample: boolean;
  role: "PARENT" | "TEACHER";
  isOwner: boolean;
}
export interface DashboardChild extends Child {
  lastSessionAt: string | null;
  sessionsLast7Days: number;
  skills: { skillCode: SkillCode; currentLevel: number; maxLevel: number; status: "PRACTICING" | "NEXT_STAGE_OFFERED" | "FINAL_STAGE_REACHED" }[];
}
export interface Caregiver {
  id: string;
  displayName: string;
  role: "PARENT" | "TEACHER";
  isOwner: boolean;
  isYou: boolean;
}
export interface SessionStep {
  id: string;
  position: number;
  kind: "START" | "PRACTICE" | "BREAK" | "FINISH";
  status: "PENDING" | "COMPLETED" | "SKIPPED" | "POSTPONED";
  skillCode: SkillCode | null;
  level: number | null;
  attempts: number;
  adaptationReason: string | null;
  activity: PublicActivity | null;
  material: Material | null;
}
export interface LearningSession {
  id: string;
  childId: string;
  type: "PRACTICE" | "STARTER";
  status: "PLANNED" | "IN_PROGRESS" | "PAUSED" | "STOPPED" | "COMPLETED";
  durationMinutes: number;
  profileSnapshot: { preferences: Preferences; targets: SkillCode[] };
  currentStepId: string | null;
  steps: SessionStep[];
}
export interface SkillProgress {
  skillCode: SkillCode;
  isTarget: boolean;
  currentLevel: number;
  maxLevel: number;
  status: "PRACTICING" | "NEXT_STAGE_OFFERED" | "FINAL_STAGE_REACHED";
  independentSessions: number;
  threshold: number;
}
export interface Routine {
  days: number[];
  time: string;
  durationMinutes: 5 | 10 | 15;
  breakMinutes: number;
  remindersEnabled: boolean;
}
export interface IntegrationStatus {
  integration: { reachable: boolean; providers?: { name: string; lastSuccessAt: string | null; lastError: string | null }[] };
  storedItems: { materials: number; activities: number };
}
