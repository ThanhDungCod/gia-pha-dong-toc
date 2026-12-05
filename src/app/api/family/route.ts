import { NextResponse } from "next/server";
import { getAuthState, sanitizePeople } from "@/lib/auth";
import {
  getStorageMode,
  readFamilyConfig,
  readFamilyPeople,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [auth, config, people] = await Promise.all([
      getAuthState(),
      readFamilyConfig(),
      readFamilyPeople(),
    ]);

    return NextResponse.json(
      {
        config,
        people: sanitizePeople(people, auth.isFamilyUnlocked),
        auth,
        storageMode: getStorageMode(),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/family error:", err);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu gia phả." },
      { status: 500 }
    );
  }
}
