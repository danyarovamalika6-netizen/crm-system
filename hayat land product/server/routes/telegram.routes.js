import { Router } from "express";
import { env } from "../config/env.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { supabaseAdmin, isSupabaseConfigured } from "../lib/supabaseAdmin.js";

export const telegramRouter = Router();

async function sendTelegram(chatId, text, token) {
  const t = token || env.TELEGRAM_BOT_TOKEN;
  if (!t || !chatId) return { ok: false, error: "Token yoki ChatID yo'q" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// To'lov xabari → admin guruhiga
telegramRouter.post(
  "/payment",
  asyncHandler(async (req, res) => {
    const token = env.TELEGRAM_BOT_TOKEN;
    const chatId = env.TELEGRAM_ADMIN_CHAT_ID;
    const { studentName, groupName, amount, month, paidBy, totalIncome, todayTotal, todayCount } = req.body;

    const text =
      `💰 <b>Yangi to'lov qabul qilindi!</b>\n\n` +
      `👤 O'quvchi: <b>${studentName}</b>\n` +
      `📚 Guruh: <b>${groupName}</b>\n` +
      `💵 Summa: <b>${Number(amount).toLocaleString("uz-UZ")} so'm</b>\n` +
      `📅 Oy: <b>${month}</b>\n` +
      `👨‍💼 Qabul qildi: <b>${paidBy}</b>\n\n` +
      `📊 <i>Bugun: ${todayCount} ta to'lov — ${Number(todayTotal).toLocaleString("uz-UZ")} so'm</i>`;

    const result = await sendTelegram(chatId, text, token);
    res.json({ ok: result.ok });
  })
);

// Davomat xabari → guruh telegramiga (asosiy funksiya!)
telegramRouter.post(
  "/davomat",
  asyncHandler(async (req, res) => {
    const token = env.TELEGRAM_BOT_TOKEN;
    const { guruhId, guruhNom, sana, oqituvchiIsm, yozuvlar, oquvchilar } = req.body;

    let chatId = env.TELEGRAM_ADMIN_CHAT_ID;
    if (isSupabaseConfigured && supabaseAdmin && guruhId) {
      const { data: g, error } = await supabaseAdmin.from("groups").select("telegram_chat_id").eq("id", guruhId).single();
      if (!error && g) chatId = g.telegram_chat_id || chatId;
    }

    if (!chatId) {
      return res.json({ ok: false, error: "Bu guruhga Telegram Chat ID biriktirilmagan" });
    }

    const keldilar = yozuvlar.filter((y) => y.holat === "keldi");
    const kechlar = yozuvlar.filter((y) => y.holat === "kech");
    const kelmadilar = yozuvlar.filter((y) => y.holat === "kelmadi");

    const getName = (id) => {
      const o = (oquvchilar || []).find((o) => o.id === id);
      return o ? o.ism : `ID:${id}`;
    };

    let text =
      `📋 <b>Davomat hisoboti</b>\n` +
      `📚 Guruh: <b>${guruhNom}</b>\n` +
      `👨‍🏫 O'qituvchi: <b>${oqituvchiIsm}</b>\n` +
      `📅 Sana: <b>${sana}</b>\n\n`;

    if (keldilar.length > 0) {
      text += `✅ <b>Keldi (${keldilar.length}):</b>\n`;
      keldilar.forEach((y, i) => { text += `  ${i + 1}. ${getName(y.oquvchiId)}\n`; });
      text += "\n";
    }
    if (kechlar.length > 0) {
      text += `⏰ <b>Kech keldi (${kechlar.length}):</b>\n`;
      kechlar.forEach((y, i) => { text += `  ${i + 1}. ${getName(y.oquvchiId)}\n`; });
      text += "\n";
    }
    if (kelmadilar.length > 0) {
      text += `❌ <b>Kelmadi (${kelmadilar.length}):</b>\n`;
      kelmadilar.forEach((y, i) => { text += `  ${i + 1}. ${getName(y.oquvchiId)}\n`; });
      text += "\n";
    }

    text += `📊 Jami: ${yozuvlar.length} ta o'quvchi`;

    const result = await sendTelegram(chatId, text, token);
    res.json({ ok: result.ok, error: result.description });
  })
);

// Guruhga maxsus xabar yuborish
telegramRouter.post(
  "/send-group-message",
  asyncHandler(async (req, res) => {
    const token = env.TELEGRAM_BOT_TOKEN;
    const { chatId, message, groupName } = req.body;

    const text = `📢 <b>${groupName}</b>\n\n${message}`;
    const result = await sendTelegram(chatId, text, token);
    res.json({ ok: result.ok });
  })
);

// Oylik hisobot → admin guruhiga
telegramRouter.post(
  "/monthly-report",
  asyncHandler(async (req, res) => {
    const token = env.TELEGRAM_BOT_TOKEN;
    const { month, totalPayments, totalAmount, groups } = req.body;

    let text =
      `📊 <b>Oylik hisobot — ${month}</b>\n\n` +
      `💰 Jami to'lovlar: <b>${totalPayments} ta</b>\n` +
      `💵 Jami summa: <b>${Number(totalAmount).toLocaleString("uz-UZ")} so'm</b>\n\n` +
      `<b>Guruhlar bo'yicha:</b>\n`;

    (groups || []).forEach((g, i) => {
      text += `${i + 1}. ${g.name}: ${g.count} o'quvchi — ${Number(g.amount).toLocaleString("uz-UZ")} so'm\n`;
    });

    const result = await sendTelegram(chatId, text, token);
    res.json({ ok: result.ok });
  })
);

// Kunlik hisobot
telegramRouter.post(
  "/daily-report",
  asyncHandler(async (req, res) => {
    const token = env.TELEGRAM_BOT_TOKEN;
    const { date, payments, total, teacherReports } = req.body;

    let text =
      `🌅 <b>Kunlik hisobot — ${date}</b>\n\n` +
      `💵 Jami: <b>${Number(total).toLocaleString("uz-UZ")} so'm</b>\n` +
      `📝 To'lovlar soni: <b>${payments} ta</b>\n`;

    if (teacherReports?.length) {
      text += `\n<b>O'qituvchilar:</b>\n`;
      teacherReports.forEach((t) => {
        text += `👤 ${t.name}: ${Number(t.amount).toLocaleString("uz-UZ")} so'm\n`;
      });
    }

    const result = await sendTelegram(chatId, text, token);
    res.json({ ok: result.ok });
  })
);

// Bot token test
telegramRouter.post(
  "/test",
  asyncHandler(async (req, res) => {
    const { token, chatId } = req.body;
    const result = await sendTelegram(chatId, "✅ <b>Hayat Land Academy</b> — Bot muvaffaqiyatli ulandi! 🎉", token);
    res.json({ ok: result.ok, error: result.description });
  })
);
