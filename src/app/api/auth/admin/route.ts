import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  createSessionCookieValue,
  getAdminPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { password?: string };
    const password = (body.password || "").trim();

    if (!password || password !== getAdminPassword()) {
      return NextResponse.json(
        { error: "Mật khẩu quản trị không đúng." },
        { status: 401 }
      );
    }

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";
    const res = NextResponse.json({ ok: true, isAdmin: true });
    res.cookies.set(ADMIN_COOKIE, createSessionCookieValue("admin"), {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 ngày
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
  const res = NextResponse.json({ ok: true, isAdmin: false });
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
