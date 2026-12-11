import { randomBytes } from "node:crypto";
import { prisma } from "./prisma";

const AI_KEY_PREFIX = "ai.key.";
const AI_MODEL_KEY = "ai.model";
const AI_BASE_KEY = "ai.base_url";

export type MaskedAiKey = {
  id: string;
  key: string;
  label: string;
  last4: string;
  updatedAt: string;
};

function maskSecret(value: string): string {
  const v = value.trim();
  if (v.length <= 4) return "••••";
  return `••••${v.slice(-4)}`;
}

export async function listMaskedAiKeys(): Promise<MaskedAiKey[]> {
  const rows = await prisma.appSetting.findMany({
    where: { key: { startsWith: AI_KEY_PREFIX } },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    key: r.key,
    label: r.label || "مفتاح AI",
    last4: maskSecret(r.value),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function listRawAiKeysFromDb(): Promise<string[]> {
  const rows = await prisma.appSetting.findMany({
    where: { key: { startsWith: AI_KEY_PREFIX } },
  });
  return rows.map((r) => r.value.trim()).filter((v) => v.length >= 8);
}

export async function getSetting(key: string): Promise<string | null> {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return row?.value?.trim() || null;
}

export async function getAiModelOverride(): Promise<string | null> {
  return getSetting(AI_MODEL_KEY);
}

export async function getAiBaseOverride(): Promise<string | null> {
  return getSetting(AI_BASE_KEY);
}

export async function upsertAiKey(input: {
  id?: string;
  label?: string;
  value: string;
}): Promise<MaskedAiKey> {
  const value = input.value.trim();
  if (value.length < 8) throw new Error("المفتاح قصير جداً");

  if (input.id) {
    const updated = await prisma.appSetting.update({
      where: { id: input.id },
      data: {
        value,
        label: input.label?.trim() || "مفتاح AI",
      },
    });
    return {
      id: updated.id,
      key: updated.key,
      label: updated.label || "مفتاح AI",
      last4: maskSecret(updated.value),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  const key = `${AI_KEY_PREFIX}${randomBytes(6).toString("hex")}`;
  const created = await prisma.appSetting.create({
    data: {
      key,
      value,
      label: input.label?.trim() || "مفتاح AI إضافي",
    },
  });
  return {
    id: created.id,
    key: created.key,
    label: created.label || "مفتاح AI",
    last4: maskSecret(created.value),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function deleteAiKey(id: string): Promise<void> {
  const row = await prisma.appSetting.findUnique({ where: { id } });
  if (!row || !row.key.startsWith(AI_KEY_PREFIX)) {
    throw new Error("المفتاح غير موجود");
  }
  await prisma.appSetting.delete({ where: { id } });
}

export async function saveAiModelSettings(input: {
  model?: string;
  baseUrl?: string;
}): Promise<void> {
  if (typeof input.model === "string") {
    const model = input.model.trim();
    if (model) {
      await prisma.appSetting.upsert({
        where: { key: AI_MODEL_KEY },
        create: { key: AI_MODEL_KEY, value: model, label: "AI_MODEL" },
        update: { value: model },
      });
    } else {
      await prisma.appSetting.deleteMany({ where: { key: AI_MODEL_KEY } });
    }
  }
  if (typeof input.baseUrl === "string") {
    const baseUrl = input.baseUrl.trim();
    if (baseUrl) {
      await prisma.appSetting.upsert({
        where: { key: AI_BASE_KEY },
        create: { key: AI_BASE_KEY, value: baseUrl, label: "AI_BASE_URL" },
        update: { value: baseUrl },
      });
    } else {
      await prisma.appSetting.deleteMany({ where: { key: AI_BASE_KEY } });
    }
  }
}

export function envAiKeySlots(): { name: string; configured: boolean; last4: string | null }[] {
  const names = ["AI_API_KEY", "AI_API_KEY_2", "AI_API_KEY_3"] as const;
  return names.map((name) => {
    const raw = (process.env[name] || "").trim();
    const configured = raw.length >= 8;
    return {
      name,
      configured,
      last4: configured ? maskSecret(raw) : null,
    };
  });
}
