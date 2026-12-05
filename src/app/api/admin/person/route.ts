import { NextRequest, NextResponse } from "next/server";
import { getAuthState } from "@/lib/auth";
import { readFamilyPeople, writeFamilyPeople } from "@/lib/storage";
import { Person } from "@/types/family";

function syncBidirectionalSpouses(people: Person[], target: Person): Person[] {
  const spouseSet = new Set(target.spouseIds || []);
  return people.map((p) => {
    if (p.id === target.id) return target;
    const currentSpouses = new Set(p.spouseIds || []);
    if (spouseSet.has(p.id)) {
      currentSpouses.add(target.id);
    } else if (currentSpouses.has(target.id)) {
      currentSpouses.delete(target.id);
    }
    return { ...p, spouseIds: Array.from(currentSpouses) };
  });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthState();
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "Chưa đăng nhập Admin." }, { status: 401 });
  }

  try {
    const incoming = (await req.json()) as Partial<Person>;
    if (!incoming.fullName?.trim()) {
      return NextResponse.json(
        { error: "Họ tên không được để trống." },
        { status: 400 }
      );
    }

    const people = await readFamilyPeople();
    const id = incoming.id?.trim() || `p_${Date.now()}`;
    if (people.some((p) => p.id === id)) {
      return NextResponse.json(
        { error: `Mã thành viên "${id}" đã tồn tại.` },
        { status: 400 }
      );
    }

    const newPerson: Person = {
      id,
      fullName: incoming.fullName.trim(),
      otherName: incoming.otherName?.trim() || undefined,
      gender: incoming.gender === "female" ? "female" : "male",
      generation: Math.max(1, Number(incoming.generation) || 1),
      sect: incoming.sect?.trim() || undefined,
      branch: incoming.branch?.trim() || undefined,
      roleTitle: incoming.roleTitle?.trim() || undefined,
      birthDate: incoming.birthDate?.trim() || undefined,
      deathDate: incoming.deathDate?.trim() || undefined,
      deathLunar: incoming.deathLunar?.trim() || undefined,
      isAlive: incoming.isAlive ?? true,
      isBloodline: incoming.isBloodline ?? true,
      fatherId: incoming.fatherId?.trim() || undefined,
      motherId: incoming.motherId?.trim() || undefined,
      spouseIds: Array.isArray(incoming.spouseIds) ? incoming.spouseIds : [],
      birthOrder: incoming.birthOrder ? Number(incoming.birthOrder) : undefined,
      hometown: incoming.hometown?.trim() || undefined,
      burialPlace: incoming.burialPlace?.trim() || undefined,
      burialMapUrl: incoming.burialMapUrl?.trim() || undefined,
      occupation: incoming.occupation?.trim() || undefined,
      biography: incoming.biography?.trim() || undefined,
      avatarUrl: incoming.avatarUrl?.trim() || undefined,
      phone: incoming.phone?.trim() || undefined,
      address: incoming.address?.trim() || undefined,
      email: incoming.email?.trim() || undefined,
    };

    const updated = syncBidirectionalSpouses([...people, newPerson], newPerson);
    await writeFamilyPeople(updated, `Thêm thành viên: ${newPerson.fullName}`);

    return NextResponse.json({ ok: true, person: newPerson });
  } catch (err) {
    console.error("POST /api/admin/person error:", err);
    return NextResponse.json(
      { error: "Không thể thêm thành viên." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = await getAuthState();
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "Chưa đăng nhập Admin." }, { status: 401 });
  }

  try {
    const incoming = (await req.json()) as Person;
    if (!incoming.id || !incoming.fullName?.trim()) {
      return NextResponse.json(
        { error: "Thiếu ID hoặc Họ tên." },
        { status: 400 }
      );
    }

    const people = await readFamilyPeople();
    const idx = people.findIndex((p) => p.id === incoming.id);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Không tìm thấy thành viên cần sửa." },
        { status: 404 }
      );
    }

    const cleaned: Person = {
      ...people[idx],
      ...incoming,
      fullName: incoming.fullName.trim(),
      generation: Math.max(1, Number(incoming.generation) || 1),
      sect: incoming.sect?.trim() || undefined,
      branch: incoming.branch?.trim() || undefined,
      spouseIds: Array.isArray(incoming.spouseIds) ? incoming.spouseIds : [],
    };

    const nextPeople = people.map((p) => (p.id === cleaned.id ? cleaned : p));
    const synced = syncBidirectionalSpouses(nextPeople, cleaned);
    await writeFamilyPeople(synced, `Cập nhật thành viên: ${cleaned.fullName}`);

    return NextResponse.json({ ok: true, person: cleaned });
  } catch (err) {
    console.error("PUT /api/admin/person error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật thành viên." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await getAuthState();
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "Chưa đăng nhập Admin." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Thiếu id cần xóa." }, { status: 400 });
    }

    const people = await readFamilyPeople();
    const target = people.find((p) => p.id === id);
    if (!target) {
      return NextResponse.json(
        { error: "Không tìm thấy thành viên." },
        { status: 404 }
      );
    }

    // Dọn dẹp các liên kết cha/mẹ/vợ chồng trỏ tới người bị xóa
    const cleaned = people
      .filter((p) => p.id !== id)
      .map((p) => ({
        ...p,
        fatherId: p.fatherId === id ? undefined : p.fatherId,
        motherId: p.motherId === id ? undefined : p.motherId,
        spouseIds: (p.spouseIds || []).filter((sid) => sid !== id),
      }));

    await writeFamilyPeople(cleaned, `Xóa thành viên: ${target.fullName}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/person error:", err);
    return NextResponse.json(
      { error: "Không thể xóa thành viên." },
      { status: 500 }
    );
  }
}
