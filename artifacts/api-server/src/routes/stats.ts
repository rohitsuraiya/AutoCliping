import { Router, type IRouter } from "express";
import { db, usersTable, jobsTable } from "@workspace/db";
import { eq, sql, gte } from "drizzle-orm";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [totals] = await db
    .select({
      totalUsers: sql<number>`count(distinct ${usersTable.id})::int`,
      premiumUsers: sql<number>`count(distinct case when ${usersTable.isPremium} then ${usersTable.id} end)::int`,
      totalClips: sql<number>`coalesce(sum(${usersTable.clipsCreated}), 0)::int`,
    })
    .from(usersTable);

  const [activeUsers] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(usersTable)
    .where(gte(usersTable.lastActiveAt, thirtyDaysAgo));

  const [jobStats] = await db
    .select({
      totalVideos: sql<number>`count(*)::int`,
      pendingJobs: sql<number>`count(case when ${jobsTable.status} = 'pending' then 1 end)::int`,
      completedJobs: sql<number>`count(case when ${jobsTable.status} = 'completed' then 1 end)::int`,
      failedJobs: sql<number>`count(case when ${jobsTable.status} = 'failed' then 1 end)::int`,
    })
    .from(jobsTable);

  res.json({
    totalUsers: totals?.totalUsers ?? 0,
    activeUsers: activeUsers?.count ?? 0,
    totalClips: totals?.totalClips ?? 0,
    totalVideos: jobStats?.totalVideos ?? 0,
    premiumUsers: totals?.premiumUsers ?? 0,
    pendingJobs: jobStats?.pendingJobs ?? 0,
    completedJobs: jobStats?.completedJobs ?? 0,
    failedJobs: jobStats?.failedJobs ?? 0,
  });
});

router.get("/stats/activity", async (_req, res): Promise<void> => {
  const rows = await db.execute(sql`
    SELECT
      TO_CHAR(d.date, 'YYYY-MM-DD') as date,
      COALESCE(j.jobs, 0)::int as jobs,
      COALESCE(j.clips, 0)::int as clips
    FROM
      generate_series(
        CURRENT_DATE - INTERVAL '13 days',
        CURRENT_DATE,
        '1 day'::interval
      ) AS d(date)
    LEFT JOIN (
      SELECT
        DATE(created_at) as day,
        COUNT(*)::int as jobs,
        SUM(clips_generated)::int as clips
      FROM jobs
      GROUP BY DATE(created_at)
    ) j ON j.day = d.date
    ORDER BY d.date ASC
  `);

  res.json(rows.rows);
});

export default router;
