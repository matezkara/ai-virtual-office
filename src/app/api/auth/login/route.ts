import { NextRequest, NextResponse } from "next/server";
import { privateNoStore } from "@/lib/auth";
import {
  getAdminUsername,
  passwordAuthConfigured,
  verifyAdminPassword,
} from "@/lib/password";
import { rateLimit } from "@/lib/rateLimit";
import {
  createSessionToken,
  sessionCookieHeader,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!passwordAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "مصادقة كلمة المرور غير مضبوطة — عيّن ADMIN_USER و ADMIN_PASSWORD_HASH في أسرار الاستضافة",
      },
      { status: 503, headers: privateNoStore }
    );
  }

  const limited = rateLimit(req, "auth-login", {
    limit: 12,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "طلب غير صالح" },
      { status: 400, headers: privateNoStore }
    );
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password) {
    return NextResponse.json(
      { error: "اسم المستخدم وكلمة المرور مطلوبان" },
      { status: 400, headers: privateNoStore }
    );
  }

  if (!verifyAdminPassword(username, password)) {
    return NextResponse.json(
      { error: "اسم المستخدم أو كلمة المرور غير صحيحة" },
      { status: 401, headers: privateNoStore }
    );
  }

  const admin = getAdminUsername()!;
  let token: string;
  try {
    token = createSessionToken(admin);
  } catch {
    return NextResponse.json(
      {
        error:
          "تعذر إنشاء الجلسة — تأكد من ADMIN_PASSWORD_HASH في أسرار الاستضافة",
      },
      { status: 503, headers: privateNoStore }
    );
  }
  return NextResponse.json(
    { ok: true, username: admin, authMode: "password" },
    {
      headers: {
        ...privateNoStore,
        "Set-Cookie": sessionCookieHeader(token),
      },
    }
  );
}
