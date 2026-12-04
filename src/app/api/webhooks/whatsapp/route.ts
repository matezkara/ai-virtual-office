import { NextRequest, NextResponse } from "next/server";
import { ensureOfficeDb } from "@/lib/prisma";
import { createReceptionRequest } from "@/lib/reception";
import { privateNoStore } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * WhatsApp Cloud API webhook — kept for later; Telegram is the active channel.
 * Do not bind WHATSAPP_* secrets for now. Prefer /api/webhooks/telegram.
 */
export async function GET(req: NextRequest) {
  const verify = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (!verify) {
    return NextResponse.json(
      {
        error:
          "واتساب غير مفعّل حالياً — القناة النشطة هي تليجرام (/api/webhooks/telegram) أو الاستقبال المحلي",
        setup: true,
        disabled: true,
        activeChannel: "telegram",
      },
      { status: 503, headers: privateNoStore }
    );
  }

  if (mode === "subscribe" && token === verify && challenge) {
    return new NextResponse(challenge, { status: 200, headers: privateNoStore });
  }

  return NextResponse.json({ error: "تحقق فاشل" }, { status: 403, headers: privateNoStore });
}

export async function POST(req: NextRequest) {
  const access = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const verify = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!access && !verify) {
    return NextResponse.json(
      {
        error:
          "واتساب غير مفعّل حالياً — استخدم تليجرام أو POST /api/reception",
        setup: true,
        disabled: true,
        activeChannel: "telegram",
      },
      { status: 503, headers: privateNoStore }
    );
  }

  try {
    await ensureOfficeDb();
    const payload = await req.json();
    const entries = payload?.entry || [];
    for (const entry of entries) {
      const changes = entry?.changes || [];
      for (const change of changes) {
        const value = change?.value;
        const messages = value?.messages || [];
        const contacts = value?.contacts || [];
        for (const m of messages) {
          const text =
            typeof m?.text?.body === "string"
              ? m.text.body
              : typeof m?.button?.text === "string"
                ? m.button.text
                : "";
          if (!text) continue;
          const waId = m.from || null;
          const contact = contacts.find(
            (c: { wa_id?: string }) => c.wa_id === waId
          );
          await createReceptionRequest({
            channel: "whatsapp",
            externalId: m.id || null,
            senderName: contact?.profile?.name || waId || "WhatsApp",
            senderRef: waId,
            subject: text.slice(0, 80),
            body: text,
          });
        }
      }
    }
    return NextResponse.json({ ok: true }, { headers: privateNoStore });
  } catch (e) {
    console.error("whatsapp webhook", e);
    return NextResponse.json({ error: "فشل المعالجة" }, { status: 500, headers: privateNoStore });
  }
}
