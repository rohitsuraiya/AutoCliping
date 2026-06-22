import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SendBroadcastBody } from "@workspace/api-zod";
import { getBot } from "../lib/bot";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.post("/broadcast", async (req, res): Promise<void> => {
  const parsed = SendBroadcastBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message, premiumOnly } = parsed.data;
  const bot = getBot();

  const users = await db
    .select({ telegramId: usersTable.telegramId, isBanned: usersTable.isBanned, isPremium: usersTable.isPremium })
    .from(usersTable)
    .where(premiumOnly ? eq(usersTable.isPremium, true) : undefined);

  const eligible = users.filter((u) => !u.isBanned);
  let sent = 0;
  let failed = 0;

  for (const user of eligible) {
    try {
      if (bot) {
        await bot.api.sendMessage(
          user.telegramId,
          `📢 <b>Announcement</b>\n\n${message}`,
          { parse_mode: "HTML" }
        );
      }
      sent++;
    } catch (err) {
      logger.warn({ err, telegramId: user.telegramId }, "Failed to send broadcast message");
      failed++;
    }
  }

  res.json({ sent, failed, total: eligible.length });
});

export default router;
