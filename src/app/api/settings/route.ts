import { NextRequest, NextResponse } from "next/server";
import { privateNoStore, requireOwner, requireOwnerIdentity } from "@/lib/auth";
import {
  deleteAiKey,
  envAiKeySlots,
  getAiBaseOverride,
  getAiModelOverride,
  listMaskedAiKeys,
  saveAiModelSettings,
  upsertAiKey,
} from "@/lib/appSettings";
import { cleanAiSecret, DEFAULT_AI_MODEL } from "@/lib/ai";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const identity = await requireOwnerIdentity(request);
  if (identity instanceof Response) return identity;

  let keys: Awaited<ReturnType<typeof listMaskedAiKeys>> = [];
  let modelOverride: string | null = null;
  let baseOverride: string | null = null;
  let dbWarning: string | null = null;
  try {
    [keys, modelOverride, baseOverride] = await Promise.all([
      listMaskedAiKeys(),
      getAiModelOverride(),
      getAiBaseOverride(),
    ]);
  } catch (e) {
    dbWarning =
      e instanceof Error
        ? e.message.slice(0, 160)
        : "قاعدة البيانات غير جاهزة لمفاتيح إضافية";
  }

  return NextResponse.json(
    {
      envKeys: envAiKeySlots(),
      dbKeys: keys,
      model: modelOverride || cleanAiSecret(process.env.AI_MODEL) || DEFAULT_AI_MODEL,
      modelOverride: modelOverride || "",
      baseUrl: baseOverride || cleanAiSecret(process.env.AI_BASE_URL) || "",
      baseUrlOverride: baseOverride || "",
      dbWarning,
      secretsDashboard: "https://cursor.com/dashboard/apps/security/secrets",
    },
    { headers: privateNoStore }
  );
}

export async function POST(request: NextRequest) {
  const identity = await requireOwner(request);
  if (identity instanceof Response) return identity;

  let body: {
    action?: string;
    id?: string;
    label?: string;
    value?: string;
    model?: string;
    baseUrl?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON غير صالح" }, { status: 400 });
  }

  try {
    if (body.action === "save_model") {
      await saveAiModelSettings({
        model: typeof body.model === "string" ? body.model : undefined,
        baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : undefined,
      });
      return NextResponse.json({ ok: true }, { headers: privateNoStore });
    }

    if (body.action === "delete_key") {
      if (!body.id) {
        return NextResponse.json({ error: "معرّف المفتاح مطلوب" }, { status: 400 });
      }
      await deleteAiKey(body.id);
      return NextResponse.json({ ok: true }, { headers: privateNoStore });
    }

    // Default: upsert AI key
    if (typeof body.value !== "string" || body.value.trim().length < 8) {
      return NextResponse.json(
        { error: "أدخل مفتاحاً صالحاً (8 أحرف على الأقل)" },
        { status: 400 }
      );
    }
    const key = await upsertAiKey({
      id: typeof body.id === "string" ? body.id : undefined,
      label: typeof body.label === "string" ? body.label : undefined,
      value: body.value,
    });
    return NextResponse.json({ ok: true, key }, { headers: privateNoStore });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "فشل حفظ الإعدادات";
    return NextResponse.json({ error: msg }, { status: 400, headers: privateNoStore });
  }
}
