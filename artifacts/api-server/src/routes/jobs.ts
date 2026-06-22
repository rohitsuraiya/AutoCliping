import { Router, type IRouter } from "express";
import { db, jobsTable, usersTable } from "@workspace/db";
import { eq, sql, and, type SQL } from "drizzle-orm";
import { ListJobsQueryParams, GetJobParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/jobs", async (req, res): Promise<void> => {
  const parsed = ListJobsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page, limit, status, userId } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const lim = limit ?? 20;

  const conditions: SQL[] = [];
  if (status) conditions.push(eq(jobsTable.status, status));
  if (userId) conditions.push(eq(jobsTable.userId, userId));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(jobsTable)
    .where(where);

  const jobs = await db
    .select({
      id: jobsTable.id,
      userId: jobsTable.userId,
      telegramUsername: usersTable.username,
      videoUrl: jobsTable.videoUrl,
      style: jobsTable.style,
      clipLength: jobsTable.clipLength,
      faceTracking: jobsTable.faceTracking,
      autoReframe: jobsTable.autoReframe,
      captionType: jobsTable.captionType,
      outputFormat: jobsTable.outputFormat,
      clipQuantity: jobsTable.clipQuantity,
      status: jobsTable.status,
      clipsGenerated: jobsTable.clipsGenerated,
      errorMessage: jobsTable.errorMessage,
      startedAt: jobsTable.startedAt,
      completedAt: jobsTable.completedAt,
      createdAt: jobsTable.createdAt,
    })
    .from(jobsTable)
    .leftJoin(usersTable, eq(usersTable.id, jobsTable.userId))
    .where(where)
    .orderBy(sql`${jobsTable.createdAt} desc`)
    .limit(lim)
    .offset(offset);

  res.json({
    jobs,
    total: countResult?.count ?? 0,
    page: page ?? 1,
    limit: lim,
  });
});

router.get("/jobs/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetJobParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [job] = await db
    .select({
      id: jobsTable.id,
      userId: jobsTable.userId,
      telegramUsername: usersTable.username,
      videoUrl: jobsTable.videoUrl,
      style: jobsTable.style,
      clipLength: jobsTable.clipLength,
      faceTracking: jobsTable.faceTracking,
      autoReframe: jobsTable.autoReframe,
      captionType: jobsTable.captionType,
      outputFormat: jobsTable.outputFormat,
      clipQuantity: jobsTable.clipQuantity,
      status: jobsTable.status,
      clipsGenerated: jobsTable.clipsGenerated,
      errorMessage: jobsTable.errorMessage,
      startedAt: jobsTable.startedAt,
      completedAt: jobsTable.completedAt,
      createdAt: jobsTable.createdAt,
    })
    .from(jobsTable)
    .leftJoin(usersTable, eq(usersTable.id, jobsTable.userId))
    .where(eq(jobsTable.id, params.data.id))
    .limit(1);

  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  res.json(job);
});

export default router;
