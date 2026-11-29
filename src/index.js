const MORNING_CRON = "30 6 * * *";
const EVENING_CRON = "30 16 * * *";

const DAILY_MESSAGES = [
  "💜 امروزت پر از اتفاق‌های قشنگ و خبرهای خوب؛ همیشه همراهت هستیم ✨",
  "🟣 یک روز تازه، یک فرصت تازه برای ساختن لحظه‌های بهتر 💜",
  "💜 امیدواریم امروزت به زیبایی لبخندت باشد؛ روزت بخیر 🌷",
  "✨ با انرژی مثبت شروع کن؛ اتفاق‌های خوب در راه‌اند 💜",
  "🟣 کیفیت، همراهی و تجربه‌ای بهتر؛ این قول VynoxPlus است 💜",
  "💜 امروز هم کنار شماییم؛ ممنون که VynoxPlus رو انتخاب می‌کنید 🌸",
  "🌷 روزت روشن و دلت آروم؛ پر از لحظه‌های دوست‌داشتنی 💜",
  "💜 برای امروزت کلی حال خوب و اتفاق‌های درخشان آرزو می‌کنیم ✨",
  "🟣 هر روز یک شروع تازه‌ست؛ با امید ادامه بده 💜",
  "💜 لبخند یادت نره؛ روز قشنگت رو با انرژی شروع کن 🌺",
  "✨ همراهی شما ارزشمندترین انگیزه ماست؛ روزتون بخیر 💜",
  "🟣 به روزی پر از آرامش، سرعت و خبرهای خوب خوش اومدی 💜",
  "💜 ممنون که همراه VynoxPlus هستید؛ بهترین‌ها برای شما 🌷",
  "✨ امروز رو قشنگ بساز؛ باقی مسیر رو با انرژی برو 💜"
];

const PRICE_MESSAGE = `💜 <b>لیست بسته‌های VYNOX PLUS</b> 💜

🟣 <b>۵ گیگابایت</b>  |  ۴۰٬۰۰۰ تومان
🟣 <b>۱۰ گیگابایت</b> |  ۸۰٬۰۰۰ تومان
🟣 <b>۱۵ گیگابایت</b> | ۱۲۰٬۰۰۰ تومان
🟣 <b>۲۰ گیگابایت</b> | ۱۶۰٬۰۰۰ تومان
🟣 <b>۳۰ گیگابایت</b> | ۲۴۰٬۰۰۰ تومان
🟣 <b>۴۰ گیگابایت</b> | ۳۲۰٬۰۰۰ تومان
🟣 <b>۵۰ گیگابایت</b> | ۴۰۰٬۰۰۰ تومان

💜 برای سفارش از راه ارتباطی درج‌شده در کانال پیام بدهید.
🟣 <b>VYNOX PLUS</b> | همراه همیشگی شما`;

function morningMessage() {
  const day = Math.floor(Date.now() / 86400000);
  const daily = DAILY_MESSAGES[((day % DAILY_MESSAGES.length) + DAILY_MESSAGES.length) % DAILY_MESSAGES.length];
  return `💜 <b>VYNOX PLUS</b> 💜

🌷 <b>صبح بخیر!</b>

${daily}

🟣 <b>روز فوق‌العاده‌ای داشته باشید</b> 💜`;
}

const COST_PER_GB = 5000;

function activePromotion(env) {
  const gb = Number(env.PROMO_GB);
  const price = Number(env.PROMO_PRICE);
  const minProfitPerGb = Math.max(1000, Number(env.PROMO_MIN_PROFIT_PER_GB || 1000));
  const safeMinimum = gb * (COST_PER_GB + minProfitPerGb);
  const end = Date.parse(env.PROMO_END || "");
  if (!env.PROMO_TEXT || !Number.isInteger(gb) || gb <= 0 ||
      !Number.isFinite(price) || !Number.isFinite(safeMinimum) ||
      price < safeMinimum || !Number.isFinite(end) || end <= Date.now()) return null;
  const safeText = String(env.PROMO_TEXT).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return { text: safeText, gb, price, end: env.PROMO_END, profit: price - gb * COST_PER_GB };
}
function eveningMessage(env) {
  const promo = activePromotion(env);
  if (!promo) return PRICE_MESSAGE;
  return PRICE_MESSAGE + `\n\n💜 <b>تخفیف محدود VYNOX PLUS</b> 💜
🟣 ${promo.text}
💜 بسته ${promo.gb} گیگابایت: <b>${promo.price.toLocaleString("fa-IR")} تومان</b>
🟣 سود ناخالص: <b>${promo.profit.toLocaleString("fa-IR")} تومان</b>
💜 پایان پیشنهاد: <b>${promo.end}</b>`;
}
async function telegram(env, method, payload) {
  if (!env.BOT_TOKEN) throw new Error("Missing BOT_TOKEN secret");
  const response = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.description || `Telegram API HTTP ${response.status}`);
  return result;
}

async function sendChannel(env, text) {
  if (!env.CHANNEL_ID) throw new Error("Missing CHANNEL_ID variable");
  return telegram(env, "sendMessage", {
    chat_id: env.CHANNEL_ID,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true
  });
}

function json(data, status = 200) {
  return Response.json(data, { status });
}

async function handleTelegramUpdate(request, env) {
  // Telegram webhook authentication uses the existing ADMIN_KEY secret.
  const supplied = request.headers.get("x-telegram-bot-api-secret-token") || "";
  if (!env.ADMIN_KEY || supplied !== env.ADMIN_KEY) return json({ ok: false }, 401);

  const update = await request.json();
  const message = update.message;
  if (!message?.chat?.id || !message?.text) return json({ ok: true });

  const chatId = String(message.chat.id);
  const senderId = String(message.from?.id || "");
  const text = message.text.trim();
  const command = text.split(/\s+/)[0].split("@")[0].toLowerCase();
  const isAdmin = Boolean(env.ADMIN_CHAT_ID) && senderId === String(env.ADMIN_CHAT_ID);

  // /id is intentionally available before admin setup, and exposes only the caller's own ID.
  if (command === "/id") {
    await telegram(env, "sendMessage", {
      chat_id: chatId,
      text: `شناسه عددی تلگرام شما: ${senderId || chatId}\nاین عدد را در متغیر ADMIN_CHAT_ID در Cloudflare قرار دهید.`
    });
    return json({ ok: true });
  }

  if (!isAdmin) {
    await telegram(env, "sendMessage", {
      chat_id: chatId,
      text: "این ربات خصوصی است و دسترسی مدیریت ندارید. برای دریافت شناسه خود دستور /id را بفرستید."
    });
    return json({ ok: true });
  }

  const help = "🤖 پنل مدیریت VynoxPlus\n\n/start یا /help — راهنما\n/status — وضعیت ربات\n/test — ارسال پیام آزمایشی\n/morning — ارسال پیام صبح\n/prices — ارسال لیست قیمت\n/post متن — انتشار متن دلخواه در کانال";
  try {
    if (command === "/start" || command === "/help") {
      await telegram(env, "sendMessage", { chat_id: chatId, text: help });
    } else if (command === "/status") {
      await telegram(env, "sendMessage", {
        chat_id: chatId,
        text: `✅ ربات فعال است\nکانال: ${env.CHANNEL_ID || "تنظیم نشده"}\nزمان‌بندی: هر روز ساعت ۱۰:۰۰ و ۲۰:۰۰ به وقت ایران\nتوکن: ${env.BOT_TOKEN ? "تنظیم شده" : "تنظیم نشده"}`
      });
    } else if (command === "/test") {
      await sendChannel(env, "🧪 پیام آزمایشی VynoxPlus\n\nاتصال ربات به کانال با موفقیت آزمایش شد.");
      await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ پیام آزمایشی در کانال ارسال شد." });
    } else if (command === "/morning") {
      await sendChannel(env, morningMessage());
      await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ پیام صبح در کانال منتشر شد." });
    } else if (command === "/prices") {
      await sendChannel(env, eveningMessage(env));
      await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ لیست قیمت در کانال منتشر شد." });
    } else if (command === "/post") {
      const post = text.replace(/^\\/post(?:\\s+|$)/i, "").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      if (!post) {
        await telegram(env, "sendMessage", { chat_id: chatId, text: "متن پیام را بعد از دستور بنویس. نمونه:\n/post سلام، سفارش‌گیری آغاز شد." });
      } else {
        await sendChannel(env, post);
        await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ پیام دلخواه در کانال منتشر شد." });
      }
    } else {
      await telegram(env, "sendMessage", { chat_id: chatId, text: "دستور شناخته نشد. /help را بفرست." });
    }
  } catch (error) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: `❌ خطا: ${error.message || "ارسال ناموفق"}` });
  }
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      return json({
        service: "VynoxPlus Telegram Scheduler",
        status: "online",
        bot_token_configured: Boolean(env.BOT_TOKEN),
        channel_configured: Boolean(env.CHANNEL_ID),
        admin_chat_configured: Boolean(env.ADMIN_CHAT_ID)
      });
    }

    if (request.method === "GET" && url.pathname === "/activate") {
      try {
        const result = await telegram(env, "setWebhook", {
          url: `${url.origin}/telegram`,
          secret_token: env.ADMIN_KEY,
          allowed_updates: ["message"],
          drop_pending_updates: true
        });
        return json({ ok: true, message: "Telegram webhook activated", webhook_configured: result.result });
      } catch (error) {
        return json({ ok: false, error: error.message || "Webhook setup failed" }, 502);
      }
    }

    if (request.method === "POST" && url.pathname === "/telegram") {
      try {
        return await handleTelegramUpdate(request, env);
      } catch (error) {
        return json({ ok: false, error: error.message || "Webhook error" }, 500);
      }
    }

    if (request.method === "POST" && url.pathname === "/setup-webhook") {
      const auth = request.headers.get("authorization") || "";
      if (!env.ADMIN_KEY || auth !== `Bearer ${env.ADMIN_KEY}`) return json({ ok: false, error: "Unauthorized" }, 401);
      try {
        const result = await telegram(env, "setWebhook", {
          url: `${url.origin}/telegram`,
          secret_token: env.ADMIN_KEY,
          allowed_updates: ["message"],
          drop_pending_updates: true
        });
        return json({ ok: true, webhook_configured: result.result });
      } catch (error) {
        return json({ ok: false, error: error.message || "Webhook setup failed" }, 502);
      }
    }

    if (request.method === "POST" && url.pathname === "/test") {
      const auth = request.headers.get("authorization") || "";
      if (!env.ADMIN_KEY || auth !== `Bearer ${env.ADMIN_KEY}`) return json({ ok: false, error: "Unauthorized" }, 401);
      try {
        await sendChannel(env, "🧪 پیام آزمایشی VynoxPlus\n\nاتصال ربات به کانال با موفقیت آزمایش شد.");
        return json({ ok: true, message: "Test message sent" });
      } catch (error) {
        return json({ ok: false, error: error.message || "Telegram send failed" }, 502);
      }
    }

    return new Response("Not found", { status: 404 });
  },

  async scheduled(controller, env) {
    const message = controller.cron === MORNING_CRON
      ? morningMessage()
      : controller.cron === EVENING_CRON
        ? eveningMessage(env)
        : null;
    if (!message) throw new Error(`Unexpected cron expression: ${controller.cron}`);
    await sendChannel(env, message);
  }
};
