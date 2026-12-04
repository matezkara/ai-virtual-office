import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureOfficeDb } from "@/lib/prisma";
import { createReceptionRequest } from "@/lib/reception";
import { privateNoStore } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * WhatsApp Cloud API webhook — disabled unless verify + app secret are complete.
 * Telegram remains the preferred inbound channel.
 */
export async function GET(req: NextRequest) {
  const verify = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!verify) {
    return NextResponse.json(
      {
        error: "واتساب غير مفعّل — استخدم تليجرام أو الاستقبال المحلي",
        setup: true,
        disabled: true,
        activeChannel: "telegram",
      },
      { status: 503, headers: privateNoStore }
    );
  }

  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === verify && challenge) {
    return new NextResponse(challenge, { status: 200, headers: privateNoStore });
  }

  return NextResponse.json({ error: "تحقق فاشل" }, { status: 403, headers: privateNoStore });
}

function validSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header || !header.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  const provided = header.slice("sha256=".length);
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(provided, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  const verify = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!appSecret || !verify) {
    return NextResponse.json(
      {
        error:
          "واتساب غير مفعّل — يلزم WHATSAPP_APP_SECRET وWHATSAPP_VERIFY_TOKEN معاً، أو استخدم تليجرام",
        setup: true,
        disabled: true,
        activeChannel: "telegram",
      },
      { status: 503, headers: privateNoStore }
    );
  }

  const rawBody = await req.text();
  const sig = req.headers.get("x-hub-signature-256");
  if (!validSignature(rawBody, sig, appSecret)) {
    return NextResponse.json({ error: "توقيع غير صالح" }, { status: 403, headers: privateNoStore });
  }

  try {
    await ensureOfficeDb();
    const payload = JSON.parse(rawBody);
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
          const contact = contacts.find((c: { wa_id?: string }) => c.wa_id === waId);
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
