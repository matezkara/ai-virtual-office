import { NextRequest, NextResponse } from "next/server";
import { ensureOfficeDb } from "@/lib/prisma";
import { createReceptionRequest } from "@/lib/reception";
import { privateNoStore } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Telegram Bot API webhook (primary inbound channel).
 * Live path: https://ai-virtual-office.apps.grok.bot/api/webhooks/telegram
 * Secrets: TELEGRAM_BOT_TOKEN (+ optional TELEGRAM_WEBHOOK_SECRET as setWebhook secret_token).
 * When unset, returns Arabic setup hint — mock via POST /api/reception instead.
 */
export async function POST(req: NextRequest) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return NextResponse.json(
      {
        error:
          "تليجرام غير مضبوط — أضف TELEGRAM_BOT_TOKEN في أسرار التطبيق، أو استخدم POST /api/reception للتجربة المحلية",
        setup: true,
      },
      { status: 503, headers: privateNoStore }
    );
  }

  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (secret) {
    const hdr = req.headers.get("x-telegram-bot-api-secret-token");
    if (hdr !== secret) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403, headers: privateNoStore });
    }
  }

  try {
    await ensureOfficeDb();
    const update = await req.json();
    const msg = update?.message || update?.edited_message;
    const text = typeof msg?.text === "string" ? msg.text : "";
    if (!text) {
      return NextResponse.json({ ok: true }, { headers: privateNoStore });
    }

    const from = msg.from;
    const chatId = msg.chat?.id != null ? String(msg.chat.id) : null;
    const name = [from?.first_name, from?.last_name].filter(Boolean).join(" ") || "Telegram";

    await createReceptionRequest({
      channel: "telegram",
      externalId: msg.message_id != null ? String(msg.message_id) : null,
      senderName: name,
      senderRef: chatId,
      subject: text.slice(0, 80),
      body: text,
    });

    return NextResponse.json({ ok: true }, { headers: privateNoStore });
  } catch (e) {
    console.error("telegram webhook", e);
    return NextResponse.json({ error: "فشل المعالجة" }, { status: 500, headers: privateNoStore });
  }
}

export async function GET() {
  const configured = !!process.env.TELEGRAM_BOT_TOKEN?.trim();
  return NextResponse.json(
    {
      channel: "telegram",
      configured,
      hint: configured
        ? "Webhook جاهز — اضبط setWebhook على /api/webhooks/telegram"
        : "أضف TELEGRAM_BOT_TOKEN عبر bind-app-secrets ثم أعد النشر",
    },
    { headers: privateNoStore }
  );
}
