import { Bot, InlineKeyboard, session, type SessionFlavor } from "grammy";
import { db, usersTable, jobsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { logger } from "./logger";

interface JobDraft {
  videoUrl?: string;
  style?: string;
  clipLength?: string;
  faceTracking?: boolean;
  autoReframe?: boolean;
  captionType?: string;
  outputFormat?: string;
  clipQuantity?: string;
  step?: string;
}

interface SessionData {
  draft: JobDraft;
  awaitingUrl?: boolean;
}

type BotContext = import("grammy").Context & SessionFlavor<SessionData>;

let botInstance: Bot<BotContext> | null = null;

async function upsertUser(ctx: BotContext) {
  const tgUser = ctx.from;
  if (!tgUser) return null;
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.telegramId, String(tgUser.id)))
    .limit(1);
  if (existing.length > 0) {
    await db
      .update(usersTable)
      .set({
        username: tgUser.username ?? null,
        firstName: tgUser.first_name ?? null,
        lastName: tgUser.last_name ?? null,
        lastActiveAt: new Date(),
      })
      .where(eq(usersTable.telegramId, String(tgUser.id)));
    return existing[0];
  }
  const [user] = await db
    .insert(usersTable)
    .values({
      telegramId: String(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name ?? null,
      lastName: tgUser.last_name ?? null,
      lastActiveAt: new Date(),
    })
    .returning();
  return user;
}

function mainMenuKeyboard() {
  return new InlineKeyboard()
    .text("📹 Create Clips", "create_clips").row()
    .text("📂 My Jobs", "my_jobs").row()
    .text("⚙️ Settings", "settings")
    .text("💎 Premium", "premium").row()
    .text("🆘 Help", "help");
}

function styleKeyboard() {
  return new InlineKeyboard()
    .text("🔥 Viral Shorts", "style_viral").row()
    .text("🎓 Educational", "style_educational").row()
    .text("😂 Funny Moments", "style_funny").row()
    .text("💰 Business", "style_business").row()
    .text("🎮 Gaming", "style_gaming").row()
    .text("🤖 AI Generated", "style_ai").row()
    .text("🔙 Back", "main_menu");
}

function lengthKeyboard() {
  return new InlineKeyboard()
    .text("Auto Detect", "length_auto").row()
    .text("15-30 sec", "length_15_30").row()
    .text("30-60 sec", "length_30_60").row()
    .text("60-90 sec", "length_60_90").row()
    .text("🔙 Back", "main_menu");
}

function faceTrackingKeyboard() {
  return new InlineKeyboard()
    .text("✅ Enabled", "face_on")
    .text("❌ Disabled", "face_off");
}

function reframeKeyboard() {
  return new InlineKeyboard()
    .text("✅ Enabled", "reframe_on")
    .text("❌ Disabled", "reframe_off");
}

function captionKeyboard() {
  return new InlineKeyboard()
    .text("🔥 Dynamic", "caption_dynamic")
    .text("📝 Standard", "caption_standard")
    .text("❌ No Captions", "caption_none");
}

function formatKeyboard() {
  return new InlineKeyboard()
    .text("📱 9:16 Shorts", "format_916").row()
    .text("🖥️ 16:9 YouTube", "format_169").row()
    .text("📷 1:1 Square", "format_11");
}

function quantityKeyboard() {
  return new InlineKeyboard()
    .text("Best Clips", "qty_best").row()
    .text("Top 5", "qty_5").row()
    .text("Top 10", "qty_10").row()
    .text("Maximum Possible", "qty_max");
}

function confirmKeyboard() {
  return new InlineKeyboard()
    .text("🚀 Start", "start_job").row()
    .text("✏️ Edit Settings", "main_menu").row()
    .text("❌ Cancel", "cancel_job");
}

function summaryText(draft: JobDraft): string {
  return [
    "📋 <b>Processing Summary</b>",
    "",
    `🔗 <b>Video URL:</b> ${draft.videoUrl ?? "—"}`,
    `🎬 <b>Style:</b> ${draft.style ?? "—"}`,
    `⏱ <b>Length:</b> ${draft.clipLength ?? "—"}`,
    `👤 <b>Face Tracking:</b> ${draft.faceTracking ? "✅ Enabled" : "❌ Disabled"}`,
    `📐 <b>Auto Reframe:</b> ${draft.autoReframe ? "✅ Enabled" : "❌ Disabled"}`,
    `💬 <b>Captions:</b> ${draft.captionType ?? "—"}`,
    `📱 <b>Format:</b> ${draft.outputFormat ?? "—"}`,
    `🎞 <b>Quantity:</b> ${draft.clipQuantity ?? "—"}`,
    "",
    "Ready to start processing?",
  ].join("\n");
}

export function createBot(): Bot<BotContext> {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    throw new Error("TELEGRAM_BOT_TOKEN is not set");
  }

  const bot = new Bot<BotContext>(process.env.TELEGRAM_BOT_TOKEN);

  bot.use(
    session({
      initial(): SessionData {
        return { draft: {}, awaitingUrl: false };
      },
    })
  );

  bot.command("start", async (ctx) => {
    const user = await upsertUser(ctx);
    if (!user) return;
    const name = ctx.from?.first_name ?? "there";
    await ctx.reply(
      `🎬 <b>Welcome to AI Video Clipper, ${name}!</b>\n\nI turn long videos into viral short clips using AI.\n\nChoose an option below:`,
      { parse_mode: "HTML", reply_markup: mainMenuKeyboard() }
    );
  });

  bot.command("menu", async (ctx) => {
    await upsertUser(ctx);
    await ctx.reply("🏠 <b>Main Menu</b>", {
      parse_mode: "HTML",
      reply_markup: mainMenuKeyboard(),
    });
  });

  bot.callbackQuery("main_menu", async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft = {};
    ctx.session.awaitingUrl = false;
    await ctx.editMessageText("🏠 <b>Main Menu</b>\n\nChoose an option:", {
      parse_mode: "HTML",
      reply_markup: mainMenuKeyboard(),
    });
  });

  bot.callbackQuery("create_clips", async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft = {};
    ctx.session.awaitingUrl = false;
    await ctx.editMessageText(
      "📹 <b>Select Video Source</b>\n\nHow would you like to provide the video?",
      {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard()
          .text("🔗 YouTube Link", "source_youtube").row()
          .text("🌐 Other URL", "source_url").row()
          .text("🔙 Back", "main_menu"),
      }
    );
  });

  bot.callbackQuery(["source_youtube", "source_url"], async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.awaitingUrl = true;
    await ctx.editMessageText(
      "🔗 <b>Paste your video URL</b>\n\nExample:\n<code>https://youtube.com/watch?v=xxxxx</code>",
      { parse_mode: "HTML" }
    );
  });

  bot.callbackQuery("my_jobs", async (ctx) => {
    await ctx.answerCallbackQuery();
    const user = await upsertUser(ctx);
    if (!user) return;
    const jobs = await db
      .select()
      .from(jobsTable)
      .where(eq(jobsTable.userId, user.id))
      .orderBy(sql`${jobsTable.createdAt} desc`)
      .limit(5);

    if (jobs.length === 0) {
      await ctx.editMessageText(
        "📂 <b>My Jobs</b>\n\nYou haven't created any jobs yet.\nUse 📹 Create Clips to get started!",
        {
          parse_mode: "HTML",
          reply_markup: new InlineKeyboard()
            .text("📹 Create Clips", "create_clips").row()
            .text("🔙 Back", "main_menu"),
        }
      );
      return;
    }

    const statusEmoji: Record<string, string> = {
      pending: "⏳",
      processing: "⚙️",
      completed: "✅",
      failed: "❌",
    };

    const lines = jobs.map(
      (j) =>
        `${statusEmoji[j.status] ?? "❓"} Job #${j.id} — ${j.style} — ${j.status.toUpperCase()}`
    );

    await ctx.editMessageText(
      `📂 <b>My Recent Jobs</b>\n\n${lines.join("\n")}`,
      {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard()
          .text("📹 Create New Clips", "create_clips").row()
          .text("🔙 Back", "main_menu"),
      }
    );
  });

  bot.callbackQuery("premium", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      "💎 <b>Premium Plan</b>\n\n✨ Unlock the full power of AI Video Clipper:\n\n• Unlimited clips per video\n• Priority processing queue\n• All clip styles & formats\n• Advanced face tracking\n• Dynamic captions\n• Up to 90-second clips\n\n<i>Contact @admin to upgrade your account.</i>",
      {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard().text("🔙 Back", "main_menu"),
      }
    );
  });

  bot.callbackQuery("settings", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      "⚙️ <b>Settings</b>\n\nYour account is configured with default settings.\n\nPremium users can unlock advanced configuration options.",
      {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard().text("🔙 Back", "main_menu"),
      }
    );
  });

  bot.callbackQuery("help", async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      "🆘 <b>Help</b>\n\n<b>How it works:</b>\n1. Click 📹 Create Clips\n2. Paste a YouTube or video URL\n3. Choose your settings\n4. Let AI find the best moments\n5. Download your viral clips!\n\n<b>Commands:</b>\n/start — Main menu\n/menu — Main menu\n\n<b>Need help?</b> Contact @admin",
      {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard().text("🔙 Back", "main_menu"),
      }
    );
  });

  const styleMap: Record<string, string> = {
    style_viral: "🔥 Viral Shorts",
    style_educational: "🎓 Educational",
    style_funny: "😂 Funny Moments",
    style_business: "💰 Business",
    style_gaming: "🎮 Gaming",
    style_ai: "🤖 AI Generated",
  };

  bot.callbackQuery(Object.keys(styleMap), async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft.style = styleMap[ctx.callbackQuery.data];
    await ctx.editMessageText("⏱ <b>Choose Clip Length</b>", {
      parse_mode: "HTML",
      reply_markup: lengthKeyboard(),
    });
  });

  const lengthMap: Record<string, string> = {
    length_auto: "Auto Detect",
    length_15_30: "15-30 sec",
    length_30_60: "30-60 sec",
    length_60_90: "60-90 sec",
  };

  bot.callbackQuery(Object.keys(lengthMap), async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft.clipLength = lengthMap[ctx.callbackQuery.data];
    await ctx.editMessageText(
      "👤 <b>Face Tracking?</b>\n\n<i>Recommended: Enabled — keeps the speaker centered</i>",
      { parse_mode: "HTML", reply_markup: faceTrackingKeyboard() }
    );
  });

  bot.callbackQuery(["face_on", "face_off"], async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft.faceTracking = ctx.callbackQuery.data === "face_on";
    await ctx.editMessageText(
      "📐 <b>Auto Reframe?</b>\n\n<i>Recommended: Enabled — resizes to vertical format automatically</i>",
      { parse_mode: "HTML", reply_markup: reframeKeyboard() }
    );
  });

  bot.callbackQuery(["reframe_on", "reframe_off"], async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft.autoReframe = ctx.callbackQuery.data === "reframe_on";
    await ctx.editMessageText("💬 <b>Captions?</b>", {
      parse_mode: "HTML",
      reply_markup: captionKeyboard(),
    });
  });

  const captionMap: Record<string, string> = {
    caption_dynamic: "🔥 Dynamic",
    caption_standard: "📝 Standard",
    caption_none: "❌ No Captions",
  };

  bot.callbackQuery(Object.keys(captionMap), async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft.captionType = captionMap[ctx.callbackQuery.data];
    await ctx.editMessageText("📱 <b>Output Format</b>", {
      parse_mode: "HTML",
      reply_markup: formatKeyboard(),
    });
  });

  const formatMap: Record<string, string> = {
    format_916: "📱 9:16 Shorts",
    format_169: "🖥️ 16:9 YouTube",
    format_11: "📷 1:1 Square",
  };

  bot.callbackQuery(Object.keys(formatMap), async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft.outputFormat = formatMap[ctx.callbackQuery.data];
    await ctx.editMessageText("🎞 <b>Clip Quantity</b>", {
      parse_mode: "HTML",
      reply_markup: quantityKeyboard(),
    });
  });

  const quantityMap: Record<string, string> = {
    qty_best: "Best Clips",
    qty_5: "Top 5",
    qty_10: "Top 10",
    qty_max: "Maximum Possible",
  };

  bot.callbackQuery(Object.keys(quantityMap), async (ctx) => {
    await ctx.answerCallbackQuery();
    ctx.session.draft.clipQuantity = quantityMap[ctx.callbackQuery.data];
    await ctx.editMessageText(summaryText(ctx.session.draft), {
      parse_mode: "HTML",
      reply_markup: confirmKeyboard(),
    });
  });

  bot.callbackQuery("start_job", async (ctx) => {
    await ctx.answerCallbackQuery("🚀 Starting...");
    const user = await upsertUser(ctx);
    if (!user) return;

    const draft = ctx.session.draft;
    if (!draft.videoUrl) {
      await ctx.editMessageText(
        "❌ No video URL found. Please start over.",
        { reply_markup: new InlineKeyboard().text("🔙 Back", "main_menu") }
      );
      return;
    }

    const [job] = await db
      .insert(jobsTable)
      .values({
        userId: user.id,
        videoUrl: draft.videoUrl,
        style: draft.style ?? "🔥 Viral Shorts",
        clipLength: draft.clipLength ?? "Auto Detect",
        faceTracking: draft.faceTracking ?? true,
        autoReframe: draft.autoReframe ?? true,
        captionType: draft.captionType ?? "🔥 Dynamic",
        outputFormat: draft.outputFormat ?? "📱 9:16 Shorts",
        clipQuantity: draft.clipQuantity ?? "Best Clips",
        status: "processing",
        startedAt: new Date(),
      })
      .returning();

    ctx.session.draft = {};

    await ctx.editMessageText(
      `⚙️ <b>Processing Job #${job.id}</b>\n\n📥 Downloading Video...\n📜 Extracting Transcript...\n🧠 AI Analyzing Content...\n🎯 Finding Viral Moments...\n\n<i>This is a simulated demo. In production, a real video processing pipeline would handle your video.</i>`,
      { parse_mode: "HTML" }
    );

    await new Promise((r) => setTimeout(r, 2000));

    const clipsGenerated = Math.floor(Math.random() * 5) + 3;

    await db
      .update(jobsTable)
      .set({
        status: "completed",
        clipsGenerated,
        completedAt: new Date(),
      })
      .where(eq(jobsTable.id, job.id));

    await db
      .update(usersTable)
      .set({ clipsCreated: sql`${usersTable.clipsCreated} + ${clipsGenerated}` })
      .where(eq(usersTable.id, user.id));

    await ctx.reply(
      `✅ <b>Processing Complete!</b>\n\n🎬 Generated: <b>${clipsGenerated} clips</b>\n\n<i>In a production setup, your clips would be available for download here. The AI would have analyzed your video using the viral scoring system to extract the highest-engagement moments.</i>`,
      {
        parse_mode: "HTML",
        reply_markup: new InlineKeyboard()
          .text("📂 View My Jobs", "my_jobs").row()
          .text("📹 Create More Clips", "create_clips").row()
          .text("🏠 Main Menu", "main_menu"),
      }
    );
  });

  bot.callbackQuery("cancel_job", async (ctx) => {
    await ctx.answerCallbackQuery("Cancelled");
    ctx.session.draft = {};
    ctx.session.awaitingUrl = false;
    await ctx.editMessageText("❌ Cancelled. What would you like to do?", {
      reply_markup: mainMenuKeyboard(),
    });
  });

  bot.on("message:text", async (ctx) => {
    await upsertUser(ctx);
    if (ctx.session.awaitingUrl) {
      const url = ctx.message.text.trim();
      if (!url.startsWith("http")) {
        await ctx.reply(
          "⚠️ That doesn't look like a valid URL. Please paste a full URL starting with http:// or https://"
        );
        return;
      }
      ctx.session.draft.videoUrl = url;
      ctx.session.awaitingUrl = false;
      await ctx.reply("🎬 <b>Choose Clip Style</b>", {
        parse_mode: "HTML",
        reply_markup: styleKeyboard(),
      });
      return;
    }
    await ctx.reply("Use the menu to navigate:", { reply_markup: mainMenuKeyboard() });
  });

  bot.catch((err) => {
    logger.error({ err: err.error }, "Bot error");
  });

  botInstance = bot;
  return bot;
}

export function getBot(): Bot<BotContext> | null {
  return botInstance;
}
