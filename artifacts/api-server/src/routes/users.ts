import { Router, type IRouter } from "express";
import { db, usersTable, jobsTable } from "@workspace/db";
import { eq, sql, and, type SQL } from "drizzle-orm";
import {
  ListUsersQueryParams,
  GetUserParams,
  UpdateUserPremiumParams,
  UpdateUserBanParams,
  UpdateUserPremiumBody,
  UpdateUserBanBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/users", async (req, res): Promise<void> => {
  const parsed = ListUsersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { page, limit, search, premium } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const lim = limit ?? 20;

  const conditions: SQL[] = [];
  if (search) {
    conditions.push(
      sql`(${usersTable.username} ilike ${`%${search}%`} or ${usersTable.firstName} ilike ${`%${search}%`} or ${usersTable.telegramId} ilike ${`%${search}%`})`
    );
  }
  if (premium !== undefined) {
    conditions.push(eq(usersTable.isPremium, premium));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(usersTable)
    .where(where);

  const rawUsers = await db
    .select({
      id: usersTable.id,
      telegramId: usersTable.telegramId,
      username: usersTable.username,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      isPremium: usersTable.isPremium,
      isBanned: usersTable.isBanned,
      clipsCreated: usersTable.clipsCreated,
      createdAt: usersTable.createdAt,
      lastActiveAt: usersTable.lastActiveAt,
      jobsCount: sql<number>`count(${jobsTable.id})::int`,
    })
    .from(usersTable)
    .leftJoin(jobsTable, eq(jobsTable.userId, usersTable.id))
    .where(where)
    .groupBy(usersTable.id)
    .orderBy(sql`${usersTable.createdAt} desc`)
    .limit(lim)
    .offset(offset);

  res.json({
    users: rawUsers,
    total: countResult?.count ?? 0,
    page: page ?? 1,
    limit: lim,
  });
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetUserParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .select({
      id: usersTable.id,
      telegramId: usersTable.telegramId,
      username: usersTable.username,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      isPremium: usersTable.isPremium,
      isBanned: usersTable.isBanned,
      clipsCreated: usersTable.clipsCreated,
      createdAt: usersTable.createdAt,
      lastActiveAt: usersTable.lastActiveAt,
      jobsCount: sql<number>`count(${jobsTable.id})::int`,
    })
    .from(usersTable)
    .leftJoin(jobsTable, eq(jobsTable.userId, usersTable.id))
    .where(eq(usersTable.id, params.data.id))
    .groupBy(usersTable.id)
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

router.patch("/users/:id/premium", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateUserPremiumParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateUserPremiumBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  await db
    .update(usersTable)
    .set({ isPremium: body.data.isPremium })
    .where(eq(usersTable.id, params.data.id));

  const [user] = await db
    .select({
      id: usersTable.id,
      telegramId: usersTable.telegramId,
      username: usersTable.username,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      isPremium: usersTable.isPremium,
      isBanned: usersTable.isBanned,
      clipsCreated: usersTable.clipsCreated,
      createdAt: usersTable.createdAt,
      lastActiveAt: usersTable.lastActiveAt,
      jobsCount: sql<number>`count(${jobsTable.id})::int`,
    })
    .from(usersTable)
    .leftJoin(jobsTable, eq(jobsTable.userId, usersTable.id))
    .where(eq(usersTable.id, params.data.id))
    .groupBy(usersTable.id)
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

router.patch("/users/:id/ban", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateUserBanParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateUserBanBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  await db
    .update(usersTable)
    .set({ isBanned: body.data.isBanned })
    .where(eq(usersTable.id, params.data.id));

  const [user] = await db
    .select({
      id: usersTable.id,
      telegramId: usersTable.telegramId,
      username: usersTable.username,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      isPremium: usersTable.isPremium,
      isBanned: usersTable.isBanned,
      clipsCreated: usersTable.clipsCreated,
      createdAt: usersTable.createdAt,
      lastActiveAt: usersTable.lastActiveAt,
      jobsCount: sql<number>`count(${jobsTable.id})::int`,
    })
    .from(usersTable)
    .leftJoin(jobsTable, eq(jobsTable.userId, usersTable.id))
    .where(eq(usersTable.id, params.data.id))
    .groupBy(usersTable.id)
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

export default router;
