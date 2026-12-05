import { NextRequest, NextResponse } from "next/server";
import { getAuthState } from "@/lib/auth";
import { readFamilyPeople, writeFamilyPeople } from "@/lib/storage";
import { Person } from "@/types/family";

export async function POST(req: NextRequest) {
  const auth = await getAuthState();
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "Chưa đăng nhập Admin." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      mode?: "merge" | "replace";
      people?: Person[];
    };

    const incoming = Array.isArray(body.people) ? body.people : [];
    if (incoming.length === 0) {
      return NextResponse.json(
        { error: "Danh sách thành viên nhập vào trống." },
        { status: 400 }
      );
    }

    const validated: Person[] = incoming
      .filter((p) => p && typeof p.fullName === "string" && p.fullName.trim())
      .map((p, idx) => ({
        ...p,
        id: p.id?.trim() || `imp_${Date.now()}_${idx}`,
        fullName: p.fullName.trim(),
        gender: p.gender === "female" ? "female" : "male",
        generation: Math.max(1, Number(p.generation) || 1),
        isAlive: p.isAlive ?? true,
        isBloodline: p.isBloodline ?? true,
        spouseIds: Array.isArray(p.spouseIds) ? p.spouseIds : [],
      }));

    let finalPeople: Person[];
    if (body.mode === "replace") {
      finalPeople = validated;
    } else {
      const existing = await readFamilyPeople();
      const map = new Map<string, Person>(existing.map((p) => [p.id, p]));
      for (const p of validated) {
        map.set(p.id, p);
      }
      finalPeople = Array.from(map.values());
    }

    await writeFamilyPeople(
      finalPeople,
      `Nhập dữ liệu hàng loạt (${validated.length} thành viên, chế độ ${
        body.mode === "replace" ? "thay thế" : "gộp"
      })`
    );

    return NextResponse.json({
      ok: true,
      importedCount: validated.length,
      totalCount: finalPeople.length,
    });
  } catch (err) {
    console.error("POST /api/admin/import error:", err);
    return NextResponse.json(
      { error: "Lỗi khi nhập dữ liệu gia phả." },
      { status: 500 }
    );
  }
}
