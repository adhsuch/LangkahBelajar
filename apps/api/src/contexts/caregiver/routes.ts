import { SKILLS, noteCreateSchema, reportQuerySchema, routineUpdateSchema, skillCodeSchema, type SkillCode } from "@langkahbelajar/shared";
import { Prisma } from "@prisma/client";
import { Router } from "express";
import { AppError } from "../../lib/errors";
import { prisma, type Tx } from "../../lib/prisma";
import { authorizedChildId, currentUser, requireAuth } from "../identity/access";
import type { SessionCompleted } from "../learning/events";
import { getProgress } from "../learning/service";

export const caregiverRouter = Router();
caregiverRouter.use("/children", requireAuth);

const DEFAULT_ROUTINE = { days: [1, 2, 3, 4, 5], time: "16:00", durationMinutes: 10, breakMinutes: 2, remindersEnabled: false };

/** Writes only this context's read model, so a summary can never alter exercise results. */
export async function saveSessionSummary(event: SessionCompleted, tx: Tx) {
  const data = { completedAt: event.completedAt, skills: event.skills } as unknown as Prisma.InputJsonValue;
  await tx.sessionSummary.upsert({ where: { sessionId: event.sessionId }, create: { sessionId: event.sessionId, childId: event.childId, data }, update: {} });
}

const routineView = ({ days, time, durationMinutes, breakMinutes, remindersEnabled }: typeof DEFAULT_ROUTINE) => ({ days, time, durationMinutes, breakMinutes, remindersEnabled });

caregiverRouter.get("/children/:id/routines", async (req, res) => {
  const childId = await authorizedChildId(req);
  const routine = await prisma.routine.findUnique({ where: { childId } });
  res.json({ routine: routineView(routine ?? DEFAULT_ROUTINE), isDefault: !routine });
});

caregiverRouter.patch("/children/:id/routines", async (req, res) => {
  const childId = await authorizedChildId(req);
  const input = routineUpdateSchema.parse(req.body);
  const routine = await prisma.routine.upsert({ where: { childId }, create: { childId, ...input }, update: input });
  res.json({ routine: routineView(routine), isDefault: false });
});

caregiverRouter.get("/children/:id/notes", async (req, res) => {
  const childId = await authorizedChildId(req);
  const skill = req.query.skill === undefined ? undefined : skillCodeSchema.parse(req.query.skill);
  const notes = await prisma.caregiverNote.findMany({
    where: { childId, ...(skill ? { skillCode: skill } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { author: { select: { displayName: true } } },
  });
  res.json({ notes: notes.map((note) => ({ id: note.id, body: note.body, skillCode: note.skillCode, sessionId: note.sessionId, createdAt: note.createdAt, authorName: note.author.displayName })) });
});

caregiverRouter.post("/children/:id/notes", async (req, res) => {
  const childId = await authorizedChildId(req);
  const input = noteCreateSchema.parse(req.body);
  if (input.sessionId) {
    const session = await prisma.learningSession.findFirst({ where: { id: input.sessionId, childId }, select: { id: true } });
    if (!session) throw new AppError(422, "INVALID_SESSION", "The session does not belong to this child");
  }
  const note = await prisma.caregiverNote.create({ data: { ...input, childId, authorId: currentUser(req).id } });
  res.status(201).json({ note: { id: note.id, body: note.body, skillCode: note.skillCode, sessionId: note.sessionId, createdAt: note.createdAt, authorName: currentUser(req).displayName } });
});

caregiverRouter.get("/children/:id/summaries", async (req, res) => {
  const childId = await authorizedChildId(req);
  const rows = await prisma.sessionSummary.findMany({ where: { childId }, orderBy: { createdAt: "desc" }, take: 20 });
  res.json({ summaries: rows.map((row) => ({ sessionId: row.sessionId, ...(row.data as object) })) });
});

const DAY_MS = 86_400_000;
const jakartaDay = (date: Date) => new Date(date.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

/** One row per child the caregiver accompanies, so a teacher sees the whole class at once. */
caregiverRouter.get("/dashboard", requireAuth, async (req, res) => {
  const relations = await prisma.caregiverChildRelation.findMany({
    where: { caregiverId: currentUser(req).id },
    include: { child: { select: { id: true, nickname: true, isSample: true } } },
    orderBy: { createdAt: "asc" },
  });
  const childIds = relations.map((relation) => relation.childId);
  const since = new Date(Date.now() - 7 * DAY_MS);
  const [latest, recent, mastery] = await Promise.all([
    prisma.sessionSummary.groupBy({ by: ["childId"], where: { childId: { in: childIds } }, _max: { createdAt: true } }),
    prisma.sessionSummary.groupBy({ by: ["childId"], where: { childId: { in: childIds }, createdAt: { gte: since } }, _count: { _all: true } }),
    prisma.skillMastery.findMany({ where: { childId: { in: childIds } }, orderBy: { skillCode: "asc" } }),
  ]);
  res.json({
    children: relations.map(({ child, role, isOwner }) => ({
      id: child.id,
      nickname: child.nickname,
      isSample: child.isSample,
      role,
      isOwner,
      lastSessionAt: latest.find((row) => row.childId === child.id)?._max.createdAt ?? null,
      sessionsLast7Days: recent.find((row) => row.childId === child.id)?._count._all ?? 0,
      skills: mastery
        .filter((row) => row.childId === child.id)
        .map((row) => ({ skillCode: row.skillCode, currentLevel: row.currentLevel, maxLevel: SKILLS[row.skillCode as SkillCode].maxLevel, status: row.status })),
    })),
  });
});

type SkillTotals = Omit<SessionCompleted["skills"][number], "skillCode">;

/** A printable period report for school meetings and individual learning plans (PPI). */
caregiverRouter.get("/children/:id/report", async (req, res) => {
  const childId = await authorizedChildId(req);
  const query = reportQuerySchema.parse(req.query);
  const to = query.to ?? jakartaDay(new Date());
  const from = query.from ?? jakartaDay(new Date(Date.parse(`${to}T00:00:00+07:00`) - 29 * DAY_MS));
  const period = { gte: new Date(`${from}T00:00:00+07:00`), lt: new Date(Date.parse(`${to}T00:00:00+07:00`) + DAY_MS) };
  const [child, summaries, notes, progress] = await Promise.all([
    prisma.childProfile.findUniqueOrThrow({ where: { id: childId }, select: { nickname: true } }),
    prisma.sessionSummary.findMany({ where: { childId, createdAt: period }, orderBy: { createdAt: "asc" } }),
    prisma.caregiverNote.findMany({ where: { childId, createdAt: period }, orderBy: { createdAt: "asc" }, take: 100, include: { author: { select: { displayName: true } } } }),
    getProgress(childId),
  ]);
  const totals = new Map<SkillCode, SkillTotals>();
  for (const summary of summaries) {
    for (const { skillCode, ...counts } of (summary.data as unknown as Pick<SessionCompleted, "skills">).skills) {
      const sum = totals.get(skillCode) ?? { completed: 0, skipped: 0, postponed: 0, independent: 0, withTaskHelp: 0 };
      for (const key of Object.keys(sum) as (keyof SkillTotals)[]) sum[key] += counts[key] ?? 0;
      totals.set(skillCode, sum);
    }
  }
  const codes = [...new Set([...progress.map((row) => row.skillCode), ...totals.keys()])];
  res.json({
    report: {
      nickname: child.nickname,
      from,
      to,
      sessionsCompleted: summaries.length,
      skills: codes.map((skillCode) => {
        const current = progress.find((row) => row.skillCode === skillCode);
        return {
          skillCode,
          currentLevel: current?.currentLevel ?? 1,
          maxLevel: SKILLS[skillCode].maxLevel,
          status: current?.status ?? "PRACTICING",
          ...(totals.get(skillCode) ?? { completed: 0, skipped: 0, postponed: 0, independent: 0, withTaskHelp: 0 }),
        };
      }),
      notes: notes.map((note) => ({ body: note.body, skillCode: note.skillCode, createdAt: note.createdAt, authorName: note.author.displayName })),
    },
  });
});
