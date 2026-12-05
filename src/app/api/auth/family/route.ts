import { NextRequest, NextResponse } from "next/server";
import {
  createSessionCookieValue,
  FAMILY_COOKIE,
  getFamilyAccessCode,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { code?: string };
    const code = (body.code || "").trim();

    if (!code || code !== getFamilyAccessCode()) {
      return NextResponse.json(
        { error: "Mã truy cập dòng họ không đúng." },
        { status: 401 }
      );
    }

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";
    const res = NextResponse.json({ ok: true, isFamilyUnlocked: true });
    res.cookies.set(FAMILY_COOKIE, createSessionCookieValue("family"), {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 ngày
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, isFamilyUnlocked: false });
  res.cookies.delete(FAMILY_COOKIE);
  return res;
}
