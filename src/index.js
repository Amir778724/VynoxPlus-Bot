const MORNING_CRON = "30 4 * * *";
const EVENING_CRON = "30 14 * * *";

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

function priceMessage(unitPrice = BASE_PRICE_PER_GB) {
  const lines = DATA_PACKAGES.map(gb => `🟣 <b>${gb} گیگابایت</b> | ${(gb * unitPrice).toLocaleString("fa-IR")} تومان`);
  return `💜 <b>لیست بسته‌های VYNOX PLUS</b> 💜\n\n${lines.join("\n")}\n\n💜 برای سفارش از راه ارتباطی درج‌شده در کانال پیام بدهید.\n🟣 <b>VYNOX PLUS</b> | همراه همیشگی شما`;
}

const PRICE_STATE_KEY = "current-price-per-gb";
const COMPETITOR_SEARCHES = ["خرید VPN حجمی قیمت گیگابایت تومان", "فروش فیلترشکن حجمی 10 گیگ قیمت تومان", "خرید کانفیگ حجم 5 گیگ 20 گیگ تومان"];

function normalizeDigits(value) {
  return String(value).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

function decodeMarketText(value) {
  return normalizeDigits(String(value)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/\s+/g, " "));
}

function marketVendorKey(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "t.me") {
      const channel = u.pathname.split("/").filter(Boolean).filter(x => x !== "s")[0] || "";
      return channel ? "t.me/" + channel.toLowerCase() : host;
    }
    return host;
  } catch { return ""; }
}

function extractPriceSamples(text) {
  const clean = decodeMarketText(text);
  const samples = [];
  const excluded = /عمده|همکار|نمایندگ|سازمانی|زیرمجموعه|پنل فروش/i;
  const add = (gb, rawPrice, multiplier, context) => {
    if (excluded.test(context)) return;
    let price = Number(String(rawPrice).replace(/[,،.]/g, ""));
    if (multiplier) price *= 1000;
    if (!Number.isFinite(price) || gb < 2 || gb > 500 || price < 10000 || price > 100000000) return;
    const unit = price / gb;
    if (unit < PRICE_FLOOR_PER_GB || unit > 100000) return;
    samples.push({gb, price, unit});
  };

  const volumeFirst = /(\d{1,3})\s*(?:گیگ(?:ابایت)?|GB)\s*(?:[:：=|｜–—-]\s*|.{0,35}?)(\d{1,3}(?:[,،.]\d{3})+|\d{1,8})\s*(هزار\s*|k\s*)?(?:تومان|تومن|ت)/gi;
  for (const m of clean.matchAll(volumeFirst)) {
    const start = Math.max(0, m.index - 45), end = Math.min(clean.length, m.index + m[0].length + 45);
    add(Number(m[1]), m[2], Boolean(m[3]), clean.slice(start, end));
  }

  const priceFirst = /(\d{1,3}(?:[,،.]\d{3})+|\d{4,8})\s*(هزار\s*|k\s*)?(?:تومان|تومن)\s*(?:[|｜:،,؛;–—-]\s*|.{0,30}?)(\d{1,3})\s*(?:گیگ(?:ابایت)?|GB)/gi;
  for (const m of clean.matchAll(priceFirst)) {
    const start = Math.max(0, m.index - 45), end = Math.min(clean.length, m.index + m[0].length + 45);
    add(Number(m[3]), m[1], Boolean(m[2]), clean.slice(start, end));
  }

  const perGb = /هر\s*گیگ(?:ابایت)?\s*(?:[:：=|｜–—-]\s*)?(\d{1,3}(?:[,،.]\d{3})+|\d{4,8})\s*(هزار\s*|k\s*)?(?:تومان|تومن)/gi;
  for (const m of clean.matchAll(perGb)) {
    const start = Math.max(0, m.index - 35), end = Math.min(clean.length, m.index + m[0].length + 35);
    const context = clean.slice(start, end);
    if (excluded.test(context)) continue;
    let unit = Number(m[1].replace(/[,،.]/g, "")) * (m[2] ? 1000 : 1);
    if (unit >= PRICE_FLOOR_PER_GB && unit <= 100000) samples.push({gb:1, price:unit, unit});
  }
  return samples;
}

function extractMarketSamples(xml) {
  const results = new Map();
  for (const match of String(xml).matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const item = match[1];
    const title = item.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "";
    const desc = item.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || "";
    const link = decodeMarketText(item.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || "").trim();
    const vendor = marketVendorKey(link);
    if (!vendor || results.has(vendor)) continue;
    const samples = extractPriceSamples(title + " " + desc);
    if (!samples.length) continue;
    const units = samples.map(x => x.unit).sort((a,b)=>a-b);
    const mid = Math.floor(units.length/2);
    results.set(vendor, {domain:vendor, unit:units.length%2 ? units[mid] : (units[mid-1]+units[mid])/2});
  }
  return [...results.values()];
}

const PUBLIC_MARKET_SOURCES = [
  "https://t.me/s/azadnetproxyvpn",
  "https://t.me/s/Parmo_VPN",
  "https://telemoon.app/channel/mehxray/posts",
  "https://tgregister.com/channel/SafePulseVPN",
  "https://t.me/s/MAHVAREHD",
  "https://t.me/s/par_v2ray",
  "https://t.me/s/takv2ray",
  "https://t.me/s/v2rayNG_confin",
  "https://t.me/s/gp_proxy_vpn",
  "https://t.me/s/Natvpn",
  "https://t.me/s/vpn_ssh_v2ray",
  "https://t.me/s/androiland",
  "https://t.me/s/wireguardCfz"
];

function marketSourceName(url) {
  try {
    const u = new URL(url);
    if (u.hostname === "t.me") return "کانال تلگرام @" + u.pathname.split("/").filter(Boolean).pop().replace(/^s\//, "");
    if (u.hostname === "telemoon.app") return "کانال Telemoon: " + u.pathname.split("/").filter(Boolean).pop();
    if (u.hostname === "tgregister.com") return "کانال تلگرام: " + u.pathname.split("/").filter(Boolean).pop();
    if (u.hostname === "www.bing.com") return "جست‌وجوی وب Bing";
    return u.hostname;
  } catch { return url; }
}

function extractSamplesFromPage(raw, url) {
  const domain = marketVendorKey(url);
  if (!domain) return [];
  const matches = extractPriceSamples(raw);
  if (!matches.length) return [];
  const units = matches.map(x => x.unit).sort((a,b)=>a-b);
  const mid = Math.floor(units.length/2);
  const median = units.length%2 ? units[mid] : (units[mid-1]+units[mid])/2;
  return [{domain, unit:median, packages:matches.length}];
}

async function scanCompetitorPrices(env) {
  const found = new Map();
  const diagnostics = [];
  const requests = PUBLIC_MARKET_SOURCES.map(async url => {
    try {
      const response = await fetch(url, {headers:{"user-agent":"Mozilla/5.0 (compatible; VynoxPlusMarketBot/1.0)"}});
      if (!response.ok) { diagnostics.push({url, label:marketSourceName(url), status:response.status, samples:0, note:"خطای HTTP"}); return; }
      const samples = extractSamplesFromPage(await response.text(), url);
      for (const sample of samples) found.set(sample.domain, sample);
      diagnostics.push({url, label:marketSourceName(url), status:response.status, samples:samples.length, note:samples.length ? "قیمت استخراج شد" : "صفحه باز شد؛ الگوی قیمت پیدا نشد"});
    } catch (error) {
      diagnostics.push({url, label:marketSourceName(url), status:0, samples:0, note:String(error?.message || error).slice(0,100)});
    }
  });
  await Promise.all(requests);
  for (const q of COMPETITOR_SEARCHES) {
    try {
      const url = "https://www.bing.com/search?format=rss&q=" + encodeURIComponent(q);
      const response = await fetch(url, {headers:{"user-agent":"Mozilla/5.0"}});
      if (!response.ok) { diagnostics.push({url:"Bing RSS",status:response.status,samples:0,note:"HTTP error"}); continue; }
      const samples = extractMarketSamples(await response.text());
      for (const sample of samples) found.set(sample.domain, sample);
      diagnostics.push({url:"Bing RSS",label:"جست‌وجوی وب Bing",status:response.status,samples:samples.length,note:samples.length ? "قیمت استخراج شد" : "نتیجه قابل‌استخراج نبود"});
    } catch (error) {
      diagnostics.push({url:"Bing RSS",label:"جست‌وجوی وب Bing",status:0,samples:0,note:String(error?.message || error).slice(0,100)});
    }
  }
  const samples = [...found.values()];
  const diagnosticText = diagnostics.map((x, i) => `${i+1}. ${x.label || marketSourceName(x.url)} — ${x.status || "خطا"} | ${x.samples} مورد | ${x.note}`).join("\n");
  if (samples.length < 3) return {updated:false,count:samples.length,diagnostics:diagnosticText,reason:"کمتر از ۳ منبع مستقل با قیمت قابل‌استخراج پیدا شد."};
  const sorted = samples.map(x=>x.unit).sort((a,b)=>a-b);
  const mid = Math.floor(sorted.length/2);
  const median = sorted.length%2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2;
  const current = Number(await env.PRICE_STATE.get(PRICE_STATE_KEY)) || BASE_PRICE_PER_GB;
  const target = median * 0.975;
  const bounded = Math.min(current*1.05, Math.max(current*0.95, target));
  const next = Math.max(PRICE_FLOOR_PER_GB, Math.round(bounded/100)*100);
  await env.PRICE_STATE.put(PRICE_STATE_KEY, String(next));
  await env.PRICE_STATE.put("last-market-scan", JSON.stringify({at:new Date().toISOString(),sources:samples,diagnostics,median,previous:current,next}));
  const identified = samples.map((x, i) => `${i+1}. ${x.domain.startsWith("t.me/") ? "@" + x.domain.split("/").pop() : x.domain} — حدود ${Math.round(x.unit).toLocaleString("fa-IR")} تومان/گیگ`).join("\n");
  return {updated:next!==current,count:samples.length,median:Math.round(median),previous:current,next,diagnostics:diagnosticText,identified};
}
async function currentUnitPrice(env) { return Math.max(PRICE_FLOOR_PER_GB, Number(await env.PRICE_STATE.get(PRICE_STATE_KEY)) || BASE_PRICE_PER_GB); }

const COST_PER_GB = 5000;
const MIN_PROFIT_PER_GB = 1000;
const BASE_PRICE_PER_GB = 8000;
const DATA_PACKAGES = [5, 10, 15, 20, 30, 40, 50];
const PRICE_FLOOR_PER_GB = COST_PER_GB + MIN_PROFIT_PER_GB;

function tehranCalendarParts(calendar = "gregory") {
  const formatter = new Intl.DateTimeFormat(`en-US-u-ca-${calendar}`, {
    timeZone: "Asia/Tehran", year: "numeric", month: "numeric", day: "numeric", weekday: "short"
  });
  const parts = Object.fromEntries(formatter.formatToParts(new Date()).map(p => [p.type, p.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), weekday: parts.weekday };
}

function getOccasionToday() {
  const g = tehranCalendarParts("gregory");
  const p = tehranCalendarParts("persian");
  const h = tehranCalendarParts("islamic-umalqura");
  const weekday = new Date(Date.UTC(g.year, g.month - 1, g.day)).getUTCDay();
  const lastThursday = 30 - ((new Date(Date.UTC(g.year, 10, 30)).getUTCDay() - 4 + 7) % 7);
  const occasions = [
    { active: h.month === 6 && h.day === 20, name: "روز مادر" },
    { active: p.month === 1 && p.day >= 1 && p.day <= 4, name: "نوروز باستانی" },
    { active: p.month === 1 && p.day === 13, name: "سیزده‌بدر" },
    { active: p.month === 12 && p.day >= 25 && p.day <= 29 && weekday === 2, name: "چهارشنبه‌سوری" },
    { active: p.month === 9 && p.day === 30, name: "شب یلدا" },
    { active: p.month === 11 && p.day === 22, name: "سالروز پیروزی انقلاب" },
    { active: p.month === 1 && p.day === 12, name: "روز جمهوری اسلامی" },
    { active: g.month === 1 && g.day === 1, name: "سال نو میلادی" },
    { active: g.month === 2 && g.day === 14, name: "روز عشق" },
    { active: g.month === 3 && g.day === 8, name: "روز جهانی زن" },
    { active: g.month === 10 && g.day === 31, name: "هالووین" },
    { active: g.month === 12 && g.day === 25, name: "کریسمس" },
    { active: g.month === 11 && g.day === lastThursday + 1, name: "بلک فرایدی" },
    { active: g.month === 12 && g.day === lastThursday + 4, name: "سایبر ماندی" }
  ];
  return occasions.find(item => item.active) || null;
}

function occasionPromotion(unitPrice = BASE_PRICE_PER_GB, forcedOccasion = null) {
  const occasion = forcedOccasion || getOccasionToday();
  if (!occasion) return null;
  const discountPercent = 10;
  const lines = DATA_PACKAGES.map(gb => {
    const regular = gb * unitPrice;
    const minimumSafe = gb * PRICE_FLOOR_PER_GB;
    const discounted = Math.max(minimumSafe, Math.round(regular * (1 - discountPercent / 100)));
    return `▫️ <b>${gb} گیگابایت</b>  |  <s>${regular.toLocaleString("fa-IR")}</s>  <b>${discounted.toLocaleString("fa-IR")} تومان</b>`;
  });
  return `💜✨ <b>جشنواره ویژه VYNOX PLUS</b> ✨💜

🎉 به مناسبت <b>${occasion.name}</b>، یک هدیه ویژه برای همراهانمون داریم!

🏷️ <b>۱۰٪ تخفیف روی بسته‌های منتخب</b>
━━━━━━━━━━━━━━
${lines.join("\\n")}
━━━━━━━━━━━━━━

⏰ <b>فقط تا پایان امروز</b> به وقت ایران فرصت استفاده از این تخفیف رو داری.

💌 برای سفارش و دریافت راهنمایی، همین حالا پیام بده.
🟣 <b>VYNOX PLUS</b> | همراه روزهای آنلاین شما 💜`;
}

async function notifyOccasionPreview(env) {
  const occasion = getOccasionToday();
  if (!occasion || !env.ADMIN_CHAT_ID) return false;
  const date = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Tehran", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date());
  const key = "occasion-preview:" + date;
  if (await env.PRICE_STATE.get(key)) return false;
  const unit = await currentUnitPrice(env);
  const preview = occasionPromotion(unit, occasion);
  await telegram(env, "sendMessage", {chat_id:env.ADMIN_CHAT_ID, text:"🧪 پیش‌نمایش جشنواره مناسبتی — فقط برای مدیر؛ هنوز در کانال منتشر نشده است.\n\n" + preview + "\n\nبرای انتشار در کانال دستور /promo-approve را بفرست. برای لغو /promo-cancel را بفرست.", parse_mode:"HTML", disable_web_page_preview:true});
  await env.PRICE_STATE.put(key, "sent");
  await env.PRICE_STATE.put("pending-occasion-promo", JSON.stringify({date, name:occasion.name, unitPrice:unit}));
  return true;
}

function morningMessage(unitPrice = BASE_PRICE_PER_GB) {
  const day = Math.floor(Date.now() / 86400000);
  const daily = DAILY_MESSAGES[((day % DAILY_MESSAGES.length) + DAILY_MESSAGES.length) % DAILY_MESSAGES.length];
  return `💜 <b>VYNOX PLUS</b> 💜

🌷 <b>صبح بخیر!</b>

${daily}

🟣 <b>روز فوق‌العاده‌ای داشته باشید</b> 💜`;
}

function eveningMessage(unitPrice = BASE_PRICE_PER_GB) {
  const weekday = new Intl.DateTimeFormat("en-US", {timeZone:"Asia/Tehran", weekday:"short"}).format(new Date());
  const posts = {
    Sun: "🧭 <b>یک نکته برای اتصال بهتر</b>\n\nبرای تجربه پایدارتر، نزدیک‌ترین موقعیت سرور و کیفیت اتصال را در کنار سرعت در نظر بگیر. 💜",
    Mon: "🛡️ <b>امنیت، اولویت ماست</b>\n\nکانفیگ‌ها و دسترسی‌هایت را فقط از منابع مطمئن دریافت کن و اطلاعات اتصال خودت را در اختیار دیگران نگذار. 🔐",
    Tue: "🚀 <b>VynoxPlus همراه روزهای آنلاین تو</b>\n\nهدف ما تجربه‌ای ساده‌تر و مطمئن‌تر برای دسترسی و ارتباط توست. ممنون که همراه مایی! 🌌",
    Wed: null,
    Thu: "💬 <b>نظرت برای ما مهمه!</b>\n\nدوست داری در پست‌های بعدی درباره چه چیزی بیشتر بدونی؟ سرعت، امنیت یا راهنمای استفاده؟ پیشنهادت رو برامون بفرست. 🪄",
    Fri: "🌿 <b>جمعه‌ات پر از آرامش</b>\n\nامیدواریم آخر هفته‌ات پر از حال خوب و لحظه‌های قشنگ باشه. کنار VynoxPlus بمون؛ خبرهای تازه در راهه. 🦋",
    Sat: null
  };
  return posts[weekday] === null ? priceMessage(unitPrice) : `💜 <b>VYNOX PLUS</b> 💜\n\n${posts[weekday] || "✨ <b>همراهی شما، انگیزه ماست</b>\n\nبرای روزهای بهتر و تجربه‌ای روان‌تر، همیشه در تلاشیم. 💜"}\n\n🟣 <b>VYNOX PLUS</b> | همراه همیشگی شما`;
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

  const help = "🤖 پنل مدیریت VynoxPlus\n\n/start یا /help — راهنما\n/status — وضعیت ربات\n/test — ارسال پیام آزمایشی\n/promo-test — پیش‌نمایش آزمایشی فقط برای مدیر\n/promo-approve — انتشار جشنواره امروز با تأیید مدیر\n/promo-cancel — لغو جشنواره\n/morning — ارسال پیام صبح\n/prices — ارسال لیست قیمت\n/post متن — انتشار متن دلخواه در کانال";
  try {
    if (command === "/start" || command === "/help") {
      await telegram(env, "sendMessage", { chat_id: chatId, text: help });
    } else if (command === "/status") {
      await telegram(env, "sendMessage", {
        chat_id: chatId,
        text: `✅ ربات فعال است\nکانال: ${env.CHANNEL_ID || "تنظیم نشده"}\nزمان‌بندی: هر روز ساعت ۰۸:۰۰ و ۱۸:۰۰ به وقت ایران\nتوکن: ${env.BOT_TOKEN ? "تنظیم شده" : "تنظیم نشده"}`
      });
    } else if (command === "/test") {
      await sendChannel(env, "🧪 پیام آزمایشی VynoxPlus\n\nاتصال ربات به کانال با موفقیت آزمایش شد.");
      await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ پیام آزمایشی در کانال ارسال شد." });
    } else if (command === "/morning") {
      await sendChannel(env, morningMessage());
      await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ پیام صبح در کانال منتشر شد." });
    } else if (command === "/promo-test") {
      const unit = await currentUnitPrice(env);
      const preview = occasionPromotion(unit, {name:"روز مادر"});
      await telegram(env, "sendMessage", {chat_id:chatId, text:"🧪 پیش‌نمایش آزمایشی تخفیف — فقط برای مدیر؛ در کانال منتشر نمی‌شود.\n\n" + preview, parse_mode:"HTML", disable_web_page_preview:true});
    } else if (command === "/promo-approve") {
      const occasion = getOccasionToday();
      if (!occasion) {
        await telegram(env, "sendMessage", {chat_id:chatId, text:"⏳ امروز مناسبت فعالی برای جشنواره پیدا نشد. تخفیف منتشر نشد."});
      } else {
        const unit = await currentUnitPrice(env);
        await sendChannel(env, occasionPromotion(unit, occasion));
        await env.PRICE_STATE.put("approved-occasion:" + new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()), "sent");
        await env.PRICE_STATE.delete("pending-occasion-promo");
        await telegram(env, "sendMessage", {chat_id:chatId, text:"✅ جشنواره " + occasion.name + " با قیمت روز در کانال منتشر شد."});
      }
    } else if (command === "/promo-cancel") {
      await env.PRICE_STATE.delete("pending-occasion-promo");
      await telegram(env, "sendMessage", {chat_id:chatId, text:"لغو شد؛ هیچ تخفیفی در کانال منتشر نشد."});
    } else if (command === "/prices") {
      const scan = await scanCompetitorPrices(env);
      const unit = await currentUnitPrice(env);
      await sendChannel(env, eveningMessage(unit));
      const market = scan.updated
        ? `\n\n📊 پایش بازار: ${scan.count} منبع | میانه هر گیگ: ${scan.median.toLocaleString("fa-IR")} تومان | قیمت جدید هر گیگ: ${scan.next.toLocaleString("fa-IR")} تومان`
        : `\n\n⚠️ قیمت تغییر نکرد: ${scan.reason || "قیمت فعلی در محدوده امن است."}`;
      await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ لیست قیمت در کانال منتشر شد." + market + "\n\n🔎 منابع بررسی‌شده:\n" + (scan.diagnostics || "گزارشی ثبت نشد") + (scan.identified ? "\n\n📌 منابع دارای قیمت استخراج‌شده:\n" + scan.identified : "") });
    } else if (command === "/post") {
            const post = text.replace(/^\/post(?:\s+|$)/i, "").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
    let message = null;
    if (controller.cron === MORNING_CRON) message = morningMessage(await currentUnitPrice(env));
    else if (controller.cron === EVENING_CRON) {
      const scan = await scanCompetitorPrices(env);
      const unit = await currentUnitPrice(env);
      message = eveningMessage(unit);
      if (env.ADMIN_CHAT_ID) await telegram(env, "sendMessage", {chat_id:env.ADMIN_CHAT_ID, text:scan.updated ? `📊 قیمت بازار بررسی شد. منابع: ${scan.count} | میانه هر گیگ: ${scan.median} تومان | قیمت قبلی: ${scan.previous} | قیمت جدید: ${scan.next} تومان\n\n🔎 گزارش منابع:\n${scan.diagnostics || "بدون گزارش"}` : `⚠️ پایش انجام شد؛ قیمت تغییر نکرد. ${scan.reason || "قیمت فعلی در محدوده امن است."} قیمت هر گیگ: ${unit} تومان\n\n🔎 گزارش منابع:\n${scan.diagnostics || "بدون گزارش"}`});
    }
    if (!message) throw new Error(`Unexpected cron expression: ${controller.cron}`);
    await notifyOccasionPreview(env);
    await sendChannel(env, message);
  }
};
