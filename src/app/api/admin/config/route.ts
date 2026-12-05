import { NextRequest, NextResponse } from "next/server";
import { getAuthState } from "@/lib/auth";
import { readFamilyConfig, writeFamilyConfig } from "@/lib/storage";
import { FamilyConfig } from "@/types/family";

export async function PUT(req: NextRequest) {
  const auth = await getAuthState();
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "Chưa đăng nhập Admin." }, { status: 401 });
  }

  try {
    const incoming = (await req.json()) as Partial<FamilyConfig>;
    const current = await readFamilyConfig();

    const updated: FamilyConfig = {
      ...current,
      ...incoming,
      clanName: incoming.clanName?.trim() || current.clanName,
      branches: Array.isArray(incoming.branches)
        ? incoming.branches.map((b) => b.trim()).filter(Boolean)
        : current.branches || [],
      events: Array.isArray(incoming.events) ? incoming.events : current.events,
      gallery: Array.isArray(incoming.gallery)
        ? incoming.gallery
        : current.gallery,
    };

    await writeFamilyConfig(updated, "Cập nhật thông tin dòng họ & phả ký");
    return NextResponse.json({ ok: true, config: updated });
  } catch (err) {
    console.error("PUT /api/admin/config error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật cấu hình dòng họ." },
      { status: 500 }
    );
  }
}
